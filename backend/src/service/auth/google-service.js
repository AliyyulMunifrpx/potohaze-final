import { prisma } from "../../lib/database.js";
import { syncUser } from "../../lib/sync-user.js";
import { supabase, createAuthClient } from "../../application/supabase.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { googleLoginValidation } from "../../validation/auth/google-validation.js";

function toSession(session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
    token_type: session.token_type,
  };
}

// Session yang sudah terlanjur dibuat Supabase dicabut kalau akun ditolak.
// scope "local": hanya session ini, bukan semua perangkat milik user tersebut.
async function revoke(accessToken) {
  try {
    await supabase.auth.admin.signOut(accessToken, "local");
  } catch {
    // best effort; cookie nggak pernah dikirim ke client, jadi session ini tetap nggak terpakai
  }
}

// Login / daftar lewat Google. Akun baru otomatis dibuat di Supabase oleh signInWithIdToken,
// row di Postgres dibuat oleh syncUser (role selalu USER, plan NONE), sama seperti daftar email.
// Akun Google dengan email yang sama dengan akun email/password digabung oleh Supabase
// (satu supabase_id, satu row).
async function login(params) {
  if (!params?.nonce) throw new ResponseError(400, "GOOGLE_NONCE_MISSING");
  const req = validate(googleLoginValidation, params);

  const { data, error } = await createAuthClient().auth.signInWithIdToken({
    provider: "google",
    token: req.credential,
    nonce: req.nonce, // nonce MENTAH; Supabase yang menghash dan membandingkan
  });
  if (error || !data?.session || !data?.user) {
    // token salah / kedaluwarsa / nonce nggak cocok / client ID belum didaftarkan: jawaban sama
    throw error?.status >= 500
      ? new ResponseError(502, "AUTH_PROVIDER_ERROR")
      : new ResponseError(401, "GOOGLE_LOGIN_FAILED");
  }

  const accessToken = data.session.access_token;
  const reject = async (status, code) => {
    await revoke(accessToken);
    throw new ResponseError(status, code);
  };

  if (!data.user.email_confirmed_at) await reject(403, "EMAIL_NOT_VERIFIED");

  const user = await syncUser(data.user);
  if (user.role === "SUPER_ADMIN")
    await reject(403, "GOOGLE_LOGIN_NOT_ALLOWED");
  if (!user.is_active) await reject(403, "ACCOUNT_DISABLED");

  await prisma.user.update({
    where: { id: user.id },
    data: { last_login_at: new Date() },
  });

  return { user, session: toSession(data.session) };
}

export default { login };
