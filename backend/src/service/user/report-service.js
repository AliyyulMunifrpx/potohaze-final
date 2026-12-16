import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { localDate, localMidnight, shiftLocalDate, nextMonthFirst, formatLocalDate } from "../../lib/zoned-time.js";
import { getReportValidation } from "../../validation/user/report-validation.js";
import {
  REPORT_DAILY_MAX_DAYS,
  REPORT_TOP_N,
  REPORT_SALES_BY,
  SALES_STATUSES,
} from "../../config/report.js";

const DAY_MS = 86_400_000;
const PAYMENT_TYPES = ["DP", "INSTALLMENT", "FULL"];
const STATUSES = ["INQUIRY", "PENDING_DP", "CONFIRMED", "COMPLETED", "CANCELLED"];

const norm = (s) => String(s ?? "").trim().toLowerCase();
const sumBy = (rows, f) => rows.reduce((s, r) => s + f(r), 0);
const round1 = (n) => Math.round(n * 10) / 10;
// persen dengan 1 desimal; null kalau pembaginya 0 (nggak bisa dipersenkan)
const pct = (a, b) => (b === 0 ? null : round1((a / b) * 100));
const change = (current, previous) => ({
  current,
  previous,
  // naik / turun dibanding periode sebelumnya; null kalau periode sebelumnya 0
  change_percent: previous === 0 ? null : round1(((current - previous) / Math.abs(previous)) * 100),
});

const daysBetween = (a, b) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS) + 1;

// Rincian per kelompok. Kunci dinormalisasi (huruf kecil, spasi pinggir dibuang) supaya "Wisuda" dan "wisuda "
// satu kelompok; nama yang tampil = yang pertama ditemui. Diurutkan nilai terbesar, tie-break jumlah lalu nama.
// Hanya TOP_N baris; sisanya digabung di `others` (null kalau nggak ada sisa) sehingga jumlah semua baris
// ditambah others selalu sama dengan totalnya.
function groupTop(rows, { key, name, extra = () => ({}), value, fields }) {
  const groups = new Map();
  for (const r of rows) {
    const k = key(r);
    let g = groups.get(k);
    if (!g) {
      g = { name: name(r), ...extra(r), ...Object.fromEntries(fields.map((f) => [f, 0])) };
      groups.set(k, g);
    }
    for (const f of fields) g[f] += value(r)[f];
  }
  const sorted = [...groups.values()].sort(
    (a, b) => b[fields[0]] - a[fields[0]] || b[fields[1]] - a[fields[1]] || a.name.localeCompare(b.name),
  );
  const items = sorted.slice(0, REPORT_TOP_N);
  const rest = sorted.slice(REPORT_TOP_N);
  const others = rest.length
    ? { groups: rest.length, ...Object.fromEntries(fields.map((f) => [f, sumBy(rest, (g) => g[f])])) }
    : null;
  return { items, others };
}

// Semua data satu periode [fromAt, toAt): pembayaran masuk, booking penjualan, modal, dan pembayaran-sampai-sekarang
// untuk booking penjualan itu.
async function loadPeriod(userId, fromAt, toAt) {
  const salesWhere = {
    user_id: userId,
    status: { in: SALES_STATUSES },
    [REPORT_SALES_BY]: { gte: fromAt, lt: toAt },
  };

  const [payments, bookings, modalItems, paidRows] = await Promise.all([
    // uang masuk: semua pembayaran bertanggal di periode, apa pun status bookingnya
    prisma.payment.findMany({
      where: { booking: { user_id: userId }, payment_at: { gte: fromAt, lt: toAt } },
      select: { payment_at: true, paid: true, type: true, booking: { select: { status: true } } },
    }),
    prisma.booking.findMany({
      where: salesWhere,
      select: {
        id: true,
        name: true,
        customer_id: true,
        customer: { select: { name: true } },
        package_name: true,
        package_price: true,
        total_price: true,
        session_type: true,
        client_source: true,
        start_at: true,
        created_at: true,
      },
      orderBy: [{ [REPORT_SALES_BY]: "asc" }, { id: "asc" }],
    }),
    prisma.bookingModalItem.findMany({
      where: { booking: salesWhere },
      select: { booking_id: true, name: true, amount: true },
    }),
    // total pembayaran (sampai sekarang, bukan hanya di periode) untuk booking penjualan periode ini
    prisma.payment.groupBy({
      by: ["booking_id"],
      where: { booking: salesWhere },
      _sum: { paid: true },
    }),
  ]);

  const modalByBooking = new Map();
  for (const m of modalItems) modalByBooking.set(m.booking_id, (modalByBooking.get(m.booking_id) ?? 0) + m.amount);
  const paidByBooking = new Map(paidRows.map((r) => [r.booking_id, r._sum.paid ?? 0]));

  const rows = bookings.map((b) => {
    const modal = modalByBooking.get(b.id) ?? 0;
    return { ...b, modal, profit: b.total_price - modal, paid: paidByBooking.get(b.id) ?? 0 };
  });

  const revenue = sumBy(rows, (r) => r.total_price);
  const modal = sumBy(rows, (r) => r.modal);
  return {
    payments,
    rows,
    modalItems,
    cash_total: sumBy(payments, (p) => p.paid),
    revenue,
    modal,
    profit: revenue - modal,
  };
}

// Laporan satu periode, semua angka dihitung di backend. `from` / `to` = tanggal lokal (kedua ujung ikut), kalau
// nggak dikirim = bulan kalender berjalan. Periode pembanding = periode dengan jumlah hari sama persis sebelumnya.
// `now` bisa diinjeksi (dipakai tes).
async function get(user, params, now = new Date()) {
  const req = validate(getReportValidation, params);
  const tz = userTimeZone(user, req.tz);
  const userId = user.id;

  let from = req.from;
  let to = req.to;
  if (!from) {
    const today = localDate(now, tz);
    from = { y: today.y, m: today.m, d: 1 };
    to = shiftLocalDate(nextMonthFirst(today), -1);
  }
  const days = daysBetween(from, to);
  const fromAt = localMidnight(from, tz);
  const toAt = localMidnight(shiftLocalDate(to, 1), tz); // batas atas eksklusif = awal hari setelah `to`

  const prevTo = shiftLocalDate(from, -1);
  const prevFrom = shiftLocalDate(from, -days);
  const prevFromAt = localMidnight(prevFrom, tz);

  const [cur, prev, statusRows, addOnRows] = await Promise.all([
    loadPeriod(userId, fromAt, toAt),
    loadPeriod(userId, prevFromAt, fromAt),
    prisma.booking.groupBy({
      by: ["status"],
      where: { user_id: userId, [REPORT_SALES_BY]: { gte: fromAt, lt: toAt } },
      _count: { _all: true },
      _sum: { total_price: true },
    }),
    prisma.additionalCostBooking.findMany({
      where: {
        booking: { user_id: userId, status: { in: SALES_STATUSES }, [REPORT_SALES_BY]: { gte: fromAt, lt: toAt } },
      },
      select: { name: true, price: true, additionalCost: { select: { id: true, name: true } } },
    }),
  ]);

  // ---- klien: aktif di periode ini, dan yang sudah pernah punya booking penjualan sebelum periode ----
  const activeIds = [...new Set(cur.rows.map((r) => r.customer_id).filter(Boolean))];
  const earlier = activeIds.length
    ? await prisma.booking.groupBy({
        by: ["customer_id"],
        where: {
          user_id: userId,
          customer_id: { in: activeIds },
          status: { in: SALES_STATUSES },
          [REPORT_SALES_BY]: { lt: fromAt },
        },
        _count: { _all: true },
      })
    : [];
  const clientKey = (r) => r.customer_id ?? `n:${norm(r.name)}`;
  const activeClients = new Set(cur.rows.map(clientKey)).size;

  // ---- ringkasan ----
  const revenue = cur.revenue;
  const packageRevenue = sumBy(cur.rows, (r) => r.package_price);
  const paidToDate = sumBy(cur.rows, (r) => r.paid);
  const sales = {
    bookings: cur.rows.length,
    revenue,
    package_revenue: packageRevenue,
    additional_cost_revenue: revenue - packageRevenue,
    modal: cur.modal,
    profit: cur.profit,
    margin_percent: pct(cur.profit, revenue),
    avg_booking_value: cur.rows.length ? Math.round(revenue / cur.rows.length) : null,
    paid_to_date: paidToDate,
    // belum terbayar: per booking max(0, harga - dibayar), jadi kelebihan bayar satu booking nggak menutupi
    // tunggakan booking lain
    outstanding: sumBy(cur.rows, (r) => Math.max(0, r.total_price - r.paid)),
  };

  const byType = Object.fromEntries(PAYMENT_TYPES.map((t) => [t, { count: 0, amount: 0 }]));
  for (const p of cur.payments) {
    byType[p.type].count += 1;
    byType[p.type].amount += p.paid;
  }
  const cash = {
    total: cur.cash_total,
    payments_count: cur.payments.length,
    by_type: byType,
    // sudah termasuk di total: uang yang masuk di booking yang kemudian dibatalkan (mis. DP yang nggak dikembalikan)
    on_cancelled: sumBy(
      cur.payments.filter((p) => p.booking.status === "CANCELLED"),
      (p) => p.paid,
    ),
  };

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, { count: 0, total_price: 0 }]));
  for (const r of statusRows) byStatus[r.status] = { count: r._count._all, total_price: r._sum.total_price ?? 0 };

  // ---- rincian ----
  const bookingFields = ["revenue", "bookings", "profit"];
  const bookingValue = (r) => ({ revenue: r.total_price, bookings: 1, profit: r.profit });
  const groupBookings = (key, name, extra) =>
    groupTop(cur.rows, { key, name, extra, value: bookingValue, fields: bookingFields });

  const breakdown = {
    by_package: groupBookings((r) => norm(r.package_name), (r) => r.package_name.trim()),
    by_session_type: groupBookings((r) => norm(r.session_type), (r) => r.session_type.trim()),
    by_client_source: groupBookings((r) => norm(r.client_source), (r) => r.client_source.trim()),
    top_clients: groupBookings(
      clientKey,
      (r) => (r.customer?.name ?? r.name).trim(),
      (r) => ({ customer_id: r.customer_id ?? null }),
    ),
    additional_costs: groupTop(addOnRows, {
      // jenis master dikelompokkan per id; biaya custom per nama (tanpa beda huruf besar/kecil)
      key: (r) => (r.additionalCost ? r.additionalCost.id : `c:${norm(r.name)}`),
      name: (r) => (r.additionalCost ? r.additionalCost.name : r.name.trim()),
      value: (r) => ({ total: r.price, bookings: 1 }),
      fields: ["total", "bookings"],
    }),
    modal_items: groupTop(cur.modalItems, {
      key: (r) => norm(r.name),
      name: (r) => r.name.trim(),
      value: (r) => ({ amount: r.amount, bookings: 1 }),
      fields: ["amount", "bookings"],
    }),
  };

  // ---- tren ----
  const daily = days <= REPORT_DAILY_MAX_DAYS;
  const bucketOf = (date) => {
    const l = localDate(date, tz);
    return daily ? formatLocalDate(l) : formatLocalDate({ ...l, d: 1 }).slice(0, 7);
  };
  const buckets = new Map();
  if (daily) {
    for (let i = 0; i < days; i++) buckets.set(formatLocalDate(shiftLocalDate(from, i)), null);
  } else {
    let cursor = { y: from.y, m: from.m, d: 1 };
    const last = { y: to.y, m: to.m, d: 1 };
    while (cursor.y < last.y || (cursor.y === last.y && cursor.m <= last.m)) {
      buckets.set(formatLocalDate(cursor).slice(0, 7), null);
      cursor = nextMonthFirst(cursor);
    }
  }
  for (const k of buckets.keys()) buckets.set(k, { label: k, cash_in: 0, bookings: 0, revenue: 0, profit: 0 });
  for (const p of cur.payments) buckets.get(bucketOf(p.payment_at)).cash_in += p.paid;
  for (const r of cur.rows) {
    const b = buckets.get(bucketOf(r[REPORT_SALES_BY]));
    b.bookings += 1;
    b.revenue += r.total_price;
    b.profit += r.profit;
  }

  return {
    period: {
      from: formatLocalDate(from),
      to: formatLocalDate(to),
      days,
      timezone: tz,
      starts_at: fromAt,
      ends_at: toAt, // eksklusif: awal hari setelah `to`
      granularity: daily ? "day" : "month",
    },
    generated_at: now,
    cash,
    sales,
    bookings: {
      total: sumBy(Object.values(byStatus), (s) => s.count),
      by_status: byStatus,
    },
    comparison: {
      previous_period: { from: formatLocalDate(prevFrom), to: formatLocalDate(prevTo) },
      cash: change(cur.cash_total, prev.cash_total),
      revenue: change(cur.revenue, prev.revenue),
      profit: change(cur.profit, prev.profit),
      bookings: change(cur.rows.length, prev.rows.length),
    },
    clients: { active: activeClients, returning: earlier.length },
    breakdown,
    trend: [...buckets.values()],
  };
}

export default { get };
