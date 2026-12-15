import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Sisi FOTOGRAFER (cookie). Gallery gratis: tidak butuh trial / PRO aktif.
//
// -> {
//   id, drive_url, drive_folder_id, quota | null, duration_days,
//   status: "DRAFT" | "OPEN" | "EXPIRED",
//   opens_at | null, select_until | null,     // UTC, null selama DRAFT
//   selection: { count, updated_at, items: [{ id, name }] } | null,   // null = klien belum pernah menyimpan
// }

// Belum ada gallery -> null (BUKAN 404)
export async function fetchGallery(bookingId) {
  const res = await api.get(`/bookings/${bookingId}/gallery`);
  return res.data.data;
}

// payload: { drive_url, quota?, duration_days? }. Folder dicek publik hanya kalau
// link / folder-nya berubah. Ganti ke folder lain mengosongkan pilihan klien.
export async function saveGallery({ bookingId, payload }) {
  const res = await api.put(`/bookings/${bookingId}/gallery`, payload);
  return res.data.data;
}

// "Kirim ke klien": buka gallery dan mulai hitungan durasi dari sekarang. Body kosong.
// Dipanggil lagi = hitung ulang dari sekarang.
export async function sendGallery({ bookingId }) {
  const res = await api.post(`/bookings/${bookingId}/gallery/send`);
  return res.data.data;
}

// Hapus gallery beserta pilihan klien. Respons: { data: "OK" }
export async function deleteGallery({ bookingId }) {
  const res = await api.delete(`/bookings/${bookingId}/gallery`);
  return res.data;
}
