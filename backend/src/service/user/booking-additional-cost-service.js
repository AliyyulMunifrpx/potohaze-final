import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { recalcTotal } from "../../lib/booking-total.js";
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
async function assertBookingCost(user, bookingId, costId) {
  const row = await prisma.additionalCostBooking.findFirst({
    where: { id: costId, booking_id: bookingId, booking: { user_id: user.id } },
    select: { id: true },
  });
  if (!row) throw new ResponseError(404, "BOOKING_ADDITIONAL_COST_NOT_FOUND");
}

async function add(user, params) {
  const req = validate(addBookingCostValidation, params);
  await assertBooking(user, req.id);

  const cost = await prisma.additionalCost.findFirst({
    where: { id: req.additional_cost_id, user_id: user.id },
    select: { id: true },
  });
  if (!cost) throw new ResponseError(404, "ADDITIONAL_COST_NOT_FOUND");

  try {
    await prisma.$transaction(async (tx) => {
      await tx.additionalCostBooking.create({
        data: {
          booking_id: req.id,
          additional_cost_id: cost.id,
          price: req.price,
          note: req.note || null,
        },
      });
      await recalcTotal(tx, req.id);
    });
  } catch (e) {
    // unique (additional_cost_id, booking_id): satu jenis biaya sekali per booking
    if (e?.code === "P2002") {
      throw new ResponseError(409, "ADDITIONAL_COST_ALREADY_ADDED");
    }
    throw e;
  }

  return bookingService.detail(user, req.id);
}

async function update(user, params) {
  const req = validate(updateBookingCostValidation, params);
  const { id, cost_id, ...fields } = req;
  await assertBookingCost(user, id, cost_id);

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
  await assertBookingCost(user, req.id, req.cost_id);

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
