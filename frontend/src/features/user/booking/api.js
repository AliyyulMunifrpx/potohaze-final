import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang sudah ada

// Sudah ada
export async function fetchBookings(params) {
  const res = await api.get("/bookings", { params });
  return res.data;
}

// Server membalas { data: <booking> }, jadi di-unwrap di sini supaya
// komponen langsung menerima objek booking (booking.id, booking.name, dst.)
export async function fetchBooking(id) {
  const res = await api.get(`/bookings/${id}`);
  return res.data.data;
}

// payload hanya berisi field yang berubah, mis. { status: "CONFIRMED" }
export async function updateBooking({ id, payload }) {
  const res = await api.patch(`/bookings/${id}`, payload);
  return res.data.data;
}

export async function deleteBooking({ id }) {
  const res = await api.delete(`/bookings/${id}`);
  return res.data;
}

// Sub-resource booking. Semuanya dibalas { data: ... }, jadi di-unwrap di sini.

// -> { items: [{ id, title, order, is_done, done_at }], summary: { total, done } }
export async function fetchBookingChecklist(id) {
  const res = await api.get(`/bookings/${id}/checklist`);
  return res.data.data;
}

// -> { items: [{ id, name, amount, order }], summary: { total_price, total_modal, profit } }
export async function fetchBookingModalItems(id) {
  const res = await api.get(`/bookings/${id}/modal`);
  return res.data.data;
}

// -> { payments: [{ id, payment_no, payment_at, paid, type, note }], summary: {...} }
export async function fetchBookingPayments(id) {
  const res = await api.get(`/bookings/${id}/payments`);
  return res.data.data;
}

// -> [{ id, deadline, finish_at, workflow: { id, name, order } }], urut sesuai workflow user.
// "Selesai" = finish_at tidak null. id di level atas dipakai untuk PATCH.
export async function fetchBookingWorkflows(id) {
  const res = await api.get(`/bookings/${id}/workflows`);
  return res.data.data;
}

// PATCH progres satu tahap. workflowBookingId = `id` di level atas item GET /workflows.
// payload: { deadline?, finish_at? }, ISO dengan offset (kirim UTC) atau null. Minimal satu field.
// Berbeda dari endpoint baca, ini DICEK plan: bisa 403 PLAN_NOT_SELECTED / TRIAL_EXPIRED / PLAN_EXPIRED.
export async function updateBookingWorkflow({
  bookingId,
  workflowBookingId,
  payload,
}) {
  const res = await api.patch(
    `/bookings/${bookingId}/workflows/${workflowBookingId}`,
    payload,
  );
  return res.data?.data ?? res.data;
}

// POST /bookings. Server menghitung total_price; jangan kirim total_price,
// package_price, atau user_id (ditolak 400). start_at / end_at / deadline wajib
// ISO dengan offset: pakai zonedLocalToIso() dari lib/datetime.js.
// Membalas booking detail (bentuk sama dengan GET /bookings/:id).
export async function createBooking(payload) {
  const res = await api.post("/bookings", payload);
  return res.data.data;
}

// Pembayaran booking. payload create: { paid, type: "DP"|"INSTALLMENT"|"FULL", payment_at?, note? }
// payload update: field yang berubah saja (minimal satu); note: null / "" menghapus catatan.
// payment_no dibuat server, jangan dikirim. Respons create/update: { payment, summary }.
export async function createBookingPayment({ bookingId, payload }) {
  const res = await api.post(`/bookings/${bookingId}/payments`, payload);
  return res.data.data;
}

export async function updateBookingPayment({ bookingId, paymentId, payload }) {
  const res = await api.patch(
    `/bookings/${bookingId}/payments/${paymentId}`,
    payload,
  );
  return res.data.data;
}

// Respons: { summary }
export async function deleteBookingPayment({ bookingId, paymentId }) {
  const res = await api.delete(`/bookings/${bookingId}/payments/${paymentId}`);
  return res.data?.data ?? res.data;
}
