// Taruh sebagai features/public/booking-form/api.js
// Panggilan API publik (tanpa login). Sengaja TANPA react-query supaya komponen form bisa dipakai di mana saja
// (halaman compro, halaman standalone) tanpa perlu QueryClientProvider.
// Error dilempar berbentuk axios ({ response: { status, data }, retryAfter }) supaya normalizeApiError bisa membacanya.

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error("Request gagal");
    err.response = { status: res.status, data: body };
    const retry = Number(res.headers?.get?.("Retry-After"));
    if (Number.isFinite(retry) && retry > 0) err.retryAfter = retry;
    throw err;
  }
  return body;
}

const enc = (slug) => encodeURIComponent(String(slug).trim());

// GET /api/public/booking-forms/:slug -> { data: { slug, intro_text, studio, packages } }
export function getPublicBookingForm(slug) {
  return request(`/api/public/booking-forms/${enc(slug)}`);
}

// POST /api/public/booking-forms/:slug/requests -> { data: { received: true } }
export function submitBookingRequest(slug, payload) {
  return request(`/api/public/booking-forms/${enc(slug)}/requests`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
