import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_CHECKLIST_ITEMS } from "../../config/checklist.js";
import { assertQuota } from "../../lib/plan-access.js";
import {
  listBookingChecklistValidation,
  addBookingChecklistItemValidation,
  updateBookingChecklistItemValidation,
  removeBookingChecklistItemValidation,
  reorderBookingChecklistValidation,
} from "../../validation/user/booking-checklist-validation.js";

const select = { id: true, title: true, order: true, is_done: true, done_at: true };

async function assertBooking(db, user, id) {
  const booking = await db.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
}

// { items, summary: { total, done } }
async function snapshot(db, bookingId) {
  const items = await db.bookingChecklistItem.findMany({
    where: { booking_id: bookingId },
    select,
    orderBy: { order: "asc" },
  });
  return {
    items,
    summary: { total: items.length, done: items.filter((i) => i.is_done).length },
  };
}

async function list(user, params) {
  const req = validate(listBookingChecklistValidation, params);
  await assertBooking(prisma, user, req.id);
  return snapshot(prisma, req.id);
}

async function add(user, params) {
  const req = validate(addBookingChecklistItemValidation, params);

  return prisma.$transaction(async (tx) => {
    await assertBooking(tx, user, req.id);

    const agg = await tx.bookingChecklistItem.aggregate({
      where: { booking_id: req.id },
      _max: { order: true },
      _count: { _all: true },
    });
    // kuota plan (FREE: tidak boleh nambah item custom). Item yang sudah ada (salinan template) tetap bisa
    // dicentang, diubah, diurutkan, dihapus, dan apply-template tetap boleh.
    assertQuota(user, "booking_checklist_item", agg._count._all);
    if (agg._count._all >= MAX_CHECKLIST_ITEMS) {
      throw new ResponseError(400, "CHECKLIST_LIMIT_REACHED", { max: MAX_CHECKLIST_ITEMS });
    }

    await tx.bookingChecklistItem.create({
      data: { booking_id: req.id, title: req.title, order: (agg._max.order ?? 0) + 1 },
    });
    return snapshot(tx, req.id);
  });
}

async function update(user, params) {
  const req = validate(updateBookingChecklistItemValidation, params);
  const { id, item_id, ...fields } = req;

  return prisma.$transaction(async (tx) => {
    await assertBooking(tx, user, id);

    const item = await tx.bookingChecklistItem.findFirst({
      where: { id: item_id, booking_id: id },
      select: { id: true, is_done: true },
    });
    if (!item) throw new ResponseError(404, "CHECKLIST_ITEM_NOT_FOUND");

    const data = {};
    if (fields.title !== undefined) data.title = fields.title;
    if (fields.is_done !== undefined) {
      data.is_done = fields.is_done;
      // waktu centang dicatat sekali; centang ulang yang sudah tercentang nggak menggeser waktunya
      if (fields.is_done && !item.is_done) data.done_at = new Date();
      if (!fields.is_done) data.done_at = null;
    }

    return tx.bookingChecklistItem.update({ where: { id: item.id }, data, select });
  });
}

async function remove(user, params) {
  const req = validate(removeBookingChecklistItemValidation, params);

  return prisma.$transaction(async (tx) => {
    await assertBooking(tx, user, req.id);

    const result = await tx.bookingChecklistItem.deleteMany({
      where: { id: req.item_id, booking_id: req.id },
    });
    if (result.count === 0) throw new ResponseError(404, "CHECKLIST_ITEM_NOT_FOUND");

    return snapshot(tx, req.id);
  });
}

async function reorder(user, params) {
  const req = validate(reorderBookingChecklistValidation, params);

  return prisma.$transaction(async (tx) => {
    await assertBooking(tx, user, req.id);

    const existing = await tx.bookingChecklistItem.findMany({
      where: { booking_id: req.id },
      select: { id: true },
    });
    const owned = new Set(existing.map((i) => i.id));

    if (req.ids.length !== owned.size || !req.ids.every((id) => owned.has(id))) {
      throw new ResponseError(400, "CHECKLIST_ORDER_MISMATCH");
    }

    for (const [i, id] of req.ids.entries()) {
      await tx.bookingChecklistItem.update({ where: { id }, data: { order: i + 1 } });
    }
    return snapshot(tx, req.id);
  });
}

const norm = (s) => s.trim().toLowerCase();

// Tambahkan item template yang belum ada di booking ini (dicocokkan lewat judul, tanpa
// membedakan huruf besar / kecil). Nggak menghapus atau mengubah apa pun yang sudah ada.
async function applyTemplate(user, params) {
  const req = validate(listBookingChecklistValidation, params);

  return prisma.$transaction(async (tx) => {
    await assertBooking(tx, user, req.id);

    const [templateItems, current] = await Promise.all([
      tx.checklistTemplateItem.findMany({
        where: { user_id: user.id },
        select: { title: true },
        orderBy: { order: "asc" },
      }),
      tx.bookingChecklistItem.findMany({
        where: { booking_id: req.id },
        select: { title: true, order: true },
      }),
    ]);

    const have = new Set(current.map((i) => norm(i.title)));
    const missing = [];
    for (const t of templateItems) {
      const key = norm(t.title);
      if (have.has(key)) continue;
      have.add(key);
      missing.push(t.title);
    }

    if (current.length + missing.length > MAX_CHECKLIST_ITEMS) {
      throw new ResponseError(400, "CHECKLIST_LIMIT_REACHED", { max: MAX_CHECKLIST_ITEMS });
    }

    if (missing.length > 0) {
      const start = current.reduce((m, i) => Math.max(m, i.order), 0);
      await tx.bookingChecklistItem.createMany({
        data: missing.map((title, i) => ({ booking_id: req.id, title, order: start + i + 1 })),
      });
    }

    return { ...(await snapshot(tx, req.id)), added: missing.length };
  });
}

export default { list, add, update, remove, reorder, applyTemplate };
