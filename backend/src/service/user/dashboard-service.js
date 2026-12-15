import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { normalizePhone } from "../../lib/customer-normalize.js";
import {
  localDate,
  localMidnight,
  shiftLocalDate,
  nextMonthFirst,
  formatLocalDate,
  canonicalTimeZone,
} from "../../lib/zoned-time.js";
import {
  DEFAULT_TIMEZONE,
  OPEN_STATUSES,
  WORK_STATUSES,
  RECEIVABLE_STATUSES,
  TASK_SESSION_STATUS,
  SESSIONS_WINDOW_DAYS,
  FOLLOW_UP_DAYS,
  TASKS_LIMIT,
  UNPAID_CLIENTS_LIMIT,
  BOOKINGS_MONTH_BY,
} from "../../config/dashboard.js";
import { getDashboardValidation } from "../../validation/user/dashboard-validation.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Semua angka dihitung di backend; "hari ini" / "bulan ini" mengikuti zona waktu dari ?tz=.
// `now` bisa diinjeksi (dipakai tes).
async function get(user, params, now = new Date()) {
  const req = validate(getDashboardValidation, params);
  const tz = req.tz ?? canonicalTimeZone(user.timezone) ?? DEFAULT_TIMEZONE; // ?tz= > zona akun > bawaan
  const userId = user.id;

  // ---- batas waktu menurut zona user ----
  const today = localDate(now, tz);
  const dayStart = (n) => localMidnight(shiftLocalDate(today, n), tz);
  const todayStart = dayStart(0);
  const tomorrowStart = dayStart(1);
  const monthFirst = { y: today.y, m: today.m, d: 1 };
  const monthStart = localMidnight(monthFirst, tz);
  const nextMonthStart = localMidnight(nextMonthFirst(today), tz);
  const in7Days = new Date(now.getTime() + SESSIONS_WINDOW_DAYS * DAY_MS);
  const followRanges = FOLLOW_UP_DAYS.map((n) => ({
    n,
    from: dayStart(n),
    to: dayStart(n + 1),
  }));

  const [
    sessionsNext7,
    overdue,
    editing,
    receivableBookings,
    paidRows,
    bookingsThisMonth,
    payments,
    todaySessions,
    todayWorkflows,
    followUpBookings,
  ] = await Promise.all([
    // sesi 7 hari ke depan (rolling dari sekarang)
    prisma.booking.count({
      where: {
        user_id: userId,
        status: { in: OPEN_STATUSES },
        start_at: { gte: now, lt: in7Days },
      },
    }),
    // tahap workflow yang deadline-nya lewat dan belum ditandai selesai
    prisma.workflowBooking.count({
      where: {
        deadline: { lt: now },
        finish_at: null,
        booking: { user_id: userId, status: { in: OPEN_STATUSES } },
      },
    }),
    // booking yang sesinya sudah selesai tapi masih ada tahap yang belum selesai
    prisma.booking.count({
      where: {
        user_id: userId,
        status: { in: WORK_STATUSES },
        end_at: { lte: now },
        workflow_booking: { some: { finish_at: null } },
      },
    }),
    // piutang: booking pasti + total_price
    prisma.booking.findMany({
      where: { user_id: userId, status: { in: RECEIVABLE_STATUSES } },
      select: {
        id: true,
        name: true,
        whatsapp: true,
        total_price: true,
        customer_id: true,
        customer: { select: { name: true, whatsapp: true } },
      },
      orderBy: { start_at: "desc" },
    }),
    prisma.payment.groupBy({
      by: ["booking_id"],
      where: {
        booking: { user_id: userId, status: { in: RECEIVABLE_STATUSES } },
      },
      _sum: { paid: true },
    }),
    // booking bulan ini (kalender, bukan 30 hari bergulir)
    prisma.booking.count({
      where: {
        user_id: userId,
        status: { not: "CANCELLED" },
        [BOOKINGS_MONTH_BY]: { gte: monthStart, lt: nextMonthStart },
      },
    }),
    // pembayaran masuk sejak tanggal 1 sampai sekarang
    prisma.payment.findMany({
      where: {
        booking: { user_id: userId },
        payment_at: { gte: monthStart, lte: now },
      },
      select: { payment_at: true, paid: true },
    }),
    // tugas hari ini: sesi pemotretan yang belum berakhir. Hanya booking CONFIRMED; INQUIRY / PENDING_DP
    // belum pasti jadi, jadi belum jadi tugas motret.
    prisma.booking.findMany({
      where: {
        user_id: userId,
        status: TASK_SESSION_STATUS,
        start_at: { gte: todayStart, lt: tomorrowStart },
        end_at: { gte: now },
      },
      select: {
        id: true,
        name: true,
        location: true,
        start_at: true,
        end_at: true,
      },
    }),
    // tugas hari ini: tahap workflow yang deadline-nya hari ini dan belum selesai
    prisma.workflowBooking.findMany({
      where: {
        deadline: { gte: todayStart, lt: tomorrowStart },
        finish_at: null,
        booking: { user_id: userId, status: { in: OPEN_STATUSES } },
      },
      select: {
        id: true,
        deadline: true,
        workflow: { select: { name: true } },
        booking: { select: { id: true, name: true, location: true } },
      },
    }),
    // follow up: sesi H-1 / H-3 / H-7
    prisma.booking.findMany({
      where: {
        user_id: userId,
        status: { in: OPEN_STATUSES },
        OR: followRanges.map((r) => ({ start_at: { gte: r.from, lt: r.to } })),
      },
      select: {
        id: true,
        name: true,
        whatsapp: true,
        location: true,
        start_at: true,
        status: true,
      },
    }),
  ]);

  // ---- piutang: booking belum lunas, total piutang, dan klien yang berutang ----
  const paidMap = new Map(
    paidRows.map((r) => [r.booking_id, r._sum.paid ?? 0]),
  );
  let unpaidBookings = 0;
  let totalReceivable = 0;
  const byClient = new Map();
  for (const b of receivableBookings) {
    const remaining = b.total_price - (paidMap.get(b.id) ?? 0);
    if (remaining <= 0) continue;
    unpaidBookings++;
    totalReceivable += remaining;

    // klien = customer; booking lama tanpa customer dikelompokkan per nomor WA
    const key = b.customer_id ?? `wa:${normalizePhone(b.whatsapp)}`;
    const c = byClient.get(key) ?? {
      customer_id: b.customer_id ?? null,
      name: b.customer?.name ?? b.name,
      // nomor klien: data klien (terbaru) dulu; kalau kosong / booking lama tanpa klien, pakai nomor di booking
      // (booking diurutkan dari sesi terbaru, jadi yang dipakai nomor booking terbaru)
      whatsapp: normalizePhone(b.customer?.whatsapp ?? b.whatsapp),
      receivable: 0,
    };
    c.receivable += remaining;
    byClient.set(key, c);
  }
  const unpaidClients = [...byClient.values()].sort(
    (a, b) => b.receivable - a.receivable || a.name.localeCompare(b.name),
  );

  // ---- grafik pembayaran masuk: satu titik per hari, tanggal 1 sampai hari ini ----
  const dailyMap = new Map();
  let incomeTotal = 0;
  for (const p of payments) {
    const key = formatLocalDate(localDate(p.payment_at, tz));
    dailyMap.set(key, (dailyMap.get(key) ?? 0) + p.paid);
    incomeTotal += p.paid;
  }
  const daily = [];
  for (let d = 1; d <= today.d; d++) {
    const key = formatLocalDate({ ...monthFirst, d });
    daily.push({ date: key, amount: dailyMap.get(key) ?? 0 });
  }

  // ---- tugas hari ini: sesi + tahap workflow, urut waktu ----
  const tasks = [
    ...todaySessions.map((b) => ({
      _at: b.start_at,
      _rank: 0,
      type: "SESSION",
      booking_id: b.id,
      name: b.name,
      location: b.location,
      start_at: b.start_at,
      end_at: b.end_at,
    })),
    ...todayWorkflows.map((w) => ({
      _at: w.deadline,
      _rank: 1,
      type: "WORKFLOW",
      workflow: w.workflow.name, // "Editing", "Cetak", ...
      workflow_booking_id: w.id,
      booking_id: w.booking.id,
      name: w.booking.name,
      location: w.booking.location,
      deadline: w.deadline,
    })),
  ].sort(
    (a, b) =>
      a._at - b._at ||
      a._rank - b._rank ||
      a.booking_id.localeCompare(b.booking_id),
  );

  const shownTasks = tasks.slice(0, TASKS_LIMIT);
  const sessionIds = shownTasks
    .filter((t) => t.type === "SESSION")
    .map((t) => t.booking_id);
  const checklistRows = sessionIds.length
    ? await prisma.bookingChecklistItem.groupBy({
        by: ["booking_id"],
        where: { booking_id: { in: sessionIds }, is_done: false },
        _count: { _all: true },
      })
    : [];
  const checklistMap = new Map(
    checklistRows.map((r) => [r.booking_id, r._count._all]),
  );
  const taskItems = shownTasks.map(({ _at, _rank, ...t }) =>
    t.type === "SESSION"
      ? { ...t, checklist_remaining: checklistMap.get(t.booking_id) ?? 0 }
      : t,
  );

  // ---- follow up: H-1 dulu, lalu H-3, lalu H-7 ----
  const followUps = followUpBookings
    .map((b) => ({
      booking_id: b.id,
      name: b.name,
      whatsapp: normalizePhone(b.whatsapp),
      location: b.location,
      status: b.status,
      start_at: b.start_at,
      days_before: followRanges.find(
        (r) => b.start_at >= r.from && b.start_at < r.to,
      ).n,
    }))
    .sort((a, b) => a.days_before - b.days_before || a.start_at - b.start_at);

  return {
    timezone: tz,
    generated_at: now.toISOString(),
    metrics: {
      overdue_tasks: overdue,
      sessions_next_7_days: sessionsNext7,
      editing_in_progress: editing,
      unpaid_bookings: unpaidBookings,
      bookings_this_month: bookingsThisMonth,
      total_receivable: totalReceivable,
    },
    income: {
      from: daily[0].date,
      to: daily[daily.length - 1].date,
      total: incomeTotal,
      daily,
    },
    tasks_today: { total: tasks.length, items: taskItems },
    follow_ups: { total: followUps.length, items: followUps }, // semua yang masuk kriteria, tanpa batas
    unpaid_clients: {
      total: unpaidClients.length,
      items: unpaidClients.slice(0, UNPAID_CLIENTS_LIMIT),
    },
  };
}

export default { get };
