// Taruh sebagai lib/metricts/admin-stats.js (sejajar dengan lib/metricts/bookings.js)
// Response GET /api/admin/stats -> daftar { name, value } untuk MetricCard.

export function toAdminStatsMetricList(stats) {
  if (!stats) return [];
  return [
    { name: "Total User", value: stats.total_users },
    { name: "Aktif", value: stats.active_users },
    { name: "Nonaktif", value: stats.inactive_users },
    { name: "Baru 30 Hari", value: stats.new_last_30_days },
    { name: "Login 30 Hari", value: stats.logged_in_last_30_days },
  ];
}
