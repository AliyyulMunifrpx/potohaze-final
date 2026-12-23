import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { COLLAGE_ASSET_MAX_BYTES } from "../../config/collage.js";
import { ALLOWED_IMAGE_TYPES } from "../../lib/image-type.js";
import { processImage } from "../../lib/image-process.js";
import { uploadObject, removeObject, publicUrl } from "../../lib/collage-storage.js";
import {
  uploadCollageAssetValidation,
  collageAssetIdValidation,
} from "../../validation/admin/collage-asset-validation.js";

const select = {
  id: true,
  name: true,
  path: true,
  mime: true,
  size: true,
  created_at: true,
  _count: { select: { templates: true } },
};

// used_by = jumlah template yang memakai gambar ini.
const present = (a) => ({
  id: a.id,
  name: a.name,
  url: publicUrl(a.path),
  mime: a.mime,
  size: a.size,
  used_by: a._count.templates,
  created_at: a.created_at,
});

async function list() {
  const rows = await prisma.collageAsset.findMany({ select, orderBy: { created_at: "desc" } });
  return rows.map(present);
}

// Urutan: upload file ke storage -> simpan di DB. Kalau DB gagal, file dihapus lagi (tidak ada file yatim).
async function upload(body, file) {
  const req = validate(uploadCollageAssetValidation, { name: body?.name });
  if (!file) throw new ResponseError(400, "COLLAGE_ASSET_FILE_REQUIRED");
  if (file.size > COLLAGE_ASSET_MAX_BYTES) {
    throw new ResponseError(413, "COLLAGE_ASSET_TOO_LARGE", { max_bytes: COLLAGE_ASSET_MAX_BYTES });
  }
  const img = await processImage(file.buffer, "collage"); // JPEG/PNG/WebP saja; dikecilkan + jadi WebP
  if (!img) throw new ResponseError(400, "COLLAGE_ASSET_INVALID_TYPE", { allowed: ALLOWED_IMAGE_TYPES });

  const path = `assets/${randomUUID()}.${img.ext}`;
  await uploadObject(path, img.buffer, img.type);

  try {
    const row = await prisma.collageAsset.create({
      data: { name: req.name, path, mime: img.type, size: img.size },
      select,
    });
    return present(row);
  } catch (e) {
    await removeObject(path).catch(() => {});
    throw e;
  }
}

// Gambar yang masih dipakai template tidak bisa dihapus (database juga menjaga ini lewat foreign key).
async function remove(params) {
  const req = validate(collageAssetIdValidation, params);
  const asset = await prisma.collageAsset.findUnique({ where: { id: req.id }, select: { id: true, path: true } });
  if (!asset) throw new ResponseError(404, "COLLAGE_ASSET_NOT_FOUND");

  const used = await prisma.collageTemplateAsset.findMany({
    where: { asset_id: req.id },
    select: { template: { select: { id: true, key: true, name: true } } },
  });
  if (used.length > 0) {
    throw new ResponseError(409, "COLLAGE_ASSET_IN_USE", { templates: used.map((u) => u.template) });
  }

  try {
    await prisma.collageAsset.delete({ where: { id: req.id } });
  } catch (e) {
    // template baru memakai gambar ini tepat setelah pengecekan di atas
    if (e?.code === "P2003") throw new ResponseError(409, "COLLAGE_ASSET_IN_USE");
    if (e?.code === "P2025") return; // sudah terhapus oleh request lain
    throw e;
  }
  await removeObject(asset.path).catch(() => {}); // best effort; baris DB sudah hilang
}

export default { list, upload, remove };
