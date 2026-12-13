// Berapa bulan kalender (termasuk bulan ini) di grafik bulanan.
export const MONTHS = 6;

// "Akan berakhir": trial / PRO aktif yang habis dalam N hari ke depan.
export const EXPIRING_DAYS = 7;
export const EXPIRING_LIMIT = 5;

// Berapa baris untuk daftar "pendaftar terbaru" dan "pembayaran terbaru".
export const RECENT_LIMIT = 5;

// "Pengguna aktif" = membuat minimal 1 booking dalam N hari terakhir.
export const ACTIVE_WINDOW_DAYS = 30;

// Order PENDING yang dihitung "menunggu bayar": dibuat dalam N jam terakhir (= umur halaman Snap).
// Yang lebih lama praktis ditinggalkan dan akan jadi EXPIRED saat disinkronkan.
export const PENDING_WINDOW_HOURS = 24;
