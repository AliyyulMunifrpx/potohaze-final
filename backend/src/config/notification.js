export { OPEN_STATUSES, RECEIVABLE_STATUSES, DEFAULT_TIMEZONE } from "./dashboard.js";

// Semua tipe notifikasi. `type` disimpan sebagai teks; FE memakainya untuk ikon dan tujuan klik (lihat `data`).
// Menambah tipe baru: tambah di sini, lalu panggil notify() di tempat kejadiannya.
export const NOTIFICATION_TYPES = Object.freeze({
  GALLERY_SELECTED: "GALLERY_SELECTED", // klien menyimpan pilihan foto
  BOOKING_REQUEST: "BOOKING_REQUEST", // klien mengirim permintaan booking lewat form publik
  SUBSCRIPTION_PAID: "SUBSCRIPTION_PAID", // pembayaran langganan berhasil, PRO aktif
  SUBSCRIPTION_PAYMENT_FAILED: "SUBSCRIPTION_PAYMENT_FAILED", // pembayaran gagal / kedaluwarsa
  PLAN_ENDING: "PLAN_ENDING", // trial / PRO hampir habis
  PLAN_EXPIRED: "PLAN_EXPIRED", // trial / PRO sudah habis
  SESSION_REMINDER: "SESSION_REMINDER", // sesi besok / hari ini
  DEADLINE_SOON: "DEADLINE_SOON", // deadline tahap workflow hari ini / besok
  DEADLINE_OVERDUE: "DEADLINE_OVERDUE", // deadline tahap workflow terlewat
  DP_UNPAID: "DP_UNPAID", // DP belum masuk padahal sesi sudah dekat
  PAYMENT_DUE: "PAYMENT_DUE", // sesi sudah lewat tapi belum lunas
});

export const TYPE_VALUES = new Set(Object.values(NOTIFICATION_TYPES));

// ---- baca ----
export const LIST_DEFAULT_LIMIT = 20;
export const LIST_MAX_LIMIT = 50;
export const UNREAD_COUNT_CAP = 99; // lebih dari ini ditampilkan "99+"

// ---- panjang maksimum (teks lebih panjang dipotong, bukan ditolak) ----
export const MAX_TITLE = 150;
export const MAX_BODY = 500;

// ---- retensi: dibersihkan oleh penjadwal ----
export const RETENTION_READ_DAYS = 30; // yang sudah dibaca
export const RETENTION_ANY_DAYS = 90; // semuanya, dibaca atau belum

// ---- penjadwal (notifikasi berbasis waktu) ----
export const JOBS_INTERVAL_MS = 10 * 60 * 1000;
export const JOBS_START_DELAY_MS = 30 * 1000;
export const BATCH_SIZE = 500;

export const SESSION_LOOKAHEAD_HOURS = 49; // cukup untuk "besok" di zona mana pun (hari esok berakhir paling lama +48 jam)
export const DEADLINE_LOOKAHEAD_HOURS = 49;
// Hanya kejadian yang baru lewat yang diberi tahu, supaya data lama nggak membanjiri saat fitur pertama dipasang.
export const DEADLINE_OVERDUE_LOOKBACK_DAYS = 3;
export const PAYMENT_DUE_LOOKBACK_DAYS = 7;
export const DP_REMINDER_DAYS = 3; // DP belum masuk dan sesi dalam N hari ke depan
export const PLAN_ENDING_DAYS = [3, 1]; // pengingat saat sisa <= 3 hari dan <= 1 hari
export const PLAN_EXPIRED_LOOKBACK_DAYS = 3;
