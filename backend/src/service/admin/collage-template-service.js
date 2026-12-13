import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { validateCollageTemplate, describeLayout, collectAssetIds } from "../../lib/collage-schema.js";
import { loadAssetUrls, withAssetUrls, assertAssetsExist } from "../../lib/collage-assets.js";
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

// `layout` yang dikirim membawa `url` di elemen image (dihitung dari asset, tidak disimpan di database).
const present = (t, urls) => ({ ...t, layout: withAssetUrls(t.layout, urls), ...describeLayout(t.layout) });
const presentOne = async (t) => present(t, await loadAssetUrls(prisma, [t.layout]));

const assetNotFound = (e) => {
  // asset terhapus tepat setelah dicek (foreign key menolak)
  if (e?.code === "P2003") throw new ResponseError(400, "COLLAGE_ASSET_NOT_FOUND");
  throw e;
};

async function list() {
  const rows = await prisma.collageTemplate.findMany({
    select,
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });
  const urls = await loadAssetUrls(prisma, rows.map((r) => r.layout));
  return rows.map((r) => present(r, urls));
}

async function getById(params) {
  const req = validate(collageTemplateIdValidation, params);
  const row = await prisma.collageTemplate.findUnique({ where: { id: req.id }, select });
  if (!row) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  return presentOne(row);
}

async function create(params) {
  const req = validate(createCollageTemplateValidation, params);
  const { fields, layout } = validateCollageTemplate({ fields: req.fields, layout: req.layout });

  if (await prisma.collageTemplate.findUnique({ where: { key: req.key }, select: { id: true } })) {
    throw new ResponseError(409, "COLLAGE_TEMPLATE_KEY_TAKEN");
  }
  const assetIds = collectAssetIds(layout);
  await assertAssetsExist(prisma, assetIds);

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
        assets: { create: assetIds.map((asset_id) => ({ asset_id })) },
      },
      select,
    });
    return await presentOne(row);
  } catch (e) {
    if (e?.code === "P2002") throw new ResponseError(409, "COLLAGE_TEMPLATE_KEY_TAKEN");
    return assetNotFound(e);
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

  let assetIds = null; // diisi hanya kalau layout diubah (daftar asset yang dipakai ikut diperbarui)
  if (fields !== undefined || layout !== undefined) {
    const next = validateCollageTemplate({
      fields: fields ?? existing.fields,
      layout: layout ?? existing.layout,
    });
    data.fields = next.fields;
    data.layout = next.layout;
    if (layout !== undefined) {
      assetIds = collectAssetIds(next.layout);
      await assertAssetsExist(prisma, assetIds);
    }
  }

  try {
    const row = await prisma.$transaction(async (tx) => {
      if (assetIds) {
        await tx.collageTemplateAsset.deleteMany({ where: { template_id: id } });
        if (assetIds.length > 0) {
          await tx.collageTemplateAsset.createMany({ data: assetIds.map((asset_id) => ({ template_id: id, asset_id })) });
        }
      }
      return tx.collageTemplate.update({ where: { id }, data, select });
    });
    return await presentOne(row);
  } catch (e) {
    return assetNotFound(e);
  }
}

// Tidak ada data user yang menempel ke template (kolase dirender di FE), jadi boleh dihapus langsung.
// Catatan asset: gambar yang dipakai template ini tetap ada di perpustakaan gambar (bisa dihapus lewat DELETE /collage-assets/:id).
// Kalau cuma mau menyembunyikan, pakai is_active: false.
async function remove(params) {
  const req = validate(collageTemplateIdValidation, params);
  const existing = await prisma.collageTemplate.findUnique({ where: { id: req.id }, select: { id: true } });
  if (!existing) throw new ResponseError(404, "COLLAGE_TEMPLATE_NOT_FOUND");
  await prisma.collageTemplate.delete({ where: { id: req.id } });
}

export default { list, getById, create, update, remove };
