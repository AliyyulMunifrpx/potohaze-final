import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { remainingFields } from "../../lib/dp-status.js";
import {
  listPaymentsValidation,
  createPaymentValidation,
  updatePaymentValidation,
  removePaymentValidation,
} from "../../validation/user/booking-payment-validation.js";

const paymentSelect = {
  id: true,
  payment_no: true,
  payment_at: true,
  paid: true,
  type: true,
  note: true,
};

// `db` = prisma atau tx. Booking harus milik user ini.
async function findBooking(db, user, id) {
  const booking = await db.booking.findFirst({
    where: { id, user_id: user.id },
    select: { id: true, total_price: true, dp_amount: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return booking;
}

// total semua pembayaran + total yang bertipe DP
async function sumPaidByType(db, bookingId) {
  const rows = await db.payment.groupBy({
    by: ["type"],
    where: { booking_id: bookingId },
    _sum: { paid: true },
  });
  return {
    paid: rows.reduce((sum, r) => sum + (r._sum.paid ?? 0), 0),
    dpPaid: rows.find((r) => r.type === "DP")?._sum.paid ?? 0,
  };
}

// Ringkasan: total_price, paid, dan sisa tagihan dalam 3 angka (lihat lib/remaining.js).
function summaryOf(booking, paid, dpPaid) {
  return {
    total_price: booking.total_price,
    paid,
    ...remainingFields(booking.total_price, booking.dp_amount, paid, dpPaid),
  };
}

async function buildSummary(db, booking) {
  const { paid, dpPaid } = await sumPaidByType(db, booking.id);
  return summaryOf(booking, paid, dpPaid);
}

// Jatah cicilan = total_price - dp_amount (dp_amount kosong dihitung 0). Pembayaran non-DP (INSTALLMENT / FULL)
// nggak boleh melewati jatah ini, jadi sisa DP selalu masih muat di sisa total.
// `installOthers` = total pembayaran non-DP tanpa pembayaran yang sedang dibuat / diubah.
function assertInstallmentWithinLimit(booking, installOthers, installAfter) {
  const limit = booking.total_price - (booking.dp_amount ?? 0);
  if (installAfter > limit) {
    throw new ResponseError(400, "INSTALLMENT_EXCEEDS_LIMIT", {
      installment_limit: limit,
      installment_paid: installOthers,
      remaining_installment: Math.max(0, limit - installOthers),
    });
  }
}

// dp_amount di booking = batas total pembayaran bertipe DP. `dpAfter` = total DP kalau pembayaran ini jadi disimpan,
// `dpOthers` = total DP tanpa pembayaran yang sedang dibuat / diubah.
function assertDpWithinLimit(booking, dpOthers, dpAfter) {
  if (booking.dp_amount == null) throw new ResponseError(400, "DP_AMOUNT_NOT_SET");
  if (dpAfter > booking.dp_amount) {
    throw new ResponseError(400, "DP_EXCEEDS_LIMIT", {
      dp_amount: booking.dp_amount,
      dp_paid: dpOthers,
      remaining_dp: Math.max(0, booking.dp_amount - dpOthers),
    });
  }
}

// "001", "002", ... per booking. Nomor payment yang dihapus nggak dipakai ulang
// kecuali yang terakhir.
async function nextPaymentNo(db, bookingId) {
  const rows = await db.payment.findMany({
    where: { booking_id: bookingId },
    select: { payment_no: true },
  });
  const max = rows.reduce(
    (m, r) => Math.max(m, parseInt(r.payment_no, 10) || 0),
    0,
  );
  return String(max + 1).padStart(3, "0");
}

async function list(user, params) {
  const req = validate(listPaymentsValidation, params);
  const booking = await findBooking(prisma, user, req.id);

  const [payments, summary] = await Promise.all([
    prisma.payment.findMany({
      where: { booking_id: booking.id },
      select: paymentSelect,
      orderBy: [{ payment_at: "asc" }, { payment_no: "asc" }],
    }),
    buildSummary(prisma, booking),
  ]);

  return { payments, summary };
}

async function create(user, params) {
  const req = validate(createPaymentValidation, params);

  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const booking = await findBooking(tx, user, req.id);
        const { paid: paidSoFar, dpPaid } = await sumPaidByType(tx, booking.id);
        const remaining = booking.total_price - paidSoFar;

        // DP nggak boleh melebihi dp_amount; cicilan / pelunasan nggak boleh melebihi total - dp_amount
        if (req.type === "DP") assertDpWithinLimit(booking, dpPaid, dpPaid + req.paid);
        else assertInstallmentWithinLimit(booking, paidSoFar - dpPaid, paidSoFar - dpPaid + req.paid);

        // pengaman terakhir: nggak boleh bayar lebih dari sisa tagihan
        if (req.paid > remaining) {
          throw new ResponseError(400, "PAYMENT_EXCEEDS_REMAINING", {
            remaining: Math.max(0, remaining),
          });
        }

        const payment = await tx.payment.create({
          data: {
            booking_id: booking.id,
            payment_no: await nextPaymentNo(tx, booking.id),
            payment_at: req.payment_at ?? new Date(),
            paid: req.paid,
            type: req.type,
            note: req.note || null,
          },
          select: paymentSelect,
        });

        return {
          payment,
          summary: summaryOf(booking, paidSoFar + req.paid, dpPaid + (req.type === "DP" ? req.paid : 0)),
        };
      });
    } catch (e) {
      // dua pembayaran masuk bersamaan dapat nomor sama (unique booking_id + payment_no) -> ulang
      if (e?.code === "P2002" && attempt < 3) continue;
      throw e;
    }
  }
}

async function update(user, params) {
  const req = validate(updatePaymentValidation, params);
  const { id, payment_id, ...fields } = req;

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, id);

    const payment = await tx.payment.findFirst({
      where: { id: payment_id, booking_id: id },
      select: { paid: true, type: true },
    });
    if (!payment) throw new ResponseError(404, "PAYMENT_NOT_FOUND");

    // cuma dicek kalau nominal atau tipenya yang diubah (ubah catatan / tanggal nggak kena cek, jadi
    // pembayaran lama yang sudah melebihi batas tetap bisa diedit catatannya)
    if (fields.paid !== undefined || fields.type !== undefined) {
      const totals = await sumPaidByType(tx, id);
      const newPaid = fields.paid ?? payment.paid;
      const newType = fields.type ?? payment.type;

      // DP <= dp_amount; cicilan / pelunasan <= total - dp_amount
      if (newType === "DP") {
        const dpOthers = totals.dpPaid - (payment.type === "DP" ? payment.paid : 0);
        assertDpWithinLimit(booking, dpOthers, dpOthers + newPaid);
      } else {
        const installOthers = totals.paid - totals.dpPaid - (payment.type !== "DP" ? payment.paid : 0);
        assertInstallmentWithinLimit(booking, installOthers, installOthers + newPaid);
      }

      // pengaman terakhir: total pembayaran nggak boleh melebihi total_price
      const others = totals.paid - payment.paid;
      if (fields.paid !== undefined && others + newPaid > booking.total_price) {
        throw new ResponseError(400, "PAYMENT_EXCEEDS_REMAINING", {
          remaining: Math.max(0, booking.total_price - others),
        });
      }
    }

    if (fields.note !== undefined) fields.note = fields.note || null;

    const updated = await tx.payment.update({
      where: { id: payment_id },
      data: fields,
      select: paymentSelect,
    });

    return { payment: updated, summary: await buildSummary(tx, booking) };
  });
}

async function remove(user, params) {
  const req = validate(removePaymentValidation, params);

  return prisma.$transaction(async (tx) => {
    const booking = await findBooking(tx, user, req.id);

    const payment = await tx.payment.findFirst({
      where: { id: req.payment_id, booking_id: req.id },
      select: { id: true },
    });
    if (!payment) throw new ResponseError(404, "PAYMENT_NOT_FOUND");

    await tx.payment.delete({ where: { id: payment.id } });

    return { summary: await buildSummary(tx, booking) };
  });
}

export default {
  list,
  create,
  update,
  remove,
};
