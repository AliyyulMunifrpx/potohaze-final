import { ResponseError } from "../error/response-error.js";

// Minta Supabase mengirim email konfirmasi ganti email, atas nama user yang sedang login.
// Dipanggil lewat REST GoTrue (PUT /auth/v1/user) memakai access token user, bukan lewat SDK:
// SDK butuh session lengkap (termasuk refresh token) dan bisa memutar refresh token user.
//
// Env (sesuaikan kalau di src/application/supabase.js kamu namanya beda):
//   SUPABASE_URL, SUPABASE_ANON_KEY
//   EMAIL_CHANGE_REDIRECT_URL (opsional; harus ada di daftar Redirect URLs Supabase)
const TIMEOUT_MS = 8000;

export async function requestEmailChange(accessToken, newEmail) {
  const base = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!base || !anonKey) throw new ResponseError(500, "SUPABASE_ENV_MISSING");

  const url = new URL("/auth/v1/user", base);
  if (process.env.EMAIL_CHANGE_REDIRECT_URL) {
    url.searchParams.set("redirect_to", process.env.EMAIL_CHANGE_REDIRECT_URL);
  }

  let res;
  try {
    res = await fetch(url, {
      method: "PUT",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: newEmail }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ResponseError(502, "AUTH_PROVIDER_ERROR"); // timeout / jaringan
  }
  if (res.ok) return;

  const body = await res.json().catch(() => null);
  const code = typeof body?.error_code === "string" ? body.error_code : body?.code;

  if (code === "email_exists") throw new ResponseError(409, "EMAIL_ALREADY_REGISTERED");
  if (res.status === 429 || String(code).includes("rate_limit")) {
    throw new ResponseError(429, "EMAIL_RATE_LIMITED");
  }
  if (code === "email_address_invalid" || code === "validation_failed") {
    throw new ResponseError(400, "EMAIL_INVALID");
  }
  if (res.status === 401 || code === "bad_jwt" || code === "session_not_found") {
    throw new ResponseError(401, "SESSION_EXPIRED");
  }

  console.error("[email-change] supabase", res.status, code ?? "", body?.msg ?? body?.message ?? "");
  throw new ResponseError(502, "AUTH_PROVIDER_ERROR");
}
