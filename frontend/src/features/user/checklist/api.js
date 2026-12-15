import api from "../../../lib/api/client.js"; // samakan dengan client di features/auth/api.js

// Response: { data: [{ id, title, order }, ...] } urut `order`
export async function fetchChecklistTemplate() {
  const res = await api.get("/checklist-template");
  return res.data.data;
}

// Item baru masuk di urutan terakhir. Response: { id, title, order }
export async function createChecklistItem(title) {
  const res = await api.post("/checklist-template", { title });
  return res.data.data;
}

// Response: item terbaru { id, title, order }
export async function updateChecklistItem(id, title) {
  const res = await api.patch(`/checklist-template/${id}`, { title });
  return res.data.data;
}

// Response: "OK". Checklist booking yang sudah ada tidak berubah (salinan).
export async function deleteChecklistItem(id) {
  const res = await api.delete(`/checklist-template/${id}`);
  return res.data.data;
}

// Kirim SEMUA id item dari yang pertama sampai terakhir.
// Response: daftar terbaru dengan bentuk sama seperti list.
export async function reorderChecklistTemplate(ids) {
  const res = await api.put("/checklist-template/order", { ids });
  return res.data.data;
}
