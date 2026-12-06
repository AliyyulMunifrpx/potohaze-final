import { ResponseError } from "../error/response-error.js"; // sesuaikan; lihat catatan param ke-3 (code)

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Pasang di endpoint publik yang ngirim email / bikin akun.
// Frontend kirim token Turnstile di body: { ..., "captcha_token": "..." }
export async function verifyTurnstile(req, res, next) {
  try {
    if (process.env.NODE_ENV === "test") return next(); // biar Vitest nggak nembak Cloudflare

    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) {
      throw new ResponseError(500, "CAPTCHA_NOT_CONFIGURED");
    }

    const token = req.body?.captcha_token;
    if (!token || typeof token !== "string") {
      throw new ResponseError(400, "CAPTCHA_REQUIRED");
    }

    let result;
    try {
      const response = await fetch(VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, response: token, remoteip: req.ip }),
        signal: AbortSignal.timeout(5000),
      });
      result = await response.json();
    } catch {
      // fail closed: Cloudflare nggak terjangkau -> request ditolak
      throw new ResponseError(503, "CAPTCHA_UNAVAILABLE");
    }

    if (!result.success) {
      throw new ResponseError(400, "CAPTCHA_FAILED");
    }

    // buang field ini supaya nggak ditolak Joi di service (unknown key)
    delete req.body.captcha_token;
    next();
  } catch (e) {
    next(e);
  }
}
