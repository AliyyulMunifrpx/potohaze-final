// Batas rentang laporan (hari kalender, tanggal awal dan akhir sama-sama dihitung).
export const REPORT_MAX_DAYS = 366;

// Rentang <= ini: grafik tren per HARI. Lebih panjang: per BULAN kalender.
export const REPORT_DAILY_MAX_DAYS = 31;

// Jumlah baris per rincian (paket, jenis sesi, asal klien, klien teratas, biaya tambahan, modal).
// Sisanya digabung jadi satu baris `others`, jadi jumlah rincian selalu sama dengan totalnya.
export const REPORT_TOP_N = 10;

// Booking masuk "penjualan" suatu periode berdasarkan kolom ini: "start_at" (jadwal sesi) atau "created_at"
// (kapan booking dibuat). Dipilih jadwal sesi karena modal (bensin, tiket, dst) terjadi saat sesi.
// Catatan: kartu "booking bulan ini" di dashboard memakai created_at (config/dashboard.js).
export const REPORT_SALES_BY = "start_at";

// Status booking yang dihitung sebagai penjualan: booking yang sudah pasti (INQUIRY belum, CANCELLED tidak).
// Sama dengan piutang di dashboard.
export { RECEIVABLE_STATUSES as SALES_STATUSES } from "./dashboard.js";
