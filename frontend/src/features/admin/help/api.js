import api from "../../../lib/api/client.js";

// Pages
export async function fetchAdminHelpPages() {
  const res = await api.get("/admin/help/pages");
  return res.data.data;
}

export async function fetchAdminHelpPage(id) {
  const res = await api.get(`/admin/help/pages/${id}`);
  return res.data.data;
}

export async function createHelpPage(payload) {
  const res = await api.post("/admin/help/pages", payload);
  return res.data.data;
}

export async function updateHelpPage(id, payload) {
  const res = await api.patch(`/admin/help/pages/${id}`, payload);
  return res.data.data;
}

export async function deleteHelpPage(id) {
  const res = await api.delete(`/admin/help/pages/${id}`);
  return res.data.data;
}

// Assets
export async function fetchAdminHelpAssets() {
  const res = await api.get("/admin/help/assets");
  return res.data.data;
}

export async function uploadHelpAsset({ name, file }) {
  const body = new FormData();
  body.append("name", name);
  body.append("file", file);

  const res = await api.post("/admin/help/assets", body);
  return res.data.data;
}

export async function deleteHelpAsset(id) {
  const res = await api.delete(`/admin/help/assets/${id}`);
  return res.data.data;
}
