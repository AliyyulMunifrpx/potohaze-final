import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { describeLayout } from "../../lib/collage-schema.js";
import { loadAssetUrls, withAssetUrls } from "../../lib/collage-assets.js";
import { isLocked } from "../../lib/pro-access.js";
import { MAX_TEMPLATES_PER_LIST } from "../../config/collage.js";
import { collageTemplateIdValidation } from "../../validation/admin/collage-template-validation.js";

const select = {
  id: true,
  key: true,
  name: true,
  description: true,
  preview_url: true,
  pro_required: true,
  fields: true,
  layout: true,
};

// `locked: true` = template PRO dan akun ini tidak punya trial / PRO aktif.
// Template terkunci tetap dikirim lengkap (layout ikut) supaya preview dengan foto user tetap bisa dirender.
// Elemen image membawa `url` publik gambarnya (dimuat FE dengan crossOrigin="anonymous").
const present = (t, user, urls) => ({ ...t, layout: withAssetUrls(t.layout, urls), ...describeLayout(t.layout), locked: isLocked(t, user) });

async function list(user) {
  const rows = await prisma.collageTemplate.findMany({
    where: { is_active: true },
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    take: MAX_TEMPLATES_PER_LIST,
  });
  const urls = await loadAssetUrls(prisma, rows.map((r) => r.layout));
  return rows.map((t) => present(t, user, urls));
}

async function getById(user, params) {
  const req = validate(collageTemplateIdValidation, params);
  const row = await prisma.collageTemplate.findFirst({ where: { id: req.id, is_active: true }, select });
  if (!row) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  return present(row, user, await loadAssetUrls(prisma, [row.layout]));
}

export default { list, getById };
