import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import {
  createWorkflowValidation,
  updateWorkflowValidation,
  reorderWorkflowValidation,
  removeWorkflowValidation,
} from "../../validation/user/workflow-validation.js";
import { syncBookingsCompletion } from "../../lib/booking-completion.js";
import { assertQuota } from "../../lib/plan-access.js";

const MAX_WORKFLOWS = 30;
const select = { id: true, name: true, order: true };

async function list(user) {
  return prisma.workflow.findMany({
    where: { user_id: user.id },
    select,
    orderBy: { order: "asc" },
  });
}

async function create(user, params) {
  const req = validate(createWorkflowValidation, params);

  return prisma.$transaction(
    async (tx) => {
      const agg = await tx.workflow.aggregate({
        where: { user_id: user.id },
        _max: { order: true },
        _count: { _all: true },
      });
      // kuota plan (FREE: 5 tahap) dicek dulu; tahap yang sudah ada tetap bisa diubah / diurutkan / dihapus.
      assertQuota(user, "workflow", agg._count._all);
      // batas pengaman semua plan
      if (agg._count._all >= MAX_WORKFLOWS) {
        throw new ResponseError(400, "WORKFLOW_LIMIT_REACHED", {
          max: MAX_WORKFLOWS,
        });
      }

      const workflow = await tx.workflow.create({
        data: {
          user_id: user.id,
          name: req.name,
          order: (agg._max.order ?? 0) + 1,
        },
        select,
      });

      // booking yang masih berjalan ikut dapat tahap baru ini (deadline kosong). Booking CANCELLED dan COMPLETED
      // nggak ditambah: sudah dibatalkan / selesai, tahap baru nggak ada gunanya (dan nggak membuka lagi booking selesai).
      const bookings = await tx.booking.findMany({
        where: { user_id: user.id, status: { notIn: ["CANCELLED", "COMPLETED"] } },
        select: { id: true },
      });
      if (bookings.length > 0) {
        // urutan tiap booking itu sendiri (bisa sudah diurutkan ulang / punya tahap custom): tahap baru di paling akhir
        const maxes = await tx.workflowBooking.groupBy({
          by: ["booking_id"],
          where: { booking_id: { in: bookings.map((b) => b.id) } },
          _max: { order: true },
        });
        const next = new Map(maxes.map((m) => [m.booking_id, (m._max.order ?? 0) + 1]));
        await tx.workflowBooking.createMany({
          data: bookings.map((b) => ({
            workflow_id: workflow.id,
            booking_id: b.id,
            order: next.get(b.id) ?? 1,
          })),
          skipDuplicates: true,
        });
      }

      return workflow;
    },
    { timeout: 15000 },
  );
}

async function update(user, params) {
  const req = validate(updateWorkflowValidation, params);

  const result = await prisma.workflow.updateMany({
    where: { id: req.id, user_id: user.id },
    data: { name: req.name },
  });
  if (result.count === 0) throw new ResponseError(404, "WORKFLOW_NOT_FOUND");

  return prisma.workflow.findUnique({ where: { id: req.id }, select });
}

async function reorder(user, params) {
  const req = validate(reorderWorkflowValidation, params);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.workflow.findMany({
      where: { user_id: user.id },
      select: { id: true },
    });
    const owned = new Set(existing.map((w) => w.id));

    // harus persis semua workflow milik user, nggak kurang nggak lebih
    if (req.ids.length !== owned.size || !req.ids.every((id) => owned.has(id))) {
      throw new ResponseError(400, "WORKFLOW_ORDER_MISMATCH");
    }

    for (const [i, id] of req.ids.entries()) {
      await tx.workflow.update({ where: { id }, data: { order: i + 1 } });
    }

    return tx.workflow.findMany({
      where: { user_id: user.id },
      select,
      orderBy: { order: "asc" },
    });
  });
}

async function remove(user, params) {
  const req = validate(removeWorkflowValidation, params);

  await prisma.$transaction(async (tx) => {
    const existing = await tx.workflow.findFirst({
      where: { id: req.id, user_id: user.id },
      select: { id: true },
    });
    if (!existing) throw new ResponseError(404, "WORKFLOW_NOT_FOUND");

    // tahap yang sudah ada isinya (sudah ditandai selesai) nggak dihapus diam-diam
    if (!req.force) {
      const filled = await tx.workflowBooking.count({
        where: { workflow_id: req.id, finish_at: { not: null } },
      });
      if (filled > 0) {
        throw new ResponseError(409, "WORKFLOW_IN_USE", {
          used_in_bookings: filled,
        });
      }
    }

    // booking yang tahap terakhirnya belum selesai ikut selesai kalau tahap itu dihapus (semua tahap yang tersisa
    // sudah selesai -> COMPLETED). Hanya ke arah selesai: booking COMPLETED lain nggak dibuka lagi.
    const affected = await tx.workflowBooking.findMany({ where: { workflow_id: req.id }, select: { booking_id: true } });

    await tx.workflowBooking.deleteMany({ where: { workflow_id: req.id } });
    await tx.workflow.delete({ where: { id: req.id } });

    await syncBookingsCompletion(tx, affected.map((a) => a.booking_id), { reopen: false });
  });
}

export default {
  list,
  create,
  update,
  reorder,
  remove,
};
