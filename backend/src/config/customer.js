// Batas jumlah klien per user (pengaman penyalahgunaan, bukan batas paket).
export const MAX_CUSTOMERS_PER_USER = 10_000;

// Jumlah booking terbaru yang ikut di detail klien.
export const CUSTOMER_DETAIL_BOOKINGS = 20;

// Batas klien selama TRIAL: opsional. Kalau mau, tambah `customer: 20` di TRIAL_LIMITS (config/plan.js).
// Kalau nggak diisi = tanpa batas (batas booking trial tetap berlaku).
