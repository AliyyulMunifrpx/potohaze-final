import { localDate, localMidnight, shiftLocalDate } from "./zoned-time.js";

// Batas akhir memilih = akhir hari (23:59:59.999) pada tanggal "hari kirim + durasi", zona waktu fotografer.
// Contoh: dikirim 1 Des jam 10.00 WIB, durasi 7 hari -> sampai 8 Des 23:59:59 WIB.
export function computeSelectUntil(opensAt, durationDays, tz) {
  const lastDay = shiftLocalDate(localDate(opensAt, tz), durationDays);
  const nextMidnight = localMidnight(shiftLocalDate(lastDay, 1), tz);
  return new Date(nextMidnight.getTime() - 1);
}

// "DRAFT" | "OPEN" | "EXPIRED"
export function galleryState(g, now = new Date()) {
  if (!g.opens_at || !g.select_until) return "DRAFT";
  return now.getTime() <= g.select_until.getTime() ? "OPEN" : "EXPIRED";
}

// Pilihan klien: [{ id, name }] + kapan terakhir disimpan. null = belum pernah memilih.
export function toSelection(g) {
  if (!g.selected_at) return null;
  const items = Array.isArray(g.selected_items) ? g.selected_items : [];
  return { count: items.length, updated_at: g.selected_at, items };
}

// Bentuk untuk klien (halaman tracking publik). null = klien nggak melihat apa-apa.
// Link Drive dan id folder hanya ikut selama OPEN; setelah batas waktu lewat, hilang dari response.
export function toPublicGallery(g, { cancelled = false, now = new Date() } = {}) {
  if (!g || cancelled) return null;
  const status = galleryState(g, now);
  if (status === "DRAFT") return null;
  const open = status === "OPEN";
  return {
    status,
    quota: g.quota,
    opens_at: g.opens_at,
    select_until: g.select_until,
    drive_url: open ? g.drive_url : null,
    drive_folder_id: open ? (g.drive_folder_id ?? null) : null,
    selection: toSelection(g),
  };
}
