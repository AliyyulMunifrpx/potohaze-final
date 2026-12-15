import api from "../../../lib/api/client.js";

// GET: semua tahap milik user
export async function fetchWorkflows() {
  const res = await api.get("/workflows");
  return res.data.data;
}

// POST: tambah tahap
export async function createWorkflow(name) {
  const res = await api.post("/workflows", { name });
  return res.data.data;
}

// PATCH: ubah nama tahap
export async function updateWorkflow(id, name) {
  const res = await api.patch(`/workflows/${id}`, { name });
  return res.data.data;
}

// DELETE: hapus tahap
export async function deleteWorkflow(id, force = false) {
  const res = await api.delete(`/workflows/${id}`, {
    params: force ? { force: true } : {},
  });

  return res.data.data;
}

// PUT: atur ulang semua urutan tahap
export async function reorderWorkflows(ids) {
  const res = await api.put("/workflows/order", { ids });
  return res.data.data;
}
