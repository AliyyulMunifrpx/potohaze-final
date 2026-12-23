import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_ASSET_BYTES, MAX_ASSETS_PER_USER } from "../../config/compro.js";
import { ALLOWED_IMAGE_TYPES } from "../../lib/image-type.js";
import { processImage } from "../../lib/image-process.js";
import { uploadObject, removeObject, publicUrl } from "../../lib/compro-storage.js";
import { assetIdValidation } from "../../validation/user/company-profile-validation.js";

const select = { id: true, path: true, content_type: true, size: true, created_at: true };

const present = (a) => ({
  id: a.id,
  url: publicUrl(a.path),
  content_type: a.content_type,
  size: a.size,
  created_at: a.created_at,
});

async function list(user) {
  const rows = await prisma.comproAsset.findMany({
    where: { user_id: user.id },
    select,
    orderBy: { created_at: "desc" },
  });
  return rows.map(present);
}

// `file` = req.file dari multer (buffer di memori)
async function upload(user, file) {
  if (!file) throw new ResponseError(400, "ASSET_FILE_REQUIRED");
  if (file.size > MAX_ASSET_BYTES) {
    throw new ResponseError(413, "ASSET_TOO_LARGE", { max_bytes: MAX_ASSET_BYTES });
  }

  const img = await processImage(file.buffer, "compro"); // JPEG/PNG/WebP saja; dikecilkan + jadi WebP
  if (!img) {
    throw new ResponseError(400, "ASSET_INVALID_TYPE", { allowed: ALLOWED_IMAGE_TYPES });
  }

  const count = await prisma.comproAsset.count({ where: { user_id: user.id } });
  if (count >= MAX_ASSETS_PER_USER) {
    throw new ResponseError(400, "ASSET_LIMIT_REACHED", { max: MAX_ASSETS_PER_USER });
  }

  const id = randomUUID();
  const path = `${user.id}/${id}.${img.ext}`;

  await uploadObject(path, img.buffer, img.type);

  try {
    const row = await prisma.comproAsset.create({
      data: { id, user_id: user.id, path, content_type: img.type, size: img.size },
      select,
    });
    return present(row);
  } catch (e) {
    await removeObject(path).catch(() => {}); // jangan tinggalkan file yatim
    throw e;
  }
}

// Foto yang masih dipakai (di draft atau yang sedang tayang) nggak boleh dihapus.
async function remove(user, params) {
  const req = validate(assetIdValidation, params);

  const asset = await prisma.comproAsset.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true, path: true },
  });
  if (!asset) throw new ResponseError(404, "ASSET_NOT_FOUND");

  const profile = await prisma.companyProfile.findUnique({
    where: { user_id: user.id },
    select: { content: true, published_content: true },
  });
  if (profile) {
    const inDraft = JSON.stringify(profile.content ?? {}).includes(asset.id);
    const inPublished = JSON.stringify(profile.published_content ?? {}).includes(asset.id);
    if (inDraft || inPublished) {
      throw new ResponseError(409, "ASSET_IN_USE", { in_draft: inDraft, in_published: inPublished });
    }
  }

  await removeObject(asset.path);
  await prisma.comproAsset.delete({ where: { id: asset.id } });
}

export default { list, upload, remove };
