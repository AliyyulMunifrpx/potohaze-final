import api from "../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Semua template (aktif dan nonaktif), lengkap dengan schema dan profiles_using.
export async function fetchAdminComproTemplates() {
  const res = await api.get("/admin/compro-templates");
  return res.data;
}

export async function createComproTemplate(payload) {
  const res = await api.post("/admin/compro-templates", payload);
  return res.data;
}
