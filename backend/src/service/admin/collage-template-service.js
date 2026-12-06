import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { validateCollageTemplate, describeLayout } from "../../lib/collage-schema.js";
import {
  createCollageTemplateValidation,
  updateCollageTemplateValidation,
  collageTemplateIdValidation,
} from "../../validation/admin/collage-template-validation.js";

const select = {
  id: true,
  key: true,
  name: true,
  description: true,
  preview_url: true,
  pro_required: true,
  fields: true,
  layout: true,
  is_active: true,
  sort_order: true,
  created_at: true,
  updated_at: true,
};

const present = (t) => ({ ...t, ...describeLayout(t.layout) });

async function list() {
  const rows = await prisma.collageTemplate.findMany({
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map(present);
}

async function getById(params) {
  const req = validate(collageTemplateIdValidation, params);
  const row = await prisma.collageTemplate.findUnique({ where: { id: req.id }, select });
  if (!row) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  return present(row);
}

async function create(params) {
  const req = validate(createCollageTemplateValidation, params);
  const { fields, layout } = validateCollageTemplate({ fields: req.fields, layout: req.layout });

  if (await prisma.collageTemplate.findUnique({ where: { key: req.key }, select: { id: true } })) {
    throw new ResponseError(409, "COLLAGE_TEMPLATE_KEY_TAKEN");
  }

  try {
    const row = await prisma.collageTemplate.create({
      data: {
        key: req.key,
        name: req.name,
        description: req.description || null,
        preview_url: req.preview_url || null,
        pro_required: req.pro_required,
        fields,
        layout,
        is_active: req.is_active,
        sort_order: req.sort_order,
      },
      select,
    });
    return present(row);
  } catch (e) {
    if (e?.code === "P2002") throw new ResponseError(409, "COLLAGE_TEMPLATE_KEY_TAKEN");
    throw e;
  }
}

// `fields` dan `layout` saling terhubung (elemen bisa bind ke field), jadi kalau salah satunya diubah,
// pasangannya diambil dari database dan keduanya divalidasi bersama.
async function update(params) {
  const req = validate(updateCollageTemplateValidation, params);
  const { id, fields, layout, ...rest } = req;

  const existing = await prisma.collageTemplate.findUnique({
    where: { id },
    select: { id: true, fields: true, layout: true },
  });
  if (!existing) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");

  const data = { ...rest };
  if (rest.description !== undefined) data.description = rest.description || null;
  if (rest.preview_url !== undefined) data.preview_url = rest.preview_url || null;

  if (fields !== undefined || layout !== undefined) {
    const next = validateCollageTemplate({
      fields: fields ?? existing.fields,
      layout: layout ?? existing.layout,
    });
    data.fields = next.fields;
    data.layout = next.layout;
  }

  const row = await prisma.collageTemplate.update({ where: { id }, data, select });
  return present(row);
}

// Tidak ada data user yang menempel ke template (kolase dirender di FE), jadi boleh dihapus langsung.
// Kalau cuma mau menyembunyikan, pakai is_active: false.
async function remove(params) {
  const req = validate(collageTemplateIdValidation, params);
  const existing = await prisma.collageTemplate.findUnique({ where: { id: req.id }, select: { id: true } });
  if (!existing) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  await prisma.collageTemplate.delete({ where: { id: req.id } });
}

export default { list, getById, create, update, remove };
