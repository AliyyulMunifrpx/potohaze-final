import { isLocked } from "./pro-access.js";

// Compro yang TAYANG memakai template `published_template_key` (yang dipakai saat publish), bisa berbeda dari
// template draft (`profile.template`) kalau user sudah ganti template tapi belum publish ulang. Yang menentukan
// halaman publik hidup atau mati adalah template yang tayang.
//
//   profile: { published_template_key, template: { key, pro_required } }
//   owner:   pemilik compro (butuh role, plan, trial_ends_at, pro_ends_at)
//
// true = template yang tayang `pro_required` dan pemiliknya tidak punya trial / PRO aktif. Dihitung tiap dibaca
// (tanpa cron), jadi mati tepat saat masa habis dan hidup lagi otomatis begitu user trial / PRO lagi.
export async function isPublishedTemplateLocked(db, profile, owner) {
  const key = profile.published_template_key;
  if (!key) return false;

  const tpl =
    profile.template?.key === key
      ? profile.template
      : await db.comproTemplate.findUnique({ where: { key }, select: { pro_required: true } });

  // template yang tayang sudah tidak ada: tidak ada yang bisa dikunci
  return tpl ? isLocked(tpl, owner) : false;
}
