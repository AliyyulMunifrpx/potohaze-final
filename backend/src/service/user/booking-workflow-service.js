import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { lockBooking, syncBookingsCompletion } from "../../lib/booking-completion.js";
import { hasProAccess } from "../../lib/pro-access.js";
import { MAX_STEPS_PER_BOOKING, stepSelect as select, byStepOrder, presentStep } from "../../lib/workflow-steps.js";
import {
  listBookingWorkflowsValidation,
  updateBookingWorkflowValidation,
  addBookingStepValidation,
  removeBookingStepValidation,
  reorderBookingStepsValidation,
} from "../../validation/user/booking-workflow-validation.js";

async function assertBooking(user, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true, status: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return booking;
}

const requirePro = (user) => {
  if (!hasProAccess(user)) throw new ResponseError(403, "PRO_REQUIRED");
};

const listIn = async (db, bookingId) =>
  (await db.workflowBooking.findMany({ where: { booking_id: bookingId }, select })).sort(byStepOrder).map(presentStep);

// Tahap kerja satu booking, urut sesuai urutan di booking itu (template + custom).
async function list(user, params) {
  const req = validate(listBookingWorkflowsValidation, params);
  await assertBooking(user, req.id);
  return listIn(prisma, req.id);
}

// Mengubah `finish_at` ikut menentukan dua hal, keduanya dalam satu transaksi dengan baris booking dikunci
// (dua perubahan bersamaan nggak saling menimpa):
//
//   1. Lompat tahap: tahap yang BARU ditandai selesai (finish_at sebelumnya null, sekarang diisi) menyelesaikan juga
//      semua tahap sebelumnya (urutan di booking itu) yang belum selesai, dengan finish_at = waktu sekarang
//      server. Tahap sebelumnya yang sudah selesai nggak disentuh (waktunya tetap). Aturan yang sama dengan pipeline
//      maju ke tahap yang lebih jauh.
//   2. Status booking (lib/booking-completion.js): semua tahap selesai -> COMPLETED, tahap dibuka lagi pada booking
//      COMPLETED -> CONFIRMED.
//
// Membatalkan selesai (finish_at: null) atau mengubah waktu tahap yang SUDAH selesai nggak menyentuh tahap lain.
//
// `name`: mengganti nama tahap di booking ini. Pada tahap dari template (override nama, atau null = balik ke nama
// template) hanya trial / PRO; pada tahap custom boleh (nama wajib, nggak boleh null).
async function update(user, params, now = new Date()) {
  const req = validate(updateBookingWorkflowValidation, params);
  const { id, workflow_booking_id, ...fields } = req;

  await assertBooking(user, id);

  // hanya deadline / nama yang diubah: nggak mempengaruhi tahap lain maupun status booking
  if (fields.finish_at === undefined) {
    const row = await prisma.workflowBooking.findFirst({
      where: { id: workflow_booking_id, booking_id: id },
      select: { id: true, workflow_id: true },
    });
    if (!row) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");
    checkName(user, row, fields);
    const updated = await prisma.workflowBooking.update({ where: { id: row.id }, data: fields, select });
    return { ...presentStep(updated), skipped: [] };
  }

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, id);

    // dibaca SETELAH kunci: keadaan tahap yang dipakai untuk memutuskan lompat adalah keadaan terbaru
    const rows = (
      await tx.workflowBooking.findMany({
        where: { booking_id: id },
        select: { id: true, workflow_id: true, order: true, finish_at: true },
      })
    ).sort(byStepOrder);

    const idx = rows.findIndex((r) => r.id === workflow_booking_id);
    if (idx === -1) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");
    const target = rows[idx];
    checkName(user, target, fields);

    const skipIds =
      fields.finish_at !== null && target.finish_at === null
        ? rows.slice(0, idx).filter((r) => r.finish_at === null).map((r) => r.id)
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
      ? (await tx.workflowBooking.findMany({ where: { id: { in: skipIds } }, select })).sort(byStepOrder).map(presentStep)
      : [];

    return { ...presentStep(updated), skipped };
  });
}

function checkName(user, row, fields) {
  if (fields.name === undefined) return;
  if (row.workflow_id === null) {
    if (fields.name === null) throw new ResponseError(400, "STEP_NAME_REQUIRED"); // tahap custom harus punya nama
  } else {
    requirePro(user);
  }
}

// Tambah tahap custom ke SATU booking, di urutan paling akhir booking itu (setelah tahap template yang tersisa).
// Hanya trial / PRO. Booking COMPLETED yang diberi tahap baru (belum selesai) kembali ke CONFIRMED, sesuai aturan
// status otomatis: semua tahap selesai -> COMPLETED, ada yang belum -> nggak.
async function add(user, params) {
  const req = validate(addBookingStepValidation, params);
  const booking = await assertBooking(user, req.id);
  requirePro(user);
  if (booking.status === "CANCELLED") throw new ResponseError(409, "BOOKING_CANCELLED");

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, req.id);
    const fresh = await tx.booking.findUnique({ where: { id: req.id }, select: { status: true } });
    if (!fresh) throw new ResponseError(404, "BOOKING_NOT_FOUND");
    if (fresh.status === "CANCELLED") throw new ResponseError(409, "BOOKING_CANCELLED");

    const agg = await tx.workflowBooking.aggregate({
      where: { booking_id: req.id },
      _max: { order: true },
      _count: { _all: true },
    });
    if (agg._count._all >= MAX_STEPS_PER_BOOKING) {
      throw new ResponseError(400, "TOO_MANY_STEPS", { max: MAX_STEPS_PER_BOOKING });
    }

    const created = await tx.workflowBooking.create({
      data: {
        booking_id: req.id,
        workflow_id: null,
        name: req.name,
        order: (agg._max.order ?? 0) + 1,
        deadline: req.deadline ?? null,
      },
      select,
    });
    await syncBookingsCompletion(tx, [req.id]);
    const { status } = await tx.booking.findUnique({ where: { id: req.id }, select: { status: true } });

    return { booking_status: status, step: presentStep(created), steps: await listIn(tx, req.id) };
  });
}

// Hapus satu tahap dari SATU booking (template-nya nggak berubah). Menghapus tahap dari template butuh trial / PRO;
// menghapus tahap custom boleh (merapikan data setelah turun ke free). Kalau tahap yang tersisa sudah selesai semua,
// booking jadi COMPLETED (hanya ke arah selesai).
async function remove(user, params) {
  const req = validate(removeBookingStepValidation, params);
  await assertBooking(user, req.id);

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, req.id);
    const row = await tx.workflowBooking.findFirst({
      where: { id: req.workflow_booking_id, booking_id: req.id },
      select: { id: true, workflow_id: true },
    });
    if (!row) throw new ResponseError(404, "WORKFLOW_BOOKING_NOT_FOUND");
    if (row.workflow_id !== null) requirePro(user);

    await tx.workflowBooking.delete({ where: { id: row.id } });
    await syncBookingsCompletion(tx, [req.id], { reopen: false });
    const { status } = await tx.booking.findUnique({ where: { id: req.id }, select: { status: true } });

    return { booking_status: status, steps: await listIn(tx, req.id) };
  });
}

// Urutkan ulang tahap SATU booking. `ids` harus persis semua tahap booking itu. Hanya trial / PRO.
// Mengubah urutan nggak mengubah status selesai tiap tahap, tapi bisa memindahkan "tahap yang sedang berjalan".
async function reorder(user, params) {
  const req = validate(reorderBookingStepsValidation, params);
  await assertBooking(user, req.id);
  requirePro(user);

  return prisma.$transaction(async (tx) => {
    await lockBooking(tx, req.id);
    const rows = await tx.workflowBooking.findMany({ where: { booking_id: req.id }, select: { id: true } });
    const owned = new Set(rows.map((r) => r.id));
    if (req.ids.length !== owned.size || !req.ids.every((x) => owned.has(x))) {
      throw new ResponseError(400, "STEP_ORDER_MISMATCH");
    }

    for (const [i, wid] of req.ids.entries()) {
      await tx.workflowBooking.update({ where: { id: wid }, data: { order: i + 1 } });
    }
    return { steps: await listIn(tx, req.id) };
  });
}

export default {
  list,
  update,
  add,
  remove,
  reorder,
};
