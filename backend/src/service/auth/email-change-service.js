import { prisma } from "../../lib/database.js";
import { supabase, createAuthClient } from "../../application/supabase.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { confirmEmailChangeValidation } from "../../validation/auth/email-change-validation.js";

// Dipanggil halaman konfirmasi di FE (publik, tanpa cookie) setelah user menekan tombol
// di halaman yang dibuka dari link email. Link dikirim Supabase ke DUA alamat (lama dan baru),
// tiap link punya token_hash sendiri, keduanya diverifikasi dengan type "email_change":
//   - link pertama  -> belum ada session -> WAITING_OTHER_EMAIL
//   - link kedua    -> session keluar    -> email resmi berubah -> EMAIL_CHANGED
// Urutan klik bebas. Session hasil verifikasi langsung dicabut (nggak ada auto-login).
async function confirm(params) {
  const req = validate(confirmEmailChangeValidation, params ?? {});

  const { data, error } = await createAuthClient().auth.verifyOtp({
    token_hash: req.token_hash,
    type: "email_change",
  });
  if (error) {
    // kedaluwarsa / sudah dipakai / salah: jawabannya sama
    throw !error.status || error.status >= 500
      ? new ResponseError(502, "AUTH_PROVIDER_ERROR")
      : new ResponseError(400, "EMAIL_CHANGE_LINK_INVALID");
  }
  if (!data?.user) throw new ResponseError(400, "EMAIL_CHANGE_LINK_INVALID");

  if (!data.session) return { status: "WAITING_OTHER_EMAIL" };

  try {
    await supabase.auth.admin.signOut(data.session.access_token, "local");
  } catch {
    // best effort; session ini nggak pernah dikirim ke client
  }

  // Email di Postgres sebenarnya ikut sendiri lewat syncUser di request berikutnya;
  // ini hanya supaya langsung konsisten. Gagal di sini tidak boleh membatalkan hasilnya.
  const email = String(data.user.email).toLowerCase();
  try {
    await prisma.user.updateMany({ where: { supabase_id: data.user.id }, data: { email } });
  } catch (e) {
    console.error("email-change: gagal menyamakan email di Postgres", e?.message);
  }

  return { status: "EMAIL_CHANGED", email };
}

export default { confirm };
