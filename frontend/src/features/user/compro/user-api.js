import api from "../../../lib/api/client.js";

// GET: Template aktif
export async function fetchComproTemplates() {
  const res = await api.get("/company-profile/templates");
  return res.data;
}

// GET: Detail template + schema
export async function fetchComproTemplate(id) {
  const res = await api.get(`/company-profile/templates/${id}`);
  return res.data;
}

// GET: Compro milik user
export async function fetchMyCompro() {
  const res = await api.get("/company-profile");
  return res.data;
}

// POST: Buat compro
export async function createCompro(payload) {
  const res = await api.post("/company-profile", payload);
  return res.data;
}

// PATCH: Update compro
export async function updateCompro(payload) {
  const res = await api.patch("/company-profile", payload);
  return res.data;
}

// POST: Publish compro
export async function publishCompro() {
  const res = await api.post("/company-profile/publish");
  return res.data;
}

// POST: Unpublish compro
export async function unpublishCompro() {
  const res = await api.post("/company-profile/unpublish");
  return res.data;
}

// DELETE: Hapus compro
export async function deleteCompro() {
  const res = await api.delete("/company-profile");
  return res.data;
}

// DELETE: Hapus foto dari galeri
export async function deleteComproAsset(id) {
  const res = await api.delete(`/company-profile/assets/${id}`);
  return res.data;
}

// GET: Galeri foto user
export async function fetchComproAssets() {
  const res = await api.get("/company-profile/assets");
  return res.data;
}

// POST: Upload foto (multipart/form-data)
export async function uploadComproAsset(file) {
  const body = new FormData();
  body.append("file", file);

  const res = await api.post("/company-profile/assets", body);
  return res.data;
}
