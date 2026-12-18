import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  createAdditionalCostValidation,
  updateAdditionalCostValidation,
  listAdditionalCostsValidation,
  additionalCostIdValidation,
} from "../../validation/user/additional-cost-validation.js";

const select = { id: true, name: true };

async function list(user, params) {
  const req = validate(listAdditionalCostsValidation, params);

  return prisma.additionalCost.findMany({
    where: {
      user_id: user.id,
      ...(req.search && {
        name: { contains: req.search, mode: "insensitive" },
      }),
    },
    select,
    orderBy: { name: "asc" },
  });
}

async function create(user, params) {
  const req = validate(createAdditionalCostValidation, params);

  // kuota plan (FREE: 5 jenis biaya). Yang sudah ada tetap bisa diubah / dihapus walau melebihi batas.
  const count = await prisma.additionalCost.count({ where: { user_id: user.id } });
  assertQuota(user, "additional_cost", count);

  return prisma.additionalCost.create({
    data: { user_id: user.id, name: req.name },
    select,
  });
}

async function update(user, params) {
  const req = validate(updateAdditionalCostValidation, params);

  const result = await prisma.additionalCost.updateMany({
    where: { id: req.id, user_id: user.id },
    data: { name: req.name },
  });
  if (result.count === 0) {
    throw new ResponseError(404, "ADDITIONAL_COST_NOT_FOUND");
  }

  return prisma.additionalCost.findUnique({ where: { id: req.id }, select });
}

async function remove(user, params) {
  const req = validate(additionalCostIdValidation, params);

  const existing = await prisma.additionalCost.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true },
  });
  if (!existing) throw new ResponseError(404, "ADDITIONAL_COST_NOT_FOUND");

  // Boleh dihapus walau dipakai booking: baris di booking tetap utuh (nama + harga sudah disalin), cuma
  // `additional_cost_id`-nya jadi null (FK onDelete: SetNull) dan baris itu berstatus custom.
  await prisma.additionalCost.delete({ where: { id: req.id } });
}

export default {
  list,
  create,
  update,
  remove,
};
