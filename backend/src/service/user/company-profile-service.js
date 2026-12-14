import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { RESERVED_SLUGS } from "../../config/compro.js";
import { validateContent, collectImageIds } from "../../lib/compro-schema.js";
import { assertAssetsOwned, resolveAssetUrls } from "../../lib/compro-assets.js";
import { isLocked } from "../../lib/pro-access.js";
import { isPublishedTemplateLocked } from "../../lib/compro-access.js";
import {
  createCompanyProfileValidation,
  updateCompanyProfileValidation,
  templateIdValidation,
} from "../../validation/user/company-profile-validation.js";

const templateSelect = { id: true, key: true, name: true, pro_required: true, schema: true, schema_version: true };

const profileSelect = {
  id: true,
  user_id: true,
  slug: true,
  is_published: true,
  published_at: true,
  content: true,
  published_content: true,
  published_template_key: true,
  template: { select: templateSelect },
};

// ---------------------------------------------------------------- helpers

// `locked`  : template compro ini (draft) terkunci untuk akun ini (template PRO, akun bukan trial / PRO aktif).
//             Selama true, compro tidak bisa diedit / dipublish; satu-satunya jalan: PATCH pindah ke template free.
// `is_live` : halaman publik benar-benar tampil sekarang (sudah publish DAN template yang tayang tidak terkunci).
async function present(p, user) {
  const same =
    p.published_content !== null &&
    p.published_template_key === p.template.key &&
    JSON.stringify(p.published_content) === JSON.stringify(p.content);

  return {
    id: p.id,
    slug: p.slug,
    is_published: p.is_published,
    is_live: p.is_published && p.published_content !== null && !(await isPublishedTemplateLocked(prisma, p, user)),
    locked: isLocked(p.template, user),
    published_at: p.published_at,
    has_unpublished_changes: !same,
    template: p.template,
    content: p.content, // draft; foto = id asset
    assets: await resolveAssetUrls(p.user_id, p.content), // { id: url }
  };
}

function assertSlugAllowed(slug) {
  if (RESERVED_SLUGS.has(slug)) throw new ResponseError(400, "SLUG_RESERVED");
}

async function assertSlugFree(slug, exceptId) {
  const taken = await prisma.companyProfile.findUnique({ where: { slug }, select: { id: true } });
  if (taken && taken.id !== exceptId) throw new ResponseError(409, "SLUG_TAKEN");
}

async function findActiveTemplate(id) {
  const tpl = await prisma.comproTemplate.findFirst({
    where: { id, is_active: true },
    select: templateSelect,
  });
  if (!tpl) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");
  return tpl;
}

// Template PRO hanya boleh dipakai akun trial / PRO aktif: dipilih (membuat compro, pindah template), diedit,
// dan dipublish. Akun yang turun ke free: compro bertemplate PRO mati (publik 404, edit / publish ditolak) sampai
// pindah ke template free atau kembali trial / PRO. Dipanggil dengan template HASIL perubahan, jadi PATCH yang
// pindah ke template free lolos, sedangkan PATCH yang tetap di template PRO ditolak.
function assertTemplateAllowed(user, template) {
  if (isLocked(template, user)) throw new ResponseError(403, "PRO_REQUIRED");
}

async function findMine(user) {
  const p = await prisma.companyProfile.findUnique({
    where: { user_id: user.id },
    select: profileSelect,
  });
  if (!p) throw new ResponseError(404, "COMPANY_PROFILE_NOT_FOUND");
  return p;
}

// race condition: dua request bikin slug / profile yang sama bersamaan
function mapUnique(e) {
  if (e?.code !== "P2002") return e;
  const target = [e.meta?.target].flat().join(",");
  return target.includes("slug")
    ? new ResponseError(409, "SLUG_TAKEN")
    : new ResponseError(409, "COMPANY_PROFILE_EXISTS");
}

// ---------------------------------------------------------------- template (pilihan untuk user)

// `locked: true` = template PRO dan akun ini tidak punya trial / PRO aktif (tidak bisa dipilih).
async function listTemplates(user) {
  const rows = await prisma.comproTemplate.findMany({
    where: { is_active: true },
    select: { id: true, key: true, name: true, description: true, preview_url: true, pro_required: true },
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map((t) => ({ ...t, locked: isLocked(t, user) }));
}

async function getTemplate(user, params) {
  const req = validate(templateIdValidation, params);
  const tpl = await findActiveTemplate(req.id);
  return { ...tpl, locked: isLocked(tpl, user) };
}

// ---------------------------------------------------------------- compro

// null kalau user belum bikin compro (bukan error)
async function get(user) {
  const p = await prisma.companyProfile.findUnique({
    where: { user_id: user.id },
    select: profileSelect,
  });
  return p ? present(p, user) : null;
}

async function create(user, params) {
  const req = validate(createCompanyProfileValidation, params);

  assertSlugAllowed(req.slug);
  if (await prisma.companyProfile.findUnique({ where: { user_id: user.id }, select: { id: true } })) {
    throw new ResponseError(409, "COMPANY_PROFILE_EXISTS");
  }
  await assertSlugFree(req.slug);

  const template = await findActiveTemplate(req.template_id);
  assertTemplateAllowed(user, template);
  const content = validateContent(template.schema, req.content, { strict: false });
  await assertAssetsOwned(prisma, user.id, collectImageIds(template.schema, content));

  try {
    const created = await prisma.companyProfile.create({
      data: { user_id: user.id, template_id: template.id, slug: req.slug, content },
      select: profileSelect,
    });
    return present(created, user);
  } catch (e) {
    throw mapUnique(e);
  }
}

async function update(user, params) {
  const req = validate(updateCompanyProfileValidation, params);
  const profile = await findMine(user);

  const data = {};

  if (req.slug !== undefined && req.slug !== profile.slug) {
    assertSlugAllowed(req.slug);
    await assertSlugFree(req.slug, profile.id);
    data.slug = req.slug;
  }

  let template = profile.template;
  if (req.template_id !== undefined && req.template_id !== profile.template.id) {
    template = await findActiveTemplate(req.template_id);
    assertTemplateAllowed(user, template);
    data.template_id = template.id;
  }
  // template hasil PATCH ini harus boleh dipakai akun ini (compro bertemplate PRO milik akun free: hanya pindah ke free yang lolos)
  assertTemplateAllowed(user, template);

  if (req.content !== undefined) {
    data.content = validateContent(template.schema, req.content, { strict: false });
    await assertAssetsOwned(prisma, user.id, collectImageIds(template.schema, data.content));
  }

  try {
    const updated = await prisma.companyProfile.update({
      where: { id: profile.id },
      data,
      select: profileSelect,
    });
    return present(updated, user);
  } catch (e) {
    throw mapUnique(e);
  }
}

// Draft (content) disalin ke published_content; yang tayang tetap versi ini sampai publish lagi.
async function publish(user) {
  const profile = await findMine(user);
  assertTemplateAllowed(user, profile.template);
  const { schema } = profile.template;

  const content = validateContent(schema, profile.content, { strict: true, stripUnknown: true });
  await assertAssetsOwned(prisma, user.id, collectImageIds(schema, content));

  const updated = await prisma.companyProfile.update({
    where: { id: profile.id },
    data: {
      is_published: true,
      published_at: new Date(),
      published_content: content,
      published_template_key: profile.template.key,
      content, // draft ikut dinormalisasi (default / trim)
    },
    select: profileSelect,
  });
  return present(updated, user);
}

async function unpublish(user) {
  const profile = await findMine(user);
  const updated = await prisma.companyProfile.update({
    where: { id: profile.id },
    data: { is_published: false },
    select: profileSelect,
  });
  return present(updated, user);
}

// Menghapus compro (draft + yang tayang). Foto di galeri tetap ada.
async function remove(user) {
  const profile = await findMine(user);
  await prisma.companyProfile.delete({ where: { id: profile.id } });
}

export default {
  listTemplates,
  getTemplate,
  get,
  create,
  update,
  publish,
  unpublish,
  remove,
};
