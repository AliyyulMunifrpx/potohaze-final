// Response GET /api/customers -> metrics:
// { total, new_this_month, no_booking, repeat }
// Urutan array = urutan kartu (kartu pertama jadi `primary`).
export const toCustomerMetricList = (metrics) => [
  { key: "total", name: "Total Klien", value: metrics?.total ?? 0 },
  {
    key: "new_this_month",
    name: "Baru Bulan Ini",
    value: metrics?.new_this_month ?? 0,
  },
  {
    key: "no_booking",
    name: "Belum Pernah Booking",
    value: metrics?.no_booking ?? 0,
  },
  { key: "repeat", name: "Repeat Order", value: metrics?.repeat ?? 0 },
];
