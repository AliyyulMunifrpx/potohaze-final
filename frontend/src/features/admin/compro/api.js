import api from "../../../lib/api/client.js";

// GET: Semua template (aktif dan nonaktif)
export async function fetchAdminComproTemplates() {
  const res = await api.get("/admin/compro-templates");
  return res.data;
}

// GET: Detail satu template
export async function fetchAdminComproTemplate(id) {
  const res = await api.get(`/admin/compro-templates/${id}`);
  return res.data;
}

// POST: Buat template
export async function createComproTemplate(payload) {
  const res = await api.post("/admin/compro-templates", payload);
  return res.data;
}

// PATCH: Update template
export async function updateComproTemplate(id, payload) {
  const res = await api.patch(`/admin/compro-templates/${id}`, payload);
  return res.data;
}

// DELETE: Hapus template
export async function deleteComproTemplate(id) {
  const res = await api.delete(`/admin/compro-templates/${id}`);
  return res.data;
}

// PUT: Upload preview template
export async function uploadComproTemplatePreview(id, file) {
  const body = new FormData();
  body.append("file", file);

  const res = await api.put(`/admin/compro-templates/${id}/preview`, body);

  return res.data;
}
