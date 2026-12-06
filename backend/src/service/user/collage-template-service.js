import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { describeLayout } from "../../lib/collage-schema.js";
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
const present = (t, user) => ({ ...t, ...describeLayout(t.layout), locked: isLocked(t, user) });

async function list(user) {
  const rows = await prisma.collageTemplate.findMany({
    where: { is_active: true },
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    take: MAX_TEMPLATES_PER_LIST,
  });
  return rows.map((t) => present(t, user));
}

async function getById(user, params) {
  const req = validate(collageTemplateIdValidation, params);
  const row = await prisma.collageTemplate.findFirst({ where: { id: req.id, is_active: true }, select });
  if (!row) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  return present(row, user);
}

export default { list, getById };
