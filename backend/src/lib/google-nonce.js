import crypto from "node:crypto";

// Nonce = pengaman supaya ID token Google yang dicuri nggak bisa dipakai ulang di browser lain.
//  - backend membuat nonce mentah (raw), menyimpannya di cookie httpOnly 5 menit
//  - frontend memberikan versi hash (SHA-256 hex) ke Google
//  - saat login, nonce mentah dari cookie dikirim ke Supabase, yang membandingkan hash-nya
//    dengan nonce di dalam ID token. Nonce di cookie, bukan di JS, jadi token curian nggak berguna.
export const NONCE_COOKIE = "google_nonce";
const NONCE_MAX_AGE_MS = 5 * 60 * 1000;

function base() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

export function createNonce() {
  const raw = crypto.randomBytes(32).toString("hex"); // 64 karakter hex
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hashed };
}

export function setNonceCookie(res, raw) {
  res.cookie(NONCE_COOKIE, raw, { ...base(), maxAge: NONCE_MAX_AGE_MS });
}

// Sekali pakai: dihapus di setiap percobaan login, berhasil maupun gagal.
export function clearNonceCookie(res) {
  res.clearCookie(NONCE_COOKIE, base());
}
