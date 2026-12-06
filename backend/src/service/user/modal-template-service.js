import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_MODAL_ITEMS } from "../../config/modal.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  createModalTemplateItemValidation,
  updateModalTemplateItemValidation,
  reorderModalTemplateValidation,
  modalTemplateItemIdValidation,
} from "../../validation/user/modal-template-validation.js";

const select = { id: true, name: true, amount: true, order: true };

async function list(user) {
  return prisma.modalTemplateItem.findMany({
    where: { user_id: user.id },
    select,
    orderBy: { order: "asc" },
  });
}

async function create(user, params) {
  const req = validate(createModalTemplateItemValidation, params);

  return prisma.$transaction(async (tx) => {
    const agg = await tx.modalTemplateItem.aggregate({
      where: { user_id: user.id },
      _max: { order: true },
      _count: { _all: true },
    });
    // kuota plan (FREE: 5 item). Template yang sudah ada tetap bisa diubah / diurutkan / dihapus.
    assertQuota(user, "modal_template", agg._count._all);
    if (agg._count._all >= MAX_MODAL_ITEMS) {
      throw new ResponseError(400, "MODAL_LIMIT_REACHED", { max: MAX_MODAL_ITEMS });
    }

    return tx.modalTemplateItem.create({
      data: { user_id: user.id, name: req.name, amount: req.amount, order: (agg._max.order ?? 0) + 1 },
      select,
    });
  });
}

async function update(user, params) {
  const req = validate(updateModalTemplateItemValidation, params);
  const { id, ...fields } = req;

  const result = await prisma.modalTemplateItem.updateMany({
    where: { id, user_id: user.id },
    data: fields,
  });
  if (result.count === 0) throw new ResponseError(404, "MODAL_ITEM_NOT_FOUND");

  return prisma.modalTemplateItem.findUnique({ where: { id }, select });
}

async function reorder(user, params) {
  const req = validate(reorderModalTemplateValidation, params);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.modalTemplateItem.findMany({
      where: { user_id: user.id },
      select: { id: true },
    });
    const owned = new Set(existing.map((i) => i.id));

    if (req.ids.length !== owned.size || !req.ids.every((id) => owned.has(id))) {
      throw new ResponseError(400, "MODAL_ORDER_MISMATCH");
    }

    for (const [i, id] of req.ids.entries()) {
      await tx.modalTemplateItem.update({ where: { id }, data: { order: i + 1 } });
    }

    return tx.modalTemplateItem.findMany({
      where: { user_id: user.id },
      select,
      orderBy: { order: "asc" },
    });
  });
}

// Menghapus item template nggak mengubah modal booking yang sudah ada (itu salinan).
async function remove(user, params) {
  const req = validate(modalTemplateItemIdValidation, params);

  const result = await prisma.modalTemplateItem.deleteMany({
    where: { id: req.id, user_id: user.id },
  });
  if (result.count === 0) throw new ResponseError(404, "MODAL_ITEM_NOT_FOUND");
}

export default { list, create, update, reorder, remove };
