import { prisma } from "../../lib/database.js";
import { syncUser } from "../../lib/sync-user.js";
import { supabase, createAuthClient } from "../../application/supabase.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js"; // sesuaikan kalau error class lu beda
import {
  registerValidation,
  loginValidation,
  refreshValidation,
  resendVerificationValidation,
  resetPasswordValidation,
  forgotPasswordValidation,
} from "../../validation/auth/auth-validation.js";
import { isGoogleOnlyEmail } from "../../lib/auth-providers.js";
function toSession(session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
    token_type: session.token_type,
  };
}

// Register CUMA bikin akun di Supabase (+ kirim email verifikasi).
// Row di Postgres baru dibuat saat login pertama setelah email terverifikasi
// (lihat syncUser), jadi nggak ada akun setengah jadi / yatim di Postgres.
async function register(params) {
  const req = validate(registerValidation, params);
  if (await isGoogleOnlyEmail(req.email))
    throw new ResponseError(409, "EMAIL_USES_GOOGLE");
  const { data, error } = await createAuthClient().auth.signUp({
    email: req.email,
    password: req.password,
    options: {
      emailRedirectTo: `${process.env.FRONTEND_URL}/auth/verify`,
      data: { name: req.name, business_name: req.business_name || null },
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      throw new ResponseError(409, "EMAIL_ALREADY_EXIST");
    }
    throw new ResponseError(400, error.message);
  }

  // Supabase nggak error kalau EMAIL_ALREADY_EXIST & terverifikasi,
  // tapi balikin user dengan identities kosong.
  if (data.user && data.user.identities?.length === 0) {
    throw new ResponseError(409, "EMAIL_ALREADY_EXIST");
  }

  return {
    email: req.email,
    message: "Registrasi berhasil, cek email untuk verifikasi",
  };
}

async function resendVerification(params) {
  const req = validate(resendVerificationValidation, params);

  const { error } = await createAuthClient().auth.resend({
    type: "signup",
    email: req.email,
    options: {
      emailRedirectTo: `${process.env.FRONTEND_URL}/auth/verify`,
      // captchaToken: req.captcha_token, // lihat poin 1 di bawah
    },
  });

  if (error) {
    console.error("[resendVerification]", {
      status: error.status,
      code: error.code,
      message: error.message,
    });
    if (error.status !== 400 && error.status !== 422) {
      throw new ResponseError(error.status || 400, error.message);
    }
  }
  // respons selalu sama biar orang nggak bisa cek email mana yang terdaftar
  return { message: "Jika email terdaftar, link verifikasi sudah dikirim" };
}

async function login(params) {
  const req = validate(loginValidation, params);

  const { data, error } = await createAuthClient().auth.signInWithPassword({
    email: req.email,
    password: req.password,
  });
  if (error) {
    if (error.code === "email_not_confirmed") {
      throw new ResponseError(403, "EMAIL_NOT_CONFIRMED");
    }
    if (
      error.status === 400 &&
      (await isGoogleOnlyEmail(req.email).catch(() => false))
    ) {
      throw new ResponseError(400, "EMAIL_USES_GOOGLE");
    }
    throw new ResponseError(401, "INCORRECT_EMAIL_OR_PASSWORD");
  }

  const user = await syncUser(data.user);
  if (!user.is_active) throw new ResponseError(403, "ACCOUNT_DEACTIVATED");

  await prisma.user.update({
    where: { id: user.id },
    data: { last_login_at: new Date() },
  });

  return { user, session: toSession(data.session) };
}

async function refresh(params) {
  const req = validate(refreshValidation, params);

  const { data, error } = await createAuthClient().auth.refreshSession({
    refresh_token: req.refresh_token,
  });
  if (error || !data.session) {
    throw new ResponseError(401, "Refresh token tidak valid");
  }

  const user = await syncUser(data.user);
  if (!user.is_active) throw new ResponseError(403, "Akun dinonaktifkan");

  return { session: toSession(data.session) };
}

async function logout(accessToken) {
  const { error } = await supabase.auth.admin.signOut(accessToken);
  if (error) throw new ResponseError(400, error.message);
}

async function revoke(accessToken, scope) {
  try {
    await supabase.auth.admin.signOut(accessToken, scope);
    return true;
  } catch (e) {
    console.error("password reset: gagal mencabut session", e?.message);
    return false;
  }
}

// Kirim email reset. Jawaban SELALU sama (ada / nggak ada akunnya, kena rate limit Supabase atau
// nggak), supaya orang nggak bisa memakai endpoint ini untuk mengecek email mana yang terdaftar.
// Cuma gangguan di sisi Supabase (5xx / jaringan) yang dilaporkan, karena nggak bergantung pada email.
async function forgot(params) {
  const req = validate(forgotPasswordValidation, params);

  const { error } = await createAuthClient().auth.resetPasswordForEmail(
    req.email,
    {
      redirectTo:
        `${process.env.PASSWORD_RESET_REDIRECT_URL}/auth/reset-password` ||
        undefined,
    },
  );
  if (error && (!error.status || error.status >= 500)) {
    throw new ResponseError(502, "AUTH_PROVIDER_ERROR");
  }

  return { message: "Jika email terdaftar, link reset password sudah dikirim" };
}

// Ganti password pakai token_hash dari link email. Dikerjakan di backend:
//  1. verifyOtp(recovery): token sekali pakai, hasilnya session sementara (nggak pernah dikirim ke client)
//  2. password diganti lewat admin API
//  3. SEMUA session akun itu dicabut (perangkat lain / penyerang yang sudah masuk ikut keluar)
// Nggak ada auto-login: user masuk lagi dengan password barunya.
async function reset(params) {
  const req = validate(resetPasswordValidation, params);

  const { data, error } = await createAuthClient().auth.verifyOtp({
    token_hash: req.token_hash,
    type: "recovery",
  });
  if (error || !data?.session || !data?.user) {
    throw error?.status >= 500
      ? new ResponseError(502, "AUTH_PROVIDER_ERROR")
      : new ResponseError(400, "RESET_LINK_INVALID");
  }

  const accessToken = data.session.access_token;

  const { error: updateError } = await supabase.auth.admin.updateUserById(
    data.user.id,
    {
      password: req.password,
    },
  );
  if (updateError) {
    await revoke(accessToken, "local"); // session sementara jangan dibiarkan hidup
    throw updateError.code === "weak_password"
      ? new ResponseError(400, "WEAK_PASSWORD")
      : new ResponseError(502, "AUTH_PROVIDER_ERROR");
  }

  // Password sudah berubah; gagal mencabut session lama tidak boleh membuat user mengulang
  // (tokennya sudah terpakai), jadi hanya dicatat.
  await revoke(accessToken, "global");

  return {
    message: "Password berhasil diubah, silakan masuk dengan password baru",
  };
}
export default {
  register,
  reset,
  forgot,
  resendVerification,
  login,
  refresh,
  logout,
};
