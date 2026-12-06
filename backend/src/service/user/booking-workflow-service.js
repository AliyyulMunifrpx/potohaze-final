import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { lockBooking, syncBookingsCompletion } from "../../lib/booking-completion.js";
import {
  listBookingWorkflowsValidation,
  updateBookingWorkflowValidation,
} from "../../validation/user/booking-workflow-validation.js";

const select = {
  id: true,
  deadline: true,
  finish_at: true,
  workflow: { select: { id: true, name: true, order: true } },
};

async function assertBooking(user, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
}

// Tahap kerja satu booking, urut sesuai urutan workflow milik user.
async function list(user, params) {
  const req = validate(listBookingWorkflowsValidation, params);
  await assertBooking(user, req.id);

  return prisma.workflowBooking.findMany({
    where: { booking_id: req.id },
    select,
    orderBy: { workflow: { order: "asc" } },
  });
}

// Mengubah `finish_at` ikut menentukan status booking (lib/booking-completion.js): semua tahap selesai -> COMPLETED,
// tahap dibuka lagi pada booking COMPLETED -> CONFIRMED. Perubahan tahap dan status dalam satu transaksi, dengan
// baris booking dikunci supaya dua perubahan bersamaan nggak saling menimpa status.
async function update(user, params) {
  const req = validate(updateBookingWorkflowValidation, params);
  const { id, workflow_booking_id, ...fields } = req;

  await assertBooking(user, id);

  const run = async (db) => {
    const row = await db.workflowBooking.findFirst({
      where: { id: workflow_booking_id, booking_id: id },
      select: { id: true },
    });
    if (!row) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");

    return db.workflowBooking.update({
      where: { id: row.id },
      data: fields,
      select,
    });
  };

  // hanya deadline yang diubah: nggak mempengaruhi status booking
  if (fields.finish_at === undefined) return run(prisma);

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, id);
    const updated = await run(tx);
    await syncBookingsCompletion(tx, [id]);
    return updated;
  });
}

export default {
  list,
  update,
};
