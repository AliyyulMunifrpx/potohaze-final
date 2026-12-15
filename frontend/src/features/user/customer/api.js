import api from "../../../lib/api/client.js"; // samakan dengan client di features/auth/api.js

// Response: { metrics, data: [...], paging } (seluruh body dikembalikan)
export async function fetchCustomers(params) {
  const res = await api.get("/customers", { params });
  return res.data;
}

// Daftar asal klien untuk dropdown filter
export async function fetchCustomerSources() {
  const res = await api.get("/customers/sources");
  return res.data.data;
}

export async function createCustomer(payload) {
  const res = await api.post("/customers", payload);
  return res.data.data;
}

export async function fetchCustomer(id) {
  const res = await api.get(`/customers/${id}`);
  return res.data.data;
}

export async function updateCustomer(id, payload) {
  const res = await api.patch(`/customers/${id}`, payload);
  return res.data.data;
}

export async function deleteCustomer(id, force = false) {
  const res = await api.delete(`/customers/${id}`, {
    params: force ? { force: "true" } : undefined,
  });

  return res.data.data;
}
