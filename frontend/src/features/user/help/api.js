import api from "../../../lib/api/client.js";

// Daftar halaman bantuan aktif
export async function fetchHelpPages() {
  const res = await api.get("/help");
  return res.data.data;
}

// Detail satu halaman bantuan
export async function fetchHelpPage(key) {
  const res = await api.get(`/help/${encodeURIComponent(key)}`);
  return res.data.data;
}
