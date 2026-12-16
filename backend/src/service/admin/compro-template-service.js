import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { validateTemplateSchema } from "../../lib/compro-schema.js";
import { randomUUID } from "node:crypto";
import { MAX_ASSET_BYTES } from "../../config/compro.js";
import { ALLOWED_IMAGE_TYPES, sniffImage } from "../../lib/image-type.js";
import {
  uploadObject,
  removeObject,
  publicUrl,
} from "../../lib/compro-storage.js";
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

const present = ({ _count, ...t }) => ({
  ...t,
  profiles_using: _count.profiles,
});

// Pratinjau yang di-upload lewat endpoint ini disimpan di `templates/<id>/<uuid>.<ext>`.
// URL pratinjau yang diketik manual (CDN lain, dsb.) bukan milik kita, jadi nggak pernah dihapus dari storage.
const OWN_FILE_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
function ownPreviewPath(templateId, url) {
  if (!url) return null;
  const prefix = publicUrl(`templates/${templateId}/`);
  if (!url.startsWith(prefix)) return null;
  const file = url.slice(prefix.length);
  return OWN_FILE_RE.test(file) ? `templates/${templateId}/${file}` : null;
}
// Hapus file lama dengan best effort: gagal hapus cuma meninggalkan satu file yatim, bukan alasan menggagalkan request.
const dropOwnPreview = (templateId, url) => {
  const path = ownPreviewPath(templateId, url);
  return path ? removeObject(path).catch(() => {}) : Promise.resolve();
};

async function list() {
  const rows = await prisma.comproTemplate.findMany({
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  return rows.map(present);
}

async function getById(params) {
  const req = validate(templateIdValidation, params);
  const row = await prisma.comproTemplate.findUnique({
    where: { id: req.id },
    select,
  });
  if (!row) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");
  return present(row);
}

async function create(params) {
  const req = validate(createTemplateValidation, params);
  const schema = validateTemplateSchema(req.schema);

  if (
    await prisma.comproTemplate.findUnique({
      where: { key: req.key },
      select: { id: true },
    })
  ) {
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

  const existing = await prisma.comproTemplate.findUnique({
    where: { id },
    select: { id: true, preview_url: true },
  });
  if (!existing) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");

  const data = { ...fields };
  if (fields.description !== undefined)
    data.description = fields.description || null;
  if (fields.preview_url !== undefined)
    data.preview_url = fields.preview_url || null;
  if (fields.schema !== undefined) {
    data.schema = validateTemplateSchema(fields.schema);
    data.schema_version = { increment: 1 };
  }

  const row = await prisma.comproTemplate.update({
    where: { id },
    data,
    select,
  });
  if (
    fields.preview_url !== undefined &&
    row.preview_url !== existing.preview_url
  ) {
    await dropOwnPreview(id, existing.preview_url);
  }
  return present(row);
}

// Upload gambar pratinjau dari komputer. `file` = req.file dari multer (buffer di memori).
async function uploadPreview(params, file) {
  const req = validate(templateIdValidation, params);
  if (!file) throw new ResponseError(400, "ASSET_FILE_REQUIRED");
  if (file.size > MAX_ASSET_BYTES) {
    throw new ResponseError(413, "ASSET_TOO_LARGE", {
      max_bytes: MAX_ASSET_BYTES,
    });
  }
  const kind = sniffImage(file.buffer);
  if (!kind)
    throw new ResponseError(400, "ASSET_INVALID_TYPE", {
      allowed: ALLOWED_IMAGE_TYPES,
    });

  const existing = await prisma.comproTemplate.findUnique({
    where: { id: req.id },
    select: { id: true, preview_url: true },
  });
  if (!existing) throw new ResponseError(404, "TEMPLATE_NOT_FOUND");

  const path = `templates/${req.id}/${randomUUID()}.${kind.ext}`;
  await uploadObject(path, file.buffer, kind.type);

  let row;
  try {
    row = await prisma.comproTemplate.update({
      where: { id: req.id },
      data: { preview_url: publicUrl(path) },
      select,
    });
  } catch (e) {
    await removeObject(path).catch(() => {}); // jangan tinggalkan file yatim
    throw e;
  }
  await dropOwnPreview(req.id, existing.preview_url); // pratinjau lama (kalau hasil upload juga) diganti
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
    where: {
      OR: [{ template_id: tpl.id }, { published_template_key: tpl.key }],
    },
  });
  if (used > 0)
    throw new ResponseError(409, "TEMPLATE_IN_USE", { used_by: used });

  const row = await prisma.comproTemplate.findUnique({
    where: { id: tpl.id },
    select: { preview_url: true },
  });
  await prisma.comproTemplate.delete({ where: { id: tpl.id } });
  await dropOwnPreview(tpl.id, row?.preview_url);
}

export default { list, getById, create, update, uploadPreview, remove };
