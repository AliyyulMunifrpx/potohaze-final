import api from "../../../lib/api/client.js";

// GET: Daftar user dengan pagination dan pencarian
export async function fetchAdminUsers({
  page = 1,
  limit = 20,
  search = "",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const res = await api.get(`/admin/users?${params.toString()}`);
  return res.data;
}

// GET: Ringkasan statistik user
export async function fetchAdminStats() {
  const res = await api.get("/admin/stats");
  return res.data;
}

// PATCH: Suspend / aktifkan user
export async function updateUserStatus({ id, is_active }) {
  const res = await api.patch(`/admin/users/${id}/status`, {
    is_active,
  });

  return res.data;
}
