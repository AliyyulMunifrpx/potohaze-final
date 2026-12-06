import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_LOGO_BYTES } from "../../config/business.js";
import { ALLOWED_IMAGE_TYPES, sniffImage } from "../../lib/image-type.js";
import { uploadObject, removeObject, publicUrl } from "../../lib/profile-storage.js";
import { updateBusinessValidation } from "../../validation/user/business-validation.js";

const select = {
  business_name: true,
  business: {
    select: {
      instagram: true,
      facebook: true,
      tiktok: true,
      whatsapp: true,
      address: true,
      google_link: true,
      logo_url: true,
    },
  },
};

// Bentuk tetap walau baris business belum ada (semua null).
function present(row) {
  const b = row?.business ?? {};
  return {
    business_name: row?.business_name ?? null,
    instagram: b.instagram ?? null,
    facebook: b.facebook ?? null,
    tiktok: b.tiktok ?? null,
    whatsapp: b.whatsapp ?? null,
    address: b.address ?? null,
    google_link: b.google_link ?? null,
    logo_url: b.logo_url ?? null,
  };
}

const read = (db, userId) => db.user.findUnique({ where: { id: userId }, select });

async function get(user) {
  return present(await read(prisma, user.id));
}

// Hanya field yang dikirim yang berubah. "" / null = kosongkan.
// business_name ada di tabel user, sisanya di tabel business; keduanya dalam satu transaksi.
async function update(user, params) {
  const req = validate(updateBusinessValidation, params ?? {});

  const { business_name, ...rest } = req;
  const blank = (v) => (v === "" || v === null ? null : v);
  const data = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, blank(v)]));

  return prisma.$transaction(async (tx) => {
    if (business_name !== undefined) {
      await tx.user.update({ where: { id: user.id }, data: { business_name: blank(business_name) } });
    }
    if (Object.keys(data).length > 0) {
      await tx.business.upsert({
        where: { user_id: user.id },
        create: { user_id: user.id, ...data },
        update: data,
      });
    }
    return present(await read(tx, user.id));
  });
}

// ---------- logo ----------

// Urutan: upload file baru -> simpan di DB -> hapus file lama (best effort).
async function uploadLogo(user, file) {
  if (!file) throw new ResponseError(400, "LOGO_FILE_REQUIRED");
  if (file.size > MAX_LOGO_BYTES) {
    throw new ResponseError(413, "LOGO_TOO_LARGE", { max_bytes: MAX_LOGO_BYTES });
  }
  const kind = sniffImage(file.buffer);
  if (!kind) throw new ResponseError(400, "LOGO_INVALID_TYPE", { allowed: ALLOWED_IMAGE_TYPES });

  const old = await prisma.business.findUnique({
    where: { user_id: user.id },
    select: { logo_path: true },
  });

  const path = `logos/${user.id}/${randomUUID()}.${kind.ext}`;
  await uploadObject(path, file.buffer, kind.type);

  let row;
  try {
    const logo = { logo_path: path, logo_url: publicUrl(path) };
    row = await prisma.business.upsert({
      where: { user_id: user.id },
      create: { user_id: user.id, ...logo },
      update: logo,
      select: { logo_url: true },
    });
  } catch (e) {
    await removeObject(path).catch(() => {});
    throw e;
  }

  if (old?.logo_path && old.logo_path !== path) {
    await removeObject(old.logo_path).catch(() => {});
  }
  return { logo_url: row.logo_url };
}

// Idempotent: belum punya logo pun 200.
async function removeLogo(user) {
  const row = await prisma.business.findUnique({
    where: { user_id: user.id },
    select: { logo_path: true },
  });
  if (!row) return { logo_url: null };

  await prisma.business.update({
    where: { user_id: user.id },
    data: { logo_path: null, logo_url: null },
  });
  if (row.logo_path) await removeObject(row.logo_path).catch(() => {});
  return { logo_url: null };
}

export default { get, update, uploadLogo, removeLogo };
