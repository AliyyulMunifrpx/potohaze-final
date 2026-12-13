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

// Mengubah `finish_at` ikut menentukan dua hal, keduanya dalam satu transaksi dengan baris booking dikunci
// (dua perubahan bersamaan nggak saling menimpa):
//
//   1. Lompat tahap: tahap yang BARU ditandai selesai (finish_at sebelumnya null, sekarang diisi) menyelesaikan juga
//      semua tahap sebelumnya (urutan workflow lebih kecil) yang belum selesai, dengan finish_at = waktu sekarang
//      server. Tahap sebelumnya yang sudah selesai nggak disentuh (waktunya tetap). Aturan yang sama dengan pipeline
//      maju ke tahap yang lebih jauh.
//   2. Status booking (lib/booking-completion.js): semua tahap selesai -> COMPLETED, tahap dibuka lagi pada booking
//      COMPLETED -> CONFIRMED.
//
// Membatalkan selesai (finish_at: null) atau mengubah waktu tahap yang SUDAH selesai nggak menyentuh tahap lain.
async function update(user, params, now = new Date()) {
  const req = validate(updateBookingWorkflowValidation, params);
  const { id, workflow_booking_id, ...fields } = req;

  await assertBooking(user, id);

  // hanya deadline / lainnya yang diubah: nggak mempengaruhi tahap lain maupun status booking
  if (fields.finish_at === undefined) {
    const row = await prisma.workflowBooking.findFirst({
      where: { id: workflow_booking_id, booking_id: id },
      select: { id: true },
    });
    if (!row) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");
    const updated = await prisma.workflowBooking.update({ where: { id: row.id }, data: fields, select });
    return { ...updated, skipped: [] };
  }

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, id);

    // dibaca SETELAH kunci: keadaan tahap yang dipakai untuk memutuskan lompat adalah keadaan terbaru
    const rows = (
      await tx.workflowBooking.findMany({
        where: { booking_id: id },
        select: { id: true, finish_at: true, workflow: { select: { order: true } } },
      })
    ).sort((a, b) => a.workflow.order - b.workflow.order);

    const target = rows.find((r) => r.id === workflow_booking_id);
    if (!target) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");

    const skipIds =
      fields.finish_at !== null && target.finish_at === null
        ? rows.filter((r) => r.workflow.order < target.workflow.order && r.finish_at === null).map((r) => r.id)
        : [];

    if (skipIds.length) {
      await tx.workflowBooking.updateMany({
        where: { id: { in: skipIds }, booking_id: id, finish_at: null },
        data: { finish_at: now },
      });
    }

    const updated = await tx.workflowBooking.update({ where: { id: target.id }, data: fields, select });
    await syncBookingsCompletion(tx, [id]);

    const skipped = skipIds.length
      ? (await tx.workflowBooking.findMany({ where: { id: { in: skipIds } }, select })).sort(
          (a, b) => a.workflow.order - b.workflow.order,
        )
      : [];

    return { ...updated, skipped };
  });
}

export default {
  list,
  update,
};
