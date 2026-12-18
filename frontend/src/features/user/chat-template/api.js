import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Semua respons dibalas { data: ... }, jadi di-unwrap di sini.

// params: { kind? }. Template milik user (termasuk yang nonaktif) + template bawaan yang aktif.
export async function fetchChatTemplates(params) {
  const res = await api.get("/chat-templates", { params });
  return res.data.data;
}

// -> { placeholders: [{ key, example, description, needs }], kinds: [...], max_body_length }
export async function fetchChatPlaceholders() {
  const res = await api.get("/chat-templates/placeholders");
  return res.data.data;
}

// payload: { kind, name, body, is_active?, sort_order? }
export async function createChatTemplate(payload) {
  const res = await api.post("/chat-templates", payload);
  return res.data.data;
}

// payload: field yang berubah saja (minimal satu)
export async function updateChatTemplate({ id, payload }) {
  const res = await api.patch(`/chat-templates/${id}`, payload);
  return res.data.data;
}

// Respons: { data: "OK" }
export async function deleteChatTemplate({ id }) {
  const res = await api.delete(`/chat-templates/${id}`);
  return res.data;
}

// Mengisi template dengan data booking. Tidak menyimpan apa pun.
// params: { payment_id?, tz? }
// -> { template, text, missing: [key], payment_id, timezone, dp: { dp_amount, dp_paid, dp_remaining, dp_is_paid_off } }
export async function renderChatTemplate({ bookingId, templateId, params }) {
  const res = await api.get(
    `/bookings/${bookingId}/chat-templates/${templateId}/render`,
    { params },
  );
  return res.data.data;
}
export async function renderCustomerChatTemplate({
  customerId,
  templateId,
  params,
}) {
  const res = await api.get(
    `/customers/${customerId}/chat-templates/${templateId}/render`,
    { params },
  );
  return res.data.data;
}
