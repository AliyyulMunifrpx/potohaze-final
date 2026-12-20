import { prisma } from "./database.js";
import { supabase } from "../application/supabase.js";

// Aturan akun berdasarkan IDENTITAS yang dimiliki akun di Supabase (bukan label "akun Google"):
//
//   identitas              login password   ganti password   ganti email
//   email saja                  ya               ya              ya
//   Google saja                 tidak            tidak           tidak
//   keduanya (digabung)         ya               ya              tidak (email-nya terikat akun Google)
//
// Supabase menggabungkan akun email/password dan Google yang emailnya sama secara otomatis, jadi
// akun "keduanya" memang bisa ada. Akun Google-only yang membuat password lewat "Lupa password" juga jadi
// "keduanya", TAPI identitasnya tidak tercatat di providers: makanya has_password dibaca dari auth.users.

// Daftar identitas dari user Supabase (app_metadata.providers; akun lama bisa hanya punya `provider`).
export function providersOf(authUser) {
  const meta = authUser?.app_metadata ?? {};
  const list = Array.isArray(meta.providers)
    ? meta.providers
    : meta.provider
      ? [meta.provider]
      : [];
  return list.filter((p) => typeof p === "string");
}

// Apakah akun ini punya password? JANGAN ditebak dari `providers`: Supabase tidak menambah identitas
// "email" ke app_metadata.providers waktu akun Google membuat password (lupa password / updateUser),
// padahal login email + password sudah bisa. Sumber kebenarannya: kolom encrypted_password di auth.users
// (akun Google-only: kosong; begitu password dibuat: terisi). API admin Supabase tidak membuka kolom ini,
// jadi dibaca lewat Postgres yang sama dengan yang dipakai Prisma.
// Akun yang providers-nya sudah memuat "email" nggak perlu query. Error query dilempar ke pemanggil.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function hasPassword(authUser) {
  if (providersOf(authUser).includes("email")) return true;
  const id = authUser?.id;
  if (typeof id !== "string" || !UUID.test(id)) return false;
  const rows =
    await prisma.$queryRaw`SELECT (encrypted_password IS NOT NULL AND encrypted_password <> '') AS has_password FROM auth.users WHERE id = ${id}::uuid`;
  return rows?.[0]?.has_password === true;
}

// Dikirim ke FE lewat GET /me supaya tombol bisa di-disable dan diberi info.
export async function authFlags(authUser) {
  const has_password = await hasPassword(authUser);
  const has_google = providersOf(authUser).includes("google");
  return {
    has_password,
    has_google,
    can_change_password: has_password,
    can_change_email: !has_google,
  };
}

// Apakah email ini milik akun yang HANYA punya identitas Google (tidak bisa daftar / login dengan password)?
// Dicari lewat Postgres (email ikut Supabase tiap login), lalu identitasnya dibaca dari Supabase.
// false kalau tidak ketemu. Pemanggil di jalur login menelan error-nya (lihat auth-service), jangan sampai
// pemeriksaan tambahan ini membuat login gagal dengan error 500.
export async function isGoogleOnlyEmail(email) {
  const normalized = String(email ?? "")
    .trim()
    .toLowerCase();
  if (!normalized) return false;

  const row = await prisma.user.findFirst({
    where: { email: normalized },
    select: { supabase_id: true },
  });
  if (!row) return false;

  const { data, error } = await supabase.auth.admin.getUserById(
    row.supabase_id,
  );
  if (error || !data?.user) throw new Error("auth lookup gagal");
  const flags = await authFlags(data.user);
  return flags.has_google && !flags.has_password;
}
