import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_CHECKLIST_ITEMS } from "../../config/checklist.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  createChecklistTemplateItemValidation,
  updateChecklistTemplateItemValidation,
  reorderChecklistTemplateValidation,
  checklistTemplateItemIdValidation,
} from "../../validation/user/checklist-template-validation.js";

const select = { id: true, title: true, order: true };

async function list(user) {
  return prisma.checklistTemplateItem.findMany({
    where: { user_id: user.id },
    select,
    orderBy: { order: "asc" },
  });
}

async function create(user, params) {
  const req = validate(createChecklistTemplateItemValidation, params);

  return prisma.$transaction(async (tx) => {
    const agg = await tx.checklistTemplateItem.aggregate({
      where: { user_id: user.id },
      _max: { order: true },
      _count: { _all: true },
    });
    // kuota plan (FREE: 5 item). Template yang sudah ada tetap bisa diubah / diurutkan / dihapus.
    assertQuota(user, "checklist_template", agg._count._all);
    if (agg._count._all >= MAX_CHECKLIST_ITEMS) {
      throw new ResponseError(400, "CHECKLIST_LIMIT_REACHED", { max: MAX_CHECKLIST_ITEMS });
    }

    return tx.checklistTemplateItem.create({
      data: { user_id: user.id, title: req.title, order: (agg._max.order ?? 0) + 1 },
      select,
    });
  });
}

async function update(user, params) {
  const req = validate(updateChecklistTemplateItemValidation, params);

  const result = await prisma.checklistTemplateItem.updateMany({
    where: { id: req.id, user_id: user.id },
    data: { title: req.title },
  });
  if (result.count === 0) throw new ResponseError(404, "CHECKLIST_ITEM_NOT_FOUND");

  return prisma.checklistTemplateItem.findUnique({ where: { id: req.id }, select });
}

async function reorder(user, params) {
  const req = validate(reorderChecklistTemplateValidation, params);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.checklistTemplateItem.findMany({
      where: { user_id: user.id },
      select: { id: true },
    });
    const owned = new Set(existing.map((i) => i.id));

    if (req.ids.length !== owned.size || !req.ids.every((id) => owned.has(id))) {
      throw new ResponseError(400, "CHECKLIST_ORDER_MISMATCH");
    }

    for (const [i, id] of req.ids.entries()) {
      await tx.checklistTemplateItem.update({ where: { id }, data: { order: i + 1 } });
    }

    return tx.checklistTemplateItem.findMany({
      where: { user_id: user.id },
      select,
      orderBy: { order: "asc" },
    });
  });
}

// Menghapus item template nggak mengubah checklist booking yang sudah ada (itu salinan).
async function remove(user, params) {
  const req = validate(checklistTemplateItemIdValidation, params);

  const result = await prisma.checklistTemplateItem.deleteMany({
    where: { id: req.id, user_id: user.id },
  });
  if (result.count === 0) throw new ResponseError(404, "CHECKLIST_ITEM_NOT_FOUND");
}

export default { list, create, update, reorder, remove };
