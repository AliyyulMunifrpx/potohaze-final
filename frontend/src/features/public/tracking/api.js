import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Sisi KLIEN: halaman publik /track/[token]. Tanpa login. Aksesnya lewat token.
// Kalau instance api Anda punya interceptor yang me-refresh sesi saat 401, aman:
// endpoint publik hanya menjawab 404 / 409 / 400, tidak pernah 401.

// -> {
//   business: { name, logo_url, whatsapp, timezone, compro_slug },   // logo_url dan whatsapp bisa null
//   booking: { client_name, status, session_type, package_name, start_at, end_at, location },
//   progress: { done, total, percent, is_completed },
//   steps: [{ name, status: "DONE" | "IN_PROGRESS" | "PENDING", deadline, finish_at }],
//   gallery: { status: "OPEN" | "EXPIRED", quota | null, opens_at, select_until,
//              drive_url | null, drive_folder_id | null,        // null kalau EXPIRED
//              selection: { count, updated_at, items: [{ id, name }] } | null } | null,
// }
// 404 TRACKING_NOT_FOUND: token salah / link dimatikan / akun nonaktif (sengaja dijawab sama).
export async function fetchPublicTracking(token) {
  const res = await api.get(`/public/tracking/${token}`);
  return res.data.data;
}

// Mengganti SELURUH pilihan sebelumnya (bukan menambah): selalu kirim daftar lengkap,
// [] untuk mengosongkan. items: [{ id, name }], maksimal 500. Hanya saat gallery OPEN.
// -> { count, updated_at, items }
export async function saveGallerySelection({ token, items }) {
  const res = await api.put(`/public/tracking/${token}/gallery/selection`, {
    items,
  });
  return res.data.data;
}

// ---- Sisi FOTOGRAFER (cookie): kelola link tracking satu booking ----
// Semua membalas { enabled, token }. token tetap ada walau enabled false (link yang sama
// dipakai lagi kalau dinyalakan), dan null kalau belum pernah dinyalakan.

export async function fetchBookingTracking(bookingId) {
  const res = await api.get(`/bookings/${bookingId}/tracking`);
  return res.data.data;
}

// Butuh trial / PRO aktif. enabled wajib boolean asli. Idempotent: menyalakan yang sudah
// menyala tidak mengganti token.
export async function updateBookingTracking({ bookingId, enabled }) {
  const res = await api.put(`/bookings/${bookingId}/tracking`, { enabled });
  return res.data.data;
}

// Butuh trial / PRO aktif. Token baru, link lama langsung 404. `enabled` tidak berubah.
export async function regenerateBookingTracking({ bookingId }) {
  const res = await api.post(`/bookings/${bookingId}/tracking/regenerate`);
  return res.data.data;
}
