import api from "../../../lib/api/client.js";

// Ambil pengaturan booking form
export async function fetchBookingForm() {
  const res = await api.get("/booking-form");
  return res.data.data ?? null;
}

// Simpan pengaturan booking form
export async function saveBookingForm(payload) {
  const res = await api.put("/booking-form", payload);
  return res.data.data ?? null;
}
