import api from "../../../lib/api/client.js"; // samakan dengan client di features/auth/api.js

// Response: { data: [...] } (satu daftar datar urut waktu)
export async function fetchCalendar(params) {
  const res = await api.get("/calendar", { params });
  return res.data.data;
}
