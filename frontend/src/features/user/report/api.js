import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Laporan usaha untuk SATU periode. Semua angka dihitung di backend dari data saat ini.
//
// from / to: tanggal LOKAL "YYYY-MM-DD" (bukan ISO UTC), kedua-duanya ikut dihitung,
//            harus dikirim berdua atau tidak sama sekali (tidak dikirim = bulan berjalan),
//            maksimal 366 hari.
// tz:        zona IANA, menimpa user.timezone (jarang perlu).
//
// Dua dasar hitung yang SENGAJA berbeda:
//   cash                            -> tanggal pembayaran (payment_at)
//   sales, breakdown, clients, trend -> jadwal sesi (start_at), hanya booking
//                                       PENDING_DP / CONFIRMED / COMPLETED
//
// -> {
//   period: { from, to, days, timezone, starts_at, ends_at, granularity: "day" | "month" },
//   generated_at,
//   cash: { total, payments_count, by_type: { DP|INSTALLMENT|FULL: { count, amount } }, on_cancelled },
//   sales: { bookings, revenue, package_revenue, additional_cost_revenue, modal, profit,
//            margin_percent | null, avg_booking_value | null, paid_to_date, outstanding },
//   bookings: { total, by_status: { INQUIRY|PENDING_DP|CONFIRMED|COMPLETED|CANCELLED: { count, total_price } } },
//   comparison: { previous_period: { from, to },
//                 cash|revenue|profit|bookings: { current, previous, change_percent | null } },
//   clients: { active, returning },
//   breakdown: { by_package | by_session_type | by_client_source | top_clients | additional_costs | modal_items:
//                { items: [...maks 10], others: { groups, ... } | null } },
//   trend: [{ label, cash_in, bookings, revenue, profit }],
// }
export async function fetchReport({ from, to, tz } = {}) {
  const params = {};
  if (from && to) {
    params.from = from;
    params.to = to;
  }
  if (tz) params.tz = tz;

  const res = await api.get("/reports", { params });
  return res.data.data;
}
