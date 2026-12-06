// Booking dengan status ini yang tampil di kolom pipeline (sama dengan "Edit berlangsung" di dashboard):
// sudah pasti jalan (bukan calon klien INQUIRY), belum COMPLETED, dan bukan CANCELLED.
export const PIPELINE_STATUSES = ["PENDING_DP", "CONFIRMED"];

// Status yang otomatis jadi COMPLETED begitu SEMUA tahap workflow booking selesai. INQUIRY dan CANCELLED
// nggak pernah diubah otomatis.
export const AUTO_COMPLETE_FROM = ["PENDING_DP", "CONFIRMED"];

// Salah satu tahap dibuka lagi pada booking COMPLETED -> status kembali ke sini.
export const REOPEN_TO = "CONFIRMED";

// Kolom "Selesai" di pipeline: booking COMPLETED yang tahapnya terakhir selesai dalam N hari terakhir,
// paling baru dulu, maksimal LIMIT kartu. Total semua booking COMPLETED tetap dikirim sebagai `count`.
export const FINISHED_WINDOW_DAYS = 7;
export const FINISHED_LIMIT = 10;
