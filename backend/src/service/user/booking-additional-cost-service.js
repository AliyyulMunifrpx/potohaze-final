import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { MAX_COSTS_PER_BOOKING, recalcTotal } from "../../lib/booking-total.js";
import { hasProAccess } from "../../lib/pro-access.js";
import bookingService from "./booking-service.js";
import {
  addBookingCostValidation,
  updateBookingCostValidation,
  removeBookingCostValidation,
} from "../../validation/user/booking-additional-cost-validation.js";

async function assertBooking(user, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
}

// id = id additionalCostBooking, harus milik booking milik user ini
async function findBookingCost(user, bookingId, costId) {
  const row = await prisma.additionalCostBooking.findFirst({
    where: { id: costId, booking_id: bookingId, booking: { user_id: user.id } },
    select: { id: true, additional_cost_id: true },
  });
  if (!row) throw new ResponseError(404, "BOOKING_ADDITIONAL_COST_NOT_FOUND");
  return row;
}

// Dua bentuk biaya:
//   - dari master  : `additional_cost_id` (satu jenis hanya sekali per booking); namanya DISALIN ke baris ini
//   - custom       : `name`, khusus booking ini, boleh banyak per booking; hanya untuk trial / PRO
// Kolom `name` selalu terisi. Kalau template-nya dihapus, `additional_cost_id` jadi null dan baris itu
// berstatus custom (nama dan harganya tetap).
async function add(user, params) {
  const req = validate(addBookingCostValidation, params);
  await assertBooking(user, req.id);

  const isCustom = req.name !== undefined;
  if (isCustom && !hasProAccess(user)) throw new ResponseError(403, "PRO_REQUIRED");

  let costId = null;
  let costName = req.name;
  if (!isCustom) {
    const cost = await prisma.additionalCost.findFirst({
      where: { id: req.additional_cost_id, user_id: user.id },
      select: { id: true, name: true },
    });
    if (!cost) throw new ResponseError(404, "ADDITIONAL_COST_NOT_FOUND");
    costId = cost.id;
    costName = cost.name; // snapshot
  }

  const count = await prisma.additionalCostBooking.count({ where: { booking_id: req.id } });
  if (count >= MAX_COSTS_PER_BOOKING) {
    throw new ResponseError(400, "TOO_MANY_ADDITIONAL_COSTS", { max: MAX_COSTS_PER_BOOKING });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.additionalCostBooking.create({
        data: {
          booking_id: req.id,
          additional_cost_id: costId,
          name: costName,
          price: req.price,
          note: req.note || null,
        },
      });
      await recalcTotal(tx, req.id);
    });
  } catch (e) {
    // unique (additional_cost_id, booking_id): satu jenis biaya sekali per booking (biaya custom tidak kena: NULL)
    if (e?.code === "P2002") {
      throw new ResponseError(409, "ADDITIONAL_COST_ALREADY_ADDED");
    }
    throw e;
  }

  return bookingService.detail(user, req.id);
}

// Mengubah biaya yang sudah ada tidak butuh PRO (supaya akun yang turun ke free tetap bisa merapikan datanya).
async function update(user, params) {
  const req = validate(updateBookingCostValidation, params);
  const { id, cost_id, ...fields } = req;
  const row = await findBookingCost(user, id, cost_id);

  if (fields.name !== undefined && row.additional_cost_id !== null) {
    throw new ResponseError(400, "NAME_NOT_EDITABLE");
  }
  if (fields.note !== undefined) fields.note = fields.note || null;

  await prisma.$transaction(async (tx) => {
    await tx.additionalCostBooking.update({
      where: { id: cost_id },
      data: fields,
    });
    await recalcTotal(tx, id);
  });

  return bookingService.detail(user, id);
}

async function remove(user, params) {
  const req = validate(removeBookingCostValidation, params);
  await findBookingCost(user, req.id, req.cost_id);

  await prisma.$transaction(async (tx) => {
    await tx.additionalCostBooking.delete({ where: { id: req.cost_id } });
    await recalcTotal(tx, req.id);
  });

  return bookingService.detail(user, req.id);
}

export default {
  add,
  update,
  remove,
};
