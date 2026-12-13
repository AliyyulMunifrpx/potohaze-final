import api from "../../../lib/api/client.js"; // sesuaikan dengan client yang kamu pakai

// tz opsional (zona IANA, mis. "Asia/Jakarta"). Tanpa tz, server memakai
// zona akun admin lalu Asia/Jakarta.
export async function fetchAdminDashboard(tz) {
  const res = await api.get("/admin/dashboard", {
    params: tz ? { tz } : undefined,
  });
  return res.data.data;
}
