import { prisma } from "../../lib/database.js";
import { ResponseError } from "../../error/response-error.js";
import { isComproLive } from "../../lib/compro-access.js";
import { listPublicPackages } from "../../lib/public-packages.js";
import { resolveAssetUrls } from "../../lib/compro-assets.js";
import { hasProAccess } from "../../lib/pro-access.js";
import { SLUG_RE } from "../../config/compro.js";

// Tanpa login. Hanya mengembalikan versi yang sudah di-publish; semua alasan "nggak tampil"
// (belum publish, akun nonaktif, langganan habis, template PRO milik akun free, slug salah) dijawab sama: 404.
async function getBySlug(rawSlug) {
  const slug = String(rawSlug ?? "")
    .trim()
    .toLowerCase();
  const notFound = () => new ResponseError(404, "COMPANY_PROFILE_NOT_FOUND");
  if (!SLUG_RE.test(slug) || slug.length > 40) throw notFound();

  // slug = slug akun (pengaturan bisnis), dipakai bersama form booking publik
  const p = await prisma.companyProfile.findFirst({
    where: { user: { public_slug: slug } },
    select: {
      user_id: true,
      is_published: true,
      published_at: true,
      published_content: true,
      published_template_key: true,
      template: { select: { key: true, pro_required: true } },
      user: {
        select: {
          public_slug: true,
          is_active: true,
          role: true,
          plan: true,
          trial_ends_at: true,
          pro_ends_at: true,
          booking_form: { select: { is_enabled: true } },
        },
      },
    },
  });

  // semua alasan "nggak tampil" dijawab sama (404): belum publish, akun nonaktif, langganan habis, template PRO terkunci.
  // Template PRO yang tayang tapi pemiliknya bukan trial / PRO: mati; hidup lagi begitu trial / PRO lagi, atau setelah
  // pindah ke template free dan publish ulang.
  if (!p || !(await isComproLive(prisma, p, p.user))) throw notFound();

  // Paket yang boleh dilihat publik (aktif + show_public). Selalu ikut tampil di compro tanpa perlu PRO; FE menyembunyikan
  // bagian paket kalau kosong.
  const packages = await listPublicPackages(prisma, p.user_id);

  return {
    slug: p.user.public_slug,
    template: { key: p.published_template_key },
    published_at: p.published_at,
    content: p.published_content,
    packages,
    // Form booking publik pemilik compro ini. null = tidak ada / nonaktif / akun bukan PRO / belum ada paket publik
    // (aturan yang sama dengan form-nya sendiri). Slug form = slug compro; FE memakainya untuk mengirim form
    // (POST /api/public/booking-forms/:slug/requests).
    booking_form:
      p.user.booking_form?.is_enabled &&
      hasProAccess(p.user) &&
      packages.length > 0
        ? { slug: p.user.public_slug }
        : null,
    assets: await resolveAssetUrls(p.user_id, p.published_content),
  };
}

export default { getBySlug };
