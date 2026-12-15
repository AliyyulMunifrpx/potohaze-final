import api from "../../../lib/api/client.js"; // sesuaikan dengan client yang kamu pakai di features/auth/api.js

export async function fetchDashboard() {
  const res = await api.get("/dashboard");
  return res.data.data;
}
