import api from "../../../lib/api/client.js";

export async function fetchPackages() {
  const res = await api.get("/packages");
  return res.data.data;
}

export async function fetchPackage(id) {
  const res = await api.get(`/packages/${id}`);
  return res.data.data;
}

export async function createPackage(payload) {
  const res = await api.post("/packages", payload);
  return res.data.data;
}

export async function updatePackage(id, payload) {
  const res = await api.patch(`/packages/${id}`, payload);
  return res.data.data;
}

export async function deletePackage(id) {
  const res = await api.delete(`/packages/${id}`);
  return res.data.data;
}
