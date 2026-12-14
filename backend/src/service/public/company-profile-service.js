import { prisma } from "../../lib/database.js";
import { ResponseError } from "../../error/response-error.js";
import { getAccess } from "../../lib/plan-access.js";
import { isPublishedTemplateLocked } from "../../lib/compro-access.js";
import { resolveAssetUrls } from "../../lib/compro-assets.js";
import { PUBLIC_PROFILE_REQUIRES_ACTIVE_PLAN, SLUG_RE } from "../../config/compro.js";

// Tanpa login. Hanya mengembalikan versi yang sudah di-publish; semua alasan "nggak tampil"
// (belum publish, akun nonaktif, langganan habis, template PRO milik akun free, slug salah) dijawab sama: 404.
async function getBySlug(rawSlug) {
  const slug = String(rawSlug ?? "").trim().toLowerCase();
  const notFound = () => new ResponseError(404, "COMPANY_PROFILE_NOT_FOUND");
  if (!SLUG_RE.test(slug) || slug.length > 40) throw notFound();

  const p = await prisma.companyProfile.findUnique({
    where: { slug },
    select: {
      user_id: true,
      slug: true,
      is_published: true,
      published_at: true,
      published_content: true,
      published_template_key: true,
      template: { select: { key: true, pro_required: true } },
      user: {
        select: { is_active: true, role: true, plan: true, trial_ends_at: true, pro_ends_at: true },
      },
    },
  });

  if (!p || !p.is_published || !p.published_content || !p.user.is_active) throw notFound();

  if (PUBLIC_PROFILE_REQUIRES_ACTIVE_PLAN) {
    const { status } = getAccess(p.user);
    if (status !== "TRIAL" && status !== "ACTIVE") throw notFound();
  }

  // Template PRO yang tayang tapi pemiliknya sudah bukan trial / PRO: halaman mati (404 seragam). Hidup lagi sendiri
  // begitu pemiliknya trial / PRO lagi, atau setelah pindah ke template free dan publish ulang.
  if (await isPublishedTemplateLocked(prisma, p, p.user)) throw notFound();

  return {
    slug: p.slug,
    template: { key: p.published_template_key },
    published_at: p.published_at,
    content: p.published_content,
    assets: await resolveAssetUrls(p.user_id, p.published_content),
  };
}

export default { getBySlug };
