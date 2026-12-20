// lib/dashboard-metrics.js
const META = [
  {
    key: "overdue_tasks",
    name: "Tugas melewati deadline",
    format: "number",
    highlight: true,
  },
  {
    key: "sessions_next_7_days",
    name: "Sesi 7 hari ke depan",
    format: "number",
  },
  {
    key: "editing_in_progress",
    name: "Sedang dikerjakan",
    format: "number",
  },
  { key: "unpaid_bookings", name: "Booking belum lunas", format: "number" },
  {
    key: "bookings_this_month",
    name: "Total booking bulan ini",
    format: "number",
  },
  { key: "total_receivable", name: "Total piutang", format: "currency" },
];

export const toMetricList = (metrics) =>
  META.map((m) => ({ ...m, value: metrics?.[m.key] ?? 0 }));
