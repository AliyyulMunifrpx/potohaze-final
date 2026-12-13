import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { getAccess } from "../../lib/plan-access.js";
import { localDate, localMidnight, nextMonthFirst, canonicalTimeZone } from "../../lib/zoned-time.js";
import { DEFAULT_TIMEZONE } from "../../config/dashboard.js";
import {
  MONTHS,
  EXPIRING_DAYS,
  EXPIRING_LIMIT,
  RECENT_LIMIT,
  ACTIVE_WINDOW_DAYS,
  PENDING_WINDOW_HOURS,
} from "../../config/admin-dashboard.js";
import { getAdminDashboardValidation } from "../../validation/admin/dashboard-validation.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, "0");
const monthLabel = ({ y, m }) => `${y}-${pad(m)}`;
// tanggal 1 bulan kalender, n bulan sebelum bulan {y, m}
const monthBack = ({ y, m }, n) => {
  const idx = y * 12 + (m - 1) - n;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1, d: 1 };
};

// Semua angka dihitung di backend dari satu `now`. Cakupan: akun role USER (super admin tidak dihitung sebagai
// pengguna). "Bulan ini" mengikuti zona waktu (?tz= > zona akun admin > Asia/Jakarta). `now` bisa diinjeksi (dipakai tes).
async function get(admin, params, now = new Date()) {
  const req = validate(getAdminDashboardValidation, params);
  const tz = req.tz ?? canonicalTimeZone(admin.timezone) ?? DEFAULT_TIMEZONE;

  // ---- bulan kalender menurut zona, paling lama dulu; yang terakhir = bulan ini ----
  const today = localDate(now, tz);
  const months = Array.from({ length: MONTHS }, (_, i) => {
    const first = monthBack(today, MONTHS - 1 - i);
    return { label: monthLabel(first), from: localMidnight(first, tz), to: localMidnight(nextMonthFirst(first), tz) };
  });
  const thisMonth = months[months.length - 1];

  const USER = { role: "USER" };
  const soon = new Date(now.getTime() + EXPIRING_DAYS * DAY_MS);
  const activeSince = new Date(now.getTime() - ACTIVE_WINDOW_DAYS * DAY_MS);
  const pendingSince = new Date(now.getTime() - PENDING_WINDOW_HOURS * HOUR_MS);
  const paid = { status: "PAID" };

  // status plan dihitung terhadap `now`, aturannya sama persis dengan getAccess (lib/plan-access.js)
  const proValid = { OR: [{ pro_ends_at: null }, { pro_ends_at: { gt: now } }] };
  const trialDead = { OR: [{ trial_ends_at: null }, { trial_ends_at: { lte: now } }] };
  const expiringTrial = { ...USER, is_active: true, plan: "TRIAL", trial_ends_at: { gt: now, lte: soon } };
  const expiringPro = { ...USER, is_active: true, plan: "PRO", pro_ends_at: { gt: now, lte: soon } };

  const [
    suspended,
    none,
    trial,
    expiredTrial,
    pro,
    proPermanent,
    expiredPro,
    newUsersByMonth,
    revenueByMonth,
    revenueAll,
    payers,
    pending,
    needsReview,
    expiringTrialCount,
    expiringProCount,
    expiringTrialRows,
    expiringProRows,
    bookingsTotal,
    bookingsThisMonth,
    activeUsers,
    recentUsers,
    recentOrders,
  ] = await Promise.all([
    prisma.user.count({ where: { ...USER, is_active: false } }),
    prisma.user.count({ where: { ...USER, plan: "NONE" } }),
    prisma.user.count({ where: { ...USER, plan: "TRIAL", trial_ends_at: { gt: now } } }),
    prisma.user.count({ where: { ...USER, plan: "TRIAL", ...trialDead } }),
    prisma.user.count({ where: { ...USER, plan: "PRO", ...proValid } }),
    prisma.user.count({ where: { ...USER, plan: "PRO", pro_ends_at: null } }),
    prisma.user.count({ where: { ...USER, plan: "PRO", pro_ends_at: { lte: now } } }),
    Promise.all(months.map((mo) => prisma.user.count({ where: { ...USER, created_at: { gte: mo.from, lt: mo.to } } }))),
    Promise.all(
      months.map((mo) =>
        prisma.subscription_order.aggregate({
          where: { ...paid, paid_at: { gte: mo.from, lt: mo.to } },
          _sum: { amount: true },
          _count: { _all: true },
        }),
      ),
    ),
    prisma.subscription_order.aggregate({ where: paid, _sum: { amount: true }, _count: { _all: true } }),
    prisma.subscription_order.groupBy({ by: ["user_id"], where: paid, _count: { _all: true } }),
    prisma.subscription_order.count({ where: { status: "PENDING", created_at: { gte: pendingSince } } }),
    prisma.subscription_order.aggregate({ where: { status: "NEEDS_REVIEW" }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.user.count({ where: expiringTrial }),
    prisma.user.count({ where: expiringPro }),
    prisma.user.findMany({
      where: expiringTrial,
      orderBy: [{ trial_ends_at: "asc" }, { id: "asc" }],
      take: EXPIRING_LIMIT,
      select: { id: true, name: true, email: true, business_name: true, trial_ends_at: true },
    }),
    prisma.user.findMany({
      where: expiringPro,
      orderBy: [{ pro_ends_at: "asc" }, { id: "asc" }],
      take: EXPIRING_LIMIT,
      select: { id: true, name: true, email: true, business_name: true, pro_ends_at: true },
    }),
    prisma.booking.count({ where: { user: USER } }),
    prisma.booking.count({ where: { user: USER, created_at: { gte: thisMonth.from, lt: thisMonth.to } } }),
    prisma.booking.groupBy({ by: ["user_id"], where: { user: USER, created_at: { gte: activeSince } }, _count: { _all: true } }),
    prisma.user.findMany({
      where: USER,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      take: RECENT_LIMIT,
      select: { id: true, name: true, email: true, business_name: true, role: true, plan: true, trial_ends_at: true, pro_ends_at: true, created_at: true },
    }),
    // paid_at null dikeluarkan: di Postgres urutan DESC menaruh NULL paling atas
    prisma.subscription_order.findMany({
      where: { ...paid, paid_at: { not: null } },
      orderBy: [{ paid_at: "desc" }, { id: "desc" }],
      take: RECENT_LIMIT,
      select: { id: true, plan_code: true, days: true, amount: true, paid_at: true, user: { select: { id: true, name: true, email: true } } },
    }),
  ]);

  // total = jumlah semua bucket plan, jadi kartu "total" dan rincian plan pasti sama
  const total = none + trial + expiredTrial + pro + expiredPro;

  const monthly = months.map((mo, i) => ({
    month: mo.label,
    revenue: revenueByMonth[i]._sum.amount ?? 0,
    paid_orders: revenueByMonth[i]._count._all,
    new_users: newUsersByMonth[i],
  }));
  const cur = monthly[monthly.length - 1];
  const prev = monthly[monthly.length - 2];

  const expiringUsers = [
    ...expiringTrialRows.map((u) => ({ id: u.id, name: u.name, email: u.email, business_name: u.business_name, plan: "TRIAL", ends_at: u.trial_ends_at })),
    ...expiringProRows.map((u) => ({ id: u.id, name: u.name, email: u.email, business_name: u.business_name, plan: "PRO", ends_at: u.pro_ends_at })),
  ]
    .sort((a, b) => a.ends_at - b.ends_at || a.id.localeCompare(b.id))
    .slice(0, EXPIRING_LIMIT)
    .map((u) => ({ ...u, days_left: Math.ceil((u.ends_at - now) / DAY_MS) }));

  return {
    timezone: tz,
    generated_at: now,
    users: {
      total,
      suspended,
      new_this_month: cur.new_users,
      new_last_month: prev.new_users,
      active_last_30_days: activeUsers.length,
    },
    plans: {
      none,
      trial,
      pro,
      pro_permanent: proPermanent,
      expired_trial: expiredTrial,
      expired_pro: expiredPro,
    },
    revenue: {
      currency: "IDR",
      this_month: cur.revenue,
      last_month: prev.revenue,
      all_time: revenueAll._sum.amount ?? 0,
      paid_orders_this_month: cur.paid_orders,
      paid_orders_all_time: revenueAll._count._all,
      paying_customers: payers.length,
    },
    orders: {
      pending: pending,
      needs_review: { count: needsReview._count._all, amount: needsReview._sum.amount ?? 0 },
    },
    monthly,
    expiring_soon: {
      window_days: EXPIRING_DAYS,
      count: expiringTrialCount + expiringProCount,
      users: expiringUsers,
    },
    usage: {
      bookings_total: bookingsTotal,
      bookings_this_month: bookingsThisMonth,
    },
    recent: {
      signups: recentUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        business_name: u.business_name,
        status: getAccess(u, now).status,
        created_at: u.created_at,
      })),
      payments: recentOrders.map((o) => ({
        order_id: o.id,
        plan_code: o.plan_code,
        days: o.days,
        amount: o.amount,
        paid_at: o.paid_at,
        user: o.user,
      })),
    },
  };
}

export default { get };
