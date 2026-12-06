export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

const REFRESH_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari, diperpanjang tiap refresh

// Sengaja TANPA `domain`: cookie jadi host-only di domain tempat browser
// menerimanya (domain frontend kalau lewat proxy Next).
function base() {
  return {
    httpOnly: true, // nggak bisa dibaca JavaScript (aman dari XSS curi token)
    secure: process.env.NODE_ENV === "production", // wajib HTTPS di production
    sameSite: "lax", // nggak ikut terkirim di request lintas situs (proteksi CSRF)
    path: "/",
  };
}

export function setAuthCookies(res, session) {
  res.cookie(ACCESS_COOKIE, session.access_token, {
    ...base(),
    maxAge: (session.expires_in ?? 3600) * 1000,
  });
  res.cookie(REFRESH_COOKIE, session.refresh_token, {
    ...base(),
    maxAge: REFRESH_MAX_AGE_MS,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, base());
  res.clearCookie(REFRESH_COOKIE, base());
}
