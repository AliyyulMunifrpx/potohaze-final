import api from "../../../lib/api/client.js";

export async function fetchModalTemplate() {
  const res = await api.get("/modal-template");
  return res.data.data;
}

export async function createModalTemplate(payload) {
  const res = await api.post("/modal-template", payload);
  return res.data.data;
}

export async function updateModalTemplate(id, payload) {
  const res = await api.patch(`/modal-template/${id}`, payload);
  return res.data.data;
}

export async function deleteModalTemplate(id) {
  const res = await api.delete(`/modal-template/${id}`);
  return res.data.data;
}

export async function reorderModalTemplate(ids) {
  const res = await api.put("/modal-template/order", { ids });
  return res.data.data;
}
