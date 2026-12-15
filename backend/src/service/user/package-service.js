import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  createPackageValidation,
  updatePackageValidation,
  listPackagesValidation,
  packageIdValidation,
} from "../../validation/user/package-validation.js";

const packageSelect = {
  id: true,
  name: true,
  price: true,
  is_active: true,
  show_public: true,
  tag: true,
  created_at: true,
  updated_at: true,
  package_items: {
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true, name: true, note: true, is_active: true },
  },
};

// Hanya satu paket per user yang boleh bertag: memasang tag ke satu paket melepasnya dari paket lain
// (dalam transaksi yang sama). Dijaga juga oleh unique index parsial di database (lihat prisma/package-tag.prisma).
const clearOtherTags = (tx, userId, exceptId) =>
  tx.bookingPackage.updateMany({
    where: { user_id: userId, tag: { not: null }, ...(exceptId && { id: { not: exceptId } }) },
    data: { tag: null },
  });

// P2002 di sini = dua permintaan memasang tag bersamaan (unique index parsial menolak yang kedua).
const tagConflict = (e) => {
  if (e?.code === "P2002") throw new ResponseError(409, "PACKAGE_TAG_CONFLICT");
  throw e;
};

function toPackage({ package_items, ...pkg }) {
  return { ...pkg, items: package_items };
}

async function detail(user, id) {
  const pkg = await prisma.bookingPackage.findFirst({
    where: { id, user_id: user.id },
    select: packageSelect,
  });
  if (!pkg) throw new ResponseError(404, "PACKAGE_NOT_FOUND");
  return toPackage(pkg);
}

async function list(user, params) {
  const req = validate(listPackagesValidation, params);

  const rows = await prisma.bookingPackage.findMany({
    where: {
      user_id: user.id,
      ...(req.is_active !== undefined && { is_active: req.is_active }),
      ...(req.search && {
        name: { contains: req.search, mode: "insensitive" },
      }),
    },
    select: packageSelect,
    orderBy: { name: "asc" },
  });
  return rows.map(toPackage);
}

async function create(user, params) {
  const req = validate(createPackageValidation, params);

  const tag = req.tag || null;

  const created = await prisma
    .$transaction(async (tx) => {
      // Semua paket dihitung (termasuk nonaktif); hapus paket untuk mengosongkan slot.
      // Paket yang sudah ada (walau melebihi batas setelah plan turun) tetap bisa diubah / dihapus.
      const total = await tx.bookingPackage.count({ where: { user_id: user.id } });
      assertQuota(user, "package", total);
      if (tag) await clearOtherTags(tx, user.id);
      return tx.bookingPackage.create({
        data: {
          user_id: user.id,
          name: req.name,
          price: req.price,
          is_active: req.is_active ?? true,
          show_public: req.show_public ?? true,
          tag,
          package_items: {
            create: (req.items ?? []).map((item, index) => ({
              name: item.name,
              note: item.note || null,
              is_active: item.is_active ?? true,
              order: index,
            })),
          },
        },
        select: packageSelect,
      });
    })
    .catch(tagConflict);
  return toPackage(created);
}

async function getById(user, params) {
  const req = validate(packageIdValidation, params);
  return detail(user, req.id);
}

// Harga baru cuma berlaku untuk booking berikutnya; booking lama pakai snapshot.
async function update(user, params) {
  const req = validate(updatePackageValidation, params);
  const { id, items, ...fields } = req;

  const existing = await prisma.bookingPackage.findFirst({
    where: { id, user_id: user.id },
    select: { id: true },
  });
  if (!existing) throw new ResponseError(404, "PACKAGE_NOT_FOUND");

  if (fields.tag !== undefined) fields.tag = fields.tag || null; // "" -> lepas tag

  await prisma
    .$transaction(async (tx) => {
      if (fields.tag) await clearOtherTags(tx, user.id, id);
      await tx.bookingPackage.update({ where: { id }, data: fields });

      if (items !== undefined) {
        await tx.packageItem.deleteMany({ where: { booking_package_id: id } });
        if (items.length > 0) {
          await tx.packageItem.createMany({
            data: items.map((item, index) => ({
              booking_package_id: id,
              name: item.name,
              note: item.note || null,
              is_active: item.is_active ?? true,
              order: index,
            })),
          });
        }
      }
    })
    .catch(tagConflict);

  return detail(user, id);
}

// Booking yang memakai paket ini tetap utuh (snapshot nama & harga), package_id jadi null.
async function remove(user, params) {
  const req = validate(packageIdValidation, params);

  const existing = await prisma.bookingPackage.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true },
  });
  if (!existing) throw new ResponseError(404, "PACKAGE_NOT_FOUND");

  await prisma.bookingPackage.delete({ where: { id: req.id } });
}

export default {
  list,
  create,
  getById,
  update,
  remove,
};
