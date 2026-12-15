import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Daftar template untuk USER: hanya yang aktif, lengkap dengan layout dan fields, maksimal 200.
// Dipanggil sekali, hasilnya dipakai untuk semua kartu pratinjau.
export async function fetchCollageTemplates() {
  const res = await api.get("/collage-templates");
  return res.data;
}

export async function fetchAdminCollageTemplates() {
  const res = await api.get("/admin/collage-templates");
  return res.data;
}

// Satu template (admin). Bentuk response diasumsikan { data: {...} } atau objek langsung.
export async function fetchAdminCollageTemplate(id) {
  const res = await api.get(`/admin/collage-templates/${id}`);
  return res.data;
}

export async function createCollageTemplate(payload) {
  const res = await api.post("/admin/collage-templates", payload);
  return res.data;
}

export async function updateCollageTemplate(id, payload) {
  const res = await api.patch(`/admin/collage-templates/${id}`, payload);
  return res.data;
}

export async function deleteCollageTemplate(id) {
  const res = await api.delete(`/admin/collage-templates/${id}`);
  return res.data;
}

export async function fetchAdminCollageAssets() {
  const res = await api.get("/admin/collage-assets");
  return res.data;
}

// Upload gambar dekorasi: multipart/form-data dengan field `name` dan `file`.
export async function uploadCollageAsset({ name, file }) {
  const form = new FormData();
  form.append("name", name);
  form.append("file", file);

  const res = await api.post("/admin/collage-assets", form);
  return res.data;
}

// Gambar yang masih dipakai template ditolak 409 COLLAGE_ASSET_IN_USE dengan
// details: { templates: [{ id, key, name }] }, yang sebaiknya ditampilkan ke admin.
export async function deleteCollageAsset(id) {
  const res = await api.delete(`/admin/collage-assets/${id}`);
  return res.data;
}
