import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_MODAL_ITEMS } from "../../config/modal.js";
import { assertQuota } from "../../lib/plan-access.js";
import { profitFields } from "../../lib/modal-profit.js";
import {
  listBookingModalValidation,
  addBookingModalItemValidation,
  updateBookingModalItemValidation,
  removeBookingModalItemValidation,
  reorderBookingModalValidation,
} from "../../validation/user/booking-modal-validation.js";

const select = { id: true, name: true, amount: true, order: true };

// harga booking (total_price) diambil dari booking; nggak ada batas nominal modal terhadap harga booking,
// jadi booking yang rugi (modal > harga) tetap bisa dicatat.
async function findBooking(db, user, id) {
  const booking = await db.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true, total_price: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return booking;
}

// { items, summary: { total_price, total_modal, profit } }
async function snapshot(db, booking) {
  const items = await db.bookingModalItem.findMany({
    where: { booking_id: booking.id },
    select,
    orderBy: { order: "asc" },
  });
  const totalModal = items.reduce((sum, i) => sum + i.amount, 0);
  return {
    items,
    summary: { total_price: booking.total_price, ...profitFields(booking.total_price, totalModal) },
  };
}

async function list(user, params) {
  const req = validate(listBookingModalValidation, params);
  const booking = await findBooking(prisma, user, req.id);
  return snapshot(prisma, booking);
}

async function add(user, params) {
  const req = validate(addBookingModalItemValidation, params);

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, req.id);

    const agg = await tx.bookingModalItem.aggregate({
      where: { booking_id: req.id },
      _max: { order: true },
      _count: { _all: true },
    });
    // kuota plan (FREE: tidak boleh nambah item custom). Item yang sudah ada (salinan template) tetap bisa
    // diubah nominalnya, diurutkan, dihapus, dan apply-template tetap boleh.
    assertQuota(user, "booking_modal_item", agg._count._all);
    if (agg._count._all >= MAX_MODAL_ITEMS) {
      throw new ResponseError(400, "MODAL_LIMIT_REACHED", { max: MAX_MODAL_ITEMS });
    }

    await tx.bookingModalItem.create({
      data: { booking_id: req.id, name: req.name, amount: req.amount, order: (agg._max.order ?? 0) + 1 },
    });
    return snapshot(tx, booking);
  });
}

async function update(user, params) {
  const req = validate(updateBookingModalItemValidation, params);
  const { id, item_id, ...fields } = req;

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, id);

    const result = await tx.bookingModalItem.updateMany({
      where: { id: item_id, booking_id: id },
      data: fields,
    });
    if (result.count === 0) throw new ResponseError(404, "MODAL_ITEM_NOT_FOUND");

    return snapshot(tx, booking);
  });
}

async function remove(user, params) {
  const req = validate(removeBookingModalItemValidation, params);

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, req.id);

    const result = await tx.bookingModalItem.deleteMany({
      where: { id: req.item_id, booking_id: req.id },
    });
    if (result.count === 0) throw new ResponseError(404, "MODAL_ITEM_NOT_FOUND");

    return snapshot(tx, booking);
  });
}

async function reorder(user, params) {
  const req = validate(reorderBookingModalValidation, params);

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, req.id);

    const existing = await tx.bookingModalItem.findMany({
      where: { booking_id: req.id },
      select: { id: true },
    });
    const owned = new Set(existing.map((i) => i.id));

    if (req.ids.length !== owned.size || !req.ids.every((id) => owned.has(id))) {
      throw new ResponseError(400, "MODAL_ORDER_MISMATCH");
    }

    for (const [i, id] of req.ids.entries()) {
      await tx.bookingModalItem.update({ where: { id }, data: { order: i + 1 } });
    }
    return snapshot(tx, booking);
  });
}

const norm = (s) => s.trim().toLowerCase();

// Tambahkan item template yang belum ada di booking ini (dicocokkan lewat nama, tanpa membedakan huruf besar /
// kecil) dengan nominal bawaan template. Nggak menghapus atau mengubah apa pun yang sudah ada.
async function applyTemplate(user, params) {
  const req = validate(listBookingModalValidation, params);

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, req.id);

    const [templateItems, current] = await Promise.all([
      tx.modalTemplateItem.findMany({
        where: { user_id: user.id },
        select: { name: true, amount: true },
        orderBy: { order: "asc" },
      }),
      tx.bookingModalItem.findMany({
        where: { booking_id: req.id },
        select: { name: true, order: true },
      }),
    ]);

    const have = new Set(current.map((i) => norm(i.name)));
    const missing = [];
    for (const t of templateItems) {
      const key = norm(t.name);
      if (have.has(key)) continue;
      have.add(key);
      missing.push(t);
    }

    if (current.length + missing.length > MAX_MODAL_ITEMS) {
      throw new ResponseError(400, "MODAL_LIMIT_REACHED", { max: MAX_MODAL_ITEMS });
    }

    if (missing.length > 0) {
      const start = current.reduce((m, i) => Math.max(m, i.order), 0);
      await tx.bookingModalItem.createMany({
        data: missing.map((t, i) => ({ booking_id: req.id, name: t.name, amount: t.amount, order: start + i + 1 })),
      });
    }

    return { ...(await snapshot(tx, booking)), added: missing.length };
  });
}

export default { list, add, update, remove, reorder, applyTemplate };
