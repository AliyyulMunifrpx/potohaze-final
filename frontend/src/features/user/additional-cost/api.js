import api from "../../../lib/api/client.js"; // samakan dengan client di features/auth/api.js

// Response: { data: [{ id, name }, ...] } urut nama, tanpa paging.
// `params.search` (opsional) mencocokkan nama.
export async function fetchAdditionalCosts(params) {
  const res = await api.get("/additional-costs", { params });
  return res.data.data;
}

// Response: { id, name }
export async function createAdditionalCost(name) {
  const res = await api.post("/additional-costs", { name });
  return res.data.data;
}

// Response: { id, name }
export async function updateAdditionalCost(id, name) {
  const res = await api.patch(`/additional-costs/${id}`, { name });
  return res.data.data;
}

// Response: "OK". Ditolak 409 kalau masih dipakai booking.
export async function deleteAdditionalCost(id) {
  const res = await api.delete(`/additional-costs/${id}`);
  return res.data.data;
}
