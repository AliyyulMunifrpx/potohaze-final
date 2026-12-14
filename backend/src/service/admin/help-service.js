import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { validateHelpBlocks, collectHelpAssetIds } from "../../lib/help-schema.js";
import { loadAssetUrls, withAssetUrls, assertAssetsExist } from "../../lib/help-assets.js";
import {
  createHelpPageValidation,
  updateHelpPageValidation,
  helpPageIdValidation,
} from "../../validation/admin/help-validation.js";

const select = {
  id: true,
  key: true,
  title: true,
  blocks: true,
  is_active: true,
  sort_order: true,
  created_at: true,
  updated_at: true,
};

// Daftar tidak membawa isi blok (ringan); detail membawa blok + url gambar.
const summary = ({ blocks, ...p }) => ({ ...p, block_count: blocks.length });
const detail = (p, urls) => ({ ...p, blocks: withAssetUrls(p.blocks, urls) });
const detailOne = async (p) => detail(p, await loadAssetUrls(prisma, [p.blocks]));

const assetNotFound = (e) => {
  // gambar terhapus tepat setelah dicek (foreign key menolak)
  if (e?.code === "P2003") throw new ResponseError(400, "HELP_ASSET_NOT_FOUND");
  throw e;
};

async function list() {
  const rows = await prisma.helpPage.findMany({ select, orderBy: [{ sort_order: "asc" }, { title: "asc" }] });
  return rows.map(summary);
}

async function getById(params) {
  const req = validate(helpPageIdValidation, params);
  const row = await prisma.helpPage.findUnique({ where: { id: req.id }, select });
  if (!row) throw new ResponseError(404, "HELP_PAGE_NOT_FOUND");
  return detailOne(row);
}

async function create(params) {
  const req = validate(createHelpPageValidation, params);
  const blocks = validateHelpBlocks(req.blocks);

  if (await prisma.helpPage.findUnique({ where: { key: req.key }, select: { id: true } })) {
    throw new ResponseError(409, "HELP_PAGE_KEY_TAKEN");
  }
  const assetIds = collectHelpAssetIds(blocks);
  await assertAssetsExist(prisma, assetIds);

  try {
    const row = await prisma.helpPage.create({
      data: {
        key: req.key,
        title: req.title,
        blocks,
        is_active: req.is_active,
        sort_order: req.sort_order,
        assets: { create: assetIds.map((asset_id) => ({ asset_id })) },
      },
      select,
    });
    return await detailOne(row);
  } catch (e) {
    if (e?.code === "P2002") throw new ResponseError(409, "HELP_PAGE_KEY_TAKEN");
    return assetNotFound(e);
  }
}

// `blocks` menggantikan seluruh isi. Daftar gambar yang dipakai halaman ikut diperbarui dalam transaksi yang sama.
async function update(params) {
  const req = validate(updateHelpPageValidation, params);
  const { id, blocks, ...rest } = req;

  const existing = await prisma.helpPage.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ResponseError(404, "HELP_PAGE_NOT_FOUND");

  const data = { ...rest };
  let assetIds = null; // diisi hanya kalau blok diubah
  if (blocks !== undefined) {
    data.blocks = validateHelpBlocks(blocks);
    assetIds = collectHelpAssetIds(data.blocks);
    await assertAssetsExist(prisma, assetIds);
  }

  try {
    const row = await prisma.$transaction(async (tx) => {
      if (assetIds) {
        await tx.helpPageAsset.deleteMany({ where: { page_id: id } });
        if (assetIds.length > 0) {
          await tx.helpPageAsset.createMany({ data: assetIds.map((asset_id) => ({ page_id: id, asset_id })) });
        }
      }
      return tx.helpPage.update({ where: { id }, data, select });
    });
    return await detailOne(row);
  } catch (e) {
    return assetNotFound(e);
  }
}

// Halaman bantuan tidak punya data user yang menempel, jadi boleh dihapus langsung (gambarnya tetap di perpustakaan).
// Kalau hanya mau menyembunyikan tombol "?", pakai is_active: false.
async function remove(params) {
  const req = validate(helpPageIdValidation, params);
  const existing = await prisma.helpPage.findUnique({ where: { id: req.id }, select: { id: true } });
  if (!existing) throw new ResponseError(404, "HELP_PAGE_NOT_FOUND");
  await prisma.helpPage.delete({ where: { id: req.id } });
}

export default { list, getById, create, update, remove };
