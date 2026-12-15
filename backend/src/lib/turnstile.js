import { ResponseError } from "../error/response-error.js";
import { TURNSTILE_VERIFY_URL, TURNSTILE_TIMEOUT_MS } from "../config/booking-form.js";

// Verifikasi token Cloudflare Turnstile (siteverify). Token sekali pakai; FE harus me-reset widget setelah error apa pun.
//
//   env TURNSTILE_SECRET_KEY = secret key widget
//
// Aman secara bawaan: di production TANPA secret key semua permintaan ditolak (503 CAPTCHA_NOT_CONFIGURED).
// Di luar production tanpa secret key, pengecekan dilewati supaya bisa dikembangkan tanpa widget.
// Gagal menghubungi Cloudflare = ditolak (503 CAPTCHA_UNAVAILABLE), bukan diloloskan.
export async function verifyTurnstile(token, ip, { fetchImpl = globalThis.fetch, timeoutMs = TURNSTILE_TIMEOUT_MS } = {}) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") throw new ResponseError(503, "CAPTCHA_NOT_CONFIGURED");
    return true;
  }

  const form = new URLSearchParams({ secret, response: String(token ?? "") });
  if (ip) form.set("remoteip", String(ip));

  let data;
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch {
    throw new ResponseError(503, "CAPTCHA_UNAVAILABLE");
  }

  if (data?.success === true) return true;

  const codes = Array.isArray(data?.["error-codes"]) ? data["error-codes"] : [];
  // masalah di sisi Cloudflare / konfigurasi kita, bukan salah pengunjung
  if (codes.includes("internal-error")) throw new ResponseError(503, "CAPTCHA_UNAVAILABLE");
  if (codes.includes("invalid-input-secret") || codes.includes("missing-input-secret")) {
    console.error("[turnstile] secret key ditolak Cloudflare:", codes);
    throw new ResponseError(503, "CAPTCHA_NOT_CONFIGURED");
  }
  throw new ResponseError(400, "CAPTCHA_FAILED", { codes });
}
