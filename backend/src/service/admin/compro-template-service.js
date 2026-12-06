import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { validateTemplateSchema } from "../../lib/compro-schema.js";
import {
  createTemplateValidation,
  updateTemplateValidation,
  templateIdValidation,
} from "../../validation/admin/compro-template-validation.js";

const select = {
  id: true,
  key: true,
  name: true,
  description: true,
  preview_url: true,
  pro_required: true,
  schema: true,
  schema_version: true,
  is_active: true,
  sort_order: true,
  created_at: true,
  updated_at: true,
  _count: { select: { profiles: true } },
};

const present = ({ _count, ...t }) => ({ ...t, profiles_using: _count.profiles });

async function list() {
  const rows = await prisma.comproTemplate.findMany({
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map(present);
}

async function getById(params) {
  const req = validate(templateIdValidation, params);
  const row = await prisma.comproTemplate.findUnique({ where: { id: req.id }, select });
  if (!row) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");
  return present(row);
}

async function create(params) {
  const req = validate(createTemplateValidation, params);
  const schema = validateTemplateSchema(req.schema);

  if (await prisma.comproTemplate.findUnique({ where: { key: req.key }, select: { id: true } })) {
    throw new ResponseError(409, "TEMPLATE_KEY_TAKEN");
  }

  try {
    const row = await prisma.comproTemplate.create({
      data: {
        key: req.key,
        name: req.name,
        description: req.description || null,
        preview_url: req.preview_url || null,
        pro_required: req.pro_required,
        schema,
        is_active: req.is_active,
        sort_order: req.sort_order,
      },
      select,
    });
    return present(row);
  } catch (e) {
    if (e?.code === "P2002") throw new ResponseError(409, "TEMPLATE_KEY_TAKEN");
    throw e;
  }
}

async function update(params) {
  const req = validate(updateTemplateValidation, params);
  const { id, ...fields } = req;

  const existing = await prisma.comproTemplate.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");

  const data = { ...fields };
  if (fields.description !== undefined) data.description = fields.description || null;
  if (fields.preview_url !== undefined) data.preview_url = fields.preview_url || null;
  if (fields.schema !== undefined) {
    data.schema = validateTemplateSchema(fields.schema);
    data.schema_version = { increment: 1 };
  }

  const row = await prisma.comproTemplate.update({ where: { id }, data, select });
  return present(row);
}

// Template yang masih dipakai (draft atau yang sedang tayang) nggak boleh dihapus; nonaktifkan saja.
async function remove(params) {
  const req = validate(templateIdValidation, params);

  const tpl = await prisma.comproTemplate.findUnique({
    where: { id: req.id },
    select: { id: true, key: true },
  });
  if (!tpl) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");

  const used = await prisma.companyProfile.count({
    where: { OR: [{ template_id: tpl.id }, { published_template_key: tpl.key }] },
  });
  if (used > 0) throw new ResponseError(409, "TEMPLATE_IN_USE", { used_by: used });

  await prisma.comproTemplate.delete({ where: { id: tpl.id } });
}

export default { list, getById, create, update, remove };
