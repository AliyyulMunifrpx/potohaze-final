import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/database.js";
import { userSelect } from "../../lib/sync-user.js";
import { supabase, createAuthClient } from "../../application/supabase.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_AVATAR_BYTES } from "../../config/profile.js";
import { ALLOWED_IMAGE_TYPES, sniffImage } from "../../lib/image-type.js";
import {
  uploadObject,
  removeObject,
  publicUrl,
} from "../../lib/profile-storage.js";
import { requestEmailChange } from "../../lib/supabase-user-api.js";
import { authFlags } from "../../lib/auth-providers.js";
import {
  updateMeValidation,
  changeEmailValidation,
  changePasswordValidation,
} from "../../validation/user/profile-validation.js";

// Cabut session di Supabase; gagal hanya dicatat (pemanggil memutuskan seberapa penting).
async function revoke(accessToken, scope) {
  try {
    const { error } = await supabase.auth.admin.signOut(accessToken, scope);
    if (error) throw error;
    return true;
  } catch (e) {
    console.error("profile: gagal mencabut session", scope, e?.message);
    return false;
  }
}

// User Supabase milik akun ini (identitas login ada di app_metadata).
async function loadAuthUser(user) {
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { supabase_id: true },
  });
  if (!row) throw new ResponseError(401, "UNAUTHORIZED");
  const { data, error } = await supabase.auth.admin.getUserById(
    row.supabase_id,
  );
  if (error || !data?.user) throw new ResponseError(502, "AUTH_PROVIDER_ERROR");
  return data.user;
}

// ---------- nama & zona waktu ----------

// Hasilnya sama bentuknya dengan GET /api/users/me.
async function updateMe(user, params) {
  const req = validate(updateMeValidation, params ?? {});

  return prisma.user.update({
    where: { id: user.id },
    data: req,
    select: userSelect,
  });
}

// ---------- foto profil ----------

// `file` = req.file dari multer (buffer di memori).
// Urutan: upload file baru -> simpan di DB -> hapus file lama (best effort).
// DB gagal -> file baru dihapus lagi, supaya tidak ada file yatim.
async function uploadAvatar(user, file) {
  if (!file) throw new ResponseError(400, "AVATAR_FILE_REQUIRED");
  if (file.size > MAX_AVATAR_BYTES) {
    throw new ResponseError(413, "AVATAR_TOO_LARGE", {
      max_bytes: MAX_AVATAR_BYTES,
    });
  }
  const kind = sniffImage(file.buffer);
  if (!kind)
    throw new ResponseError(400, "AVATAR_INVALID_TYPE", {
      allowed: ALLOWED_IMAGE_TYPES,
    });

  const old = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatar_path: true },
  });

  const path = `avatars/${user.id}/${randomUUID()}.${kind.ext}`;
  await uploadObject(path, file.buffer, kind.type);

  let updated;
  try {
    updated = await prisma.user.update({
      where: { id: user.id },
      data: { avatar_path: path, avatar_url: publicUrl(path) },
      select: { avatar_url: true },
    });
  } catch (e) {
    await removeObject(path).catch(() => {});
    throw e;
  }

  if (old?.avatar_path && old.avatar_path !== path) {
    await removeObject(old.avatar_path).catch(() => {});
  }
  return { avatar_url: updated.avatar_url };
}

// Idempotent: nggak punya foto pun 200.
async function removeAvatar(user) {
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatar_path: true },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { avatar_path: null, avatar_url: null },
  });
  if (row?.avatar_path) await removeObject(row.avatar_path).catch(() => {});

  return { avatar_url: null };
}

// ---------- ganti email ----------

// Supabase (Secure email change = ON) mengirim DUA email: ke email lama dan email baru.
// Email baru baru berlaku setelah KEDUANYA dikonfirmasi (lihat service/auth/email-change-service.js).
// Sampai saat itu email akun tetap yang lama. Tanpa input password: yang membuktikan adalah
// akses ke kedua kotak masuk.
// Akun yang punya identitas Google TIDAK boleh ganti email: email-nya milik akun Google
// (login Google tetap lewat akun Google yang sama, jadi email akun akan berbeda dari Gmail-nya).
async function requestChangeEmail(user, accessToken, params) {
  const req = validate(changeEmailValidation, params ?? {});

  const authUser = await loadAuthUser(user);
  if (!(await authFlags(authUser)).can_change_email)
    throw new ResponseError(400, "EMAIL_MANAGED_BY_GOOGLE");

  if (req.new_email === String(user.email).toLowerCase()) {
    throw new ResponseError(400, "EMAIL_SAME_AS_CURRENT");
  }

  await requestEmailChange(accessToken, req.new_email);
  return { status: "CONFIRMATION_SENT", new_email: req.new_email };
}

// ---------- ganti password ----------

// Alur: akun punya password? -> verifikasi password lama -> ganti -> cabut session LAIN
// (session yang dipakai sekarang tetap hidup). Akun yang cuma login lewat Google nggak punya
// password: ditolak PASSWORD_NOT_SET (mereka bisa memakai "lupa password" kalau mau membuatnya).
async function changePassword(user, accessToken, params) {
  const req = validate(changePasswordValidation, params ?? {});

  const authUser = await loadAuthUser(user);
  if (!(await authFlags(authUser)).can_change_password)
    throw new ResponseError(400, "PASSWORD_NOT_SET");

  if (req.new_password === req.current_password) {
    throw new ResponseError(400, "PASSWORD_SAME_AS_CURRENT");
  }

  // Cek password lama dengan login sungguhan pakai client sekali-pakai (nggak menyentuh cookie user).
  const { data: login, error: loginError } =
    await createAuthClient().auth.signInWithPassword({
      email: authUser.email,
      password: req.current_password,
    });
  if (loginError) {
    if (loginError.status === 429)
      throw new ResponseError(429, "TOO_MANY_ATTEMPTS");
    // 400, bukan 401: FE biasanya menganggap 401 = session habis lalu melempar user ke login.
    if (!loginError.status || loginError.status >= 500) {
      throw new ResponseError(502, "AUTH_PROVIDER_ERROR");
    }
    throw new ResponseError(400, "CURRENT_PASSWORD_INVALID");
  }
  if (login?.session?.access_token)
    await revoke(login.session.access_token, "local"); // session cek tadi

  const { error: updateError } = await supabase.auth.admin.updateUserById(
    authUser.id,
    {
      password: req.new_password,
    },
  );
  if (updateError) {
    if (updateError.code === "weak_password")
      throw new ResponseError(400, "WEAK_PASSWORD");
    if (updateError.code === "same_password")
      throw new ResponseError(400, "PASSWORD_SAME_AS_CURRENT");
    throw new ResponseError(502, "AUTH_PROVIDER_ERROR");
  }

  const revoked = await revoke(accessToken, "others");
  return {
    message: "Password berhasil diubah",
    other_sessions_signed_out: revoked,
  };
}

export default {
  updateMe,
  uploadAvatar,
  removeAvatar,
  requestChangeEmail,
  changePassword,
};
