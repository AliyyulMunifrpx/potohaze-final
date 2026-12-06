// lib/booking-metrics.js

const META = [
  {
    key: "total",
    name: "Semua booking",
    format: "number",
  },
  {
    key: "today",
    name: "Booking hari ini",
    format: "number",
  },
  {
    key: "paid",
    name: "Booking lunas",
    format: "number",
  },
  {
    key: "unpaid",
    name: "Booking belum lunas",
    format: "number",
  },
];

export const toBookingMetricList = (metrics) =>
  META.map((m) => ({
    ...m,
    value: metrics?.[m.key] ?? 0,
  }));
