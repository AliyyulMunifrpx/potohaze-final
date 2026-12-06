// Paket langganan. Satu "kasta" PRO, bedanya cuma durasi. Durasi dalam HARI (bukan bulan / tahun), dihitung
// persis: masa baru = waktu lunas + days x 24 jam. Beli jam 01:00 -> habis jam 01:00 (+ days hari).
//
// price = rupiah bulat. Harga dan durasi dipakai dari sini (bukan dari client) dan di-snapshot ke order.
// Menambah / mengubah paket: edit di sini saja. Order lama tetap memakai harga yang tersimpan di order itu.
export const SUBSCRIPTION_PLANS = Object.freeze({
  PRO_30: Object.freeze({
    code: "PRO_30",
    name: "PRO 30 hari",
    days: 30,
    price: 20_000,
  }),
  PRO_365: Object.freeze({
    code: "PRO_365",
    name: "PRO 365 hari",
    days: 365,
    price: 200_000,
  }),
});

export const PLAN_CODES = Object.freeze(Object.keys(SUBSCRIPTION_PLANS));

// Prefix order_id di Midtrans. Notifikasi dengan order_id lain (mis. dari aplikasi lain di akun Midtrans yang
// sama) diabaikan.
export const ORDER_ID_PREFIX = "SUB-";

// Masa halaman Snap. Midtrans defaultnya 24 jam; kita kirim eksplisit supaya sama dengan expires_at di database.
export const SNAP_PAGE_EXPIRY_HOURS = 24;

// Order PENDING yang masih dipakai ulang kalau user menekan "beli" lagi: sisa masa halaman minimal segini.
export const REUSE_MIN_REMAINING_MS = 10 * 60 * 1000;

// Maks order PENDING per user dalam 24 jam terakhir (cegah spam pembuatan transaksi di Midtrans).
export const MAX_PENDING_ORDERS = 10;

// Sinkron otomatis (tanpa menunggu webhook) hanya untuk order PENDING yang dibuat dalam rentang ini,
// dan paling sering sekali per interval ini per order.
export const SYNC_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;
export const SYNC_MIN_INTERVAL_MS = 30 * 1000; // lewat getSubscription / daftar order
export const SYNC_POLL_MIN_INTERVAL_MS = 3 * 1000; // lewat GET /orders/:id (polling frontend)
export const SYNC_MAX_ORDERS = 5;

// Order PENDING tanpa transaksi di Midtrans (404) dianggap EXPIRED setelah halaman Snap-nya habis + jeda ini.
export const EXPIRE_GRACE_MS = 15 * 60 * 1000;

export const ORDER_LIST_LIMIT = 50;
