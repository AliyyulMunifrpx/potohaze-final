// Zona waktu bawaan kalau frontend tidak mengirim ?tz=
export const DEFAULT_TIMEZONE = "Asia/Jakarta";

// Status booking yang dianggap "masih berjalan" untuk sesi, tugas, dan follow up
// (sama dengan kalender: semua kecuali CANCELLED; COMPLETED dianggap sudah beres).
export const OPEN_STATUSES = ["INQUIRY", "PENDING_DP", "CONFIRMED"];

// "Edit berlangsung" hanya dihitung untuk booking yang sudah pasti jalan (bukan calon klien).
export const WORK_STATUSES = ["PENDING_DP", "CONFIRMED"];

// Piutang / belum lunas: booking yang sudah pasti (INQUIRY belum dianggap utang), termasuk yang sudah COMPLETED.
export const RECEIVABLE_STATUSES = ["PENDING_DP", "CONFIRMED", "COMPLETED"];

export const SESSIONS_WINDOW_DAYS = 7; // "sesi 7 hari ke depan": dari sekarang sampai 7x24 jam lagi
export const FOLLOW_UP_DAYS = [1, 3, 7]; // H-1, H-3, H-7 sebelum sesi
// Tugas pemotretan hari ini hanya untuk booking dengan status ini (bukan INQUIRY / PENDING_DP).
export const TASK_SESSION_STATUS = "CONFIRMED";
export const TASKS_LIMIT = 3;
export const UNPAID_CLIENTS_LIMIT = 5;

// "Booking bulan ini" dihitung berdasarkan kapan booking DIBUAT ("created_at")
// atau kapan sesinya ("start_at"). Ganti di sini kalau maksudnya yang satunya.
export const BOOKINGS_MONTH_BY = "created_at";
