export { RESERVED_SLUGS, SLUG_RE } from "./compro.js";

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;
export const INTRO_MAX = 500;

// ---- proteksi form publik (tanpa login) ----
export const IP_POST_LIMIT = 5; // permintaan per IP per jendela
export const IP_POST_WINDOW_MS = 60 * 60 * 1000;
export const IP_GET_LIMIT = 120; // pembukaan form per IP per jendela
export const IP_GET_WINDOW_MS = 60 * 1000;
export const PENDING_LIMIT = 100; // antrean menunggu per akun; penuh = 429 FORM_FULL
export const HOURLY_LIMIT = 30; // permintaan masuk per akun per jam, dari semua orang (pengaman bot terdistribusi)
export const PER_WHATSAPP_PENDING_LIMIT = 3; // satu nomor WA maksimal 3 permintaan menunggu per akun
export const MAX_LEAD_DAYS = 730; // tanggal sesi maksimal 2 tahun ke depan

// "Asal klien" cadangan untuk permintaan lama yang belum punya client_source (permintaan baru selalu diisi klien)
export const DEFAULT_CLIENT_SOURCE = "Form booking";

export const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const TURNSTILE_TIMEOUT_MS = 5000;

export const LIST_DEFAULT_LIMIT = 20;
export const LIST_MAX_LIMIT = 50;
export const PENDING_COUNT_CAP = 99;
