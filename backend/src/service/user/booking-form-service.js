import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { hasProAccess } from "../../lib/pro-access.js";
import { countPublicPackages } from "../../lib/public-packages.js";
import { saveBookingFormValidation } from "../../validation/user/booking-form-validation.js";

const select = { is_enabled: true, intro_text: true, created_at: true, updated_at: true };

const ownSlug = async (userId) =>
  (await prisma.user.findUnique({ where: { id: userId }, select: { public_slug: true } }))?.public_slug ?? null;

// `slug`: alamat publik akun (diatur di pengaturan bisnis), SAMA dengan slug compro. null = belum diisi.
// `locked`: akun bukan trial / PRO aktif, form tidak bisa diaktifkan (dan yang sudah aktif sedang mati).
// `public_package_count`: jumlah paket yang tampil publik (aktif + show_public). Form tanpa paket publik tidak hidup.
// `is_live`: form benar-benar bisa dibuka klien sekarang (aktif, PRO, punya slug, dan minimal satu paket publik).
async function present(form, user, slug) {
  const pro = hasProAccess(user);
  const count = await countPublicPackages(prisma, user.id);
  return { slug, ...form, public_package_count: count, is_live: form.is_enabled && pro && !!slug && count > 0, locked: !pro };
}

async function get(user) {
  const form = await prisma.bookingForm.findUnique({ where: { user_id: user.id }, select });
  return form ? present(form, user, await ownSlug(user.id)) : null;
}

// Buat / ubah pengaturan form (satu per akun). Hasil simpan yang berstatus aktif butuh trial / PRO (403 PRO_REQUIRED);
// menonaktifkan, atau mengubah form yang sedang nonaktif, selalu boleh.
// Menyalakan form (is_enabled: true) juga butuh slug akun (400 PUBLIC_SLUG_REQUIRED) dan minimal satu paket publik
// (400 NO_PUBLIC_PACKAGE); mengedit form yang sudah menyala tidak dicek ulang.
async function save(user, params) {
  const req = validate(saveBookingFormValidation, params);
  const existing = await prisma.bookingForm.findUnique({ where: { user_id: user.id }, select: { id: true, is_enabled: true } });
  const slug = await ownSlug(user.id);

  const enabled = req.is_enabled ?? existing?.is_enabled ?? false;
  if (enabled && !hasProAccess(user)) throw new ResponseError(403, "PRO_REQUIRED");
  if (req.is_enabled === true) {
    if (!slug) throw new ResponseError(400, "PUBLIC_SLUG_REQUIRED");
    if ((await countPublicPackages(prisma, user.id)) === 0) throw new ResponseError(400, "NO_PUBLIC_PACKAGE");
  }

  const data = {};
  if (req.is_enabled !== undefined) data.is_enabled = req.is_enabled;
  if (req.intro_text !== undefined) data.intro_text = req.intro_text || null;

  const form = existing
    ? await prisma.bookingForm.update({ where: { user_id: user.id }, data, select })
    : await prisma.bookingForm.create({ data: { user_id: user.id, ...data }, select });
  return present(form, user, slug);
}

export default { get, save };
