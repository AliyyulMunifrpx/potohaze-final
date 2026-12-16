import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { invoiceNumber, bookingInvoiceNumber } from "../../lib/invoice-number.js";
import { remainingFields } from "../../lib/dp-status.js";
import { getInvoiceValidation, getBookingInvoiceValidation } from "../../validation/user/invoice-validation.js";

// Urutan sama dengan list payments, supaya "sebelum / sesudah" konsisten.
const paymentOrder = [{ payment_at: "asc" }, { payment_no: "asc" }];

const bookingSelect = {
  id: true,
  name: true,
  whatsapp: true,
  client_source: true,
  university_or_agency: true,
  package_name: true,
  package_price: true,
  total_price: true,
  dp_amount: true,
  number_of_people: true,
  session_type: true,
  start_at: true,
  end_at: true,
  location: true,
  additional_cost_booking: {
    orderBy: { created_at: "asc" },
    select: { name: true, price: true, note: true, additionalCost: { select: { name: true } } },
  },
  customer: { select: { email: true, instagram: true, address: true } },
  user: {
    select: {
      business_name: true,
      business: {
        select: { instagram: true, facebook: true, tiktok: true, whatsapp: true, address: true, google_link: true, logo_url: true },
      },
    },
  },
};

async function findBooking(user, id) {
  const booking = await prisma.booking.findFirst({ where: { id, user_id: user.id }, select: bookingSelect });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");
  return booking;
}

// Bagian yang sama di invoice booking dan kuitansi pembayaran: bisnis, klien, booking, item.
function parties(booking) {
  const b = booking.user.business ?? {};
  const c = booking.customer ?? {};
  return {
    business: {
      name: booking.user.business_name ?? null,
      logo_url: b.logo_url ?? null,
      instagram: b.instagram ?? null,
      facebook: b.facebook ?? null,
      tiktok: b.tiktok ?? null,
      whatsapp: b.whatsapp ?? null,
      address: b.address ?? null,
      google_link: b.google_link ?? null,
    },
    client: {
      name: booking.name,
      whatsapp: booking.whatsapp,
      client_source: booking.client_source,
      university_or_agency: booking.university_or_agency,
      email: c.email ?? null,
      instagram: c.instagram ?? null,
      address: c.address ?? null,
    },
    booking: {
      id: booking.id,
      session_type: booking.session_type,
      number_of_people: booking.number_of_people,
      start_at: booking.start_at,
      end_at: booking.end_at,
      location: booking.location,
    },
    items: [
      { kind: "PACKAGE", name: booking.package_name, price: booking.package_price, note: null },
      ...booking.additional_cost_booking.map((x) => ({
        kind: "ADDITIONAL_COST",
        name: x.additionalCost?.name ?? x.name,
        price: x.price,
        note: x.note,
      })),
    ],
  };
}

// Status tagihan, diturunkan dari sisa:
//   PAID     sisa <= 0 (dicek PERTAMA: booking senilai 0 nggak ada yang ditagih, jadi lunas)
//   UNPAID   belum ada uang masuk
//   PARTIAL  sudah ada yang masuk, masih ada sisa
export function invoiceStatus(paidTotal, remaining) {
  if (remaining <= 0) return "PAID";
  if (paidTotal <= 0) return "UNPAID";
  return "PARTIAL";
}

// Invoice untuk SATU BOOKING (tagihan ke klien). Bisa dibuka kapan saja, termasuk sebelum ada pembayaran,
// dan dihitung ulang setiap dibuka (nggak ada snapshot). Kuitansi per pembayaran ada di `get`.
async function getForBooking(user, params, now = new Date()) {
  const req = validate(getBookingInvoiceValidation, params);
  const booking = await findBooking(user, req.id);

  const payments = await prisma.payment.findMany({
    where: { booking_id: req.id },
    select: { id: true, payment_no: true, payment_at: true, paid: true, type: true, note: true },
    orderBy: paymentOrder,
  });

  const paidTotal = payments.reduce((sum, p) => sum + p.paid, 0);
  const dpPaid = payments.reduce((sum, p) => sum + (p.type === "DP" ? p.paid : 0), 0);
  const { remaining, remaining_dp, remaining_installment } = remainingFields(
    booking.total_price,
    booking.dp_amount,
    paidTotal,
    dpPaid,
  );

  return {
    invoice: {
      number: bookingInvoiceNumber(booking.id),
      status: invoiceStatus(paidTotal, remaining),
      generated_at: now,
    },
    timezone: userTimeZone(user, req.tz),
    ...parties(booking),
    payments,
    summary: {
      total_price: booking.total_price,
      dp_amount: booking.dp_amount,
      paid_total: paidTotal,
      remaining,
      remaining_dp,
      remaining_installment,
    },
  };
}

// Invoice untuk SATU pembayaran. Jenisnya ikut `payment.type`:
// DP -> invoice DP, INSTALLMENT -> invoice cicilan, FULL -> invoice lunas.
// Angka (sisa tagihan dst) dihitung sampai pembayaran ini, jadi invoice DP menunjukkan sisa setelah DP.
async function get(user, params) {
  const req = validate(getInvoiceValidation, params);

  const booking = await findBooking(user, req.id);

  const payments = await prisma.payment.findMany({
    where: { booking_id: req.id },
    select: { id: true, payment_no: true, payment_at: true, paid: true, type: true, note: true },
    orderBy: paymentOrder,
  });
  const index = payments.findIndex((p) => p.id === req.payment_id);
  if (index === -1) throw new ResponseError(404, "PAYMENT_NOT_FOUND");

  const payment = payments[index];
  const previous = payments.slice(0, index);
  const paidBefore = previous.reduce((sum, p) => sum + p.paid, 0);
  const paidTotal = paidBefore + payment.paid;
  const dpPaidTotal = [...previous, payment].reduce((sum, p) => sum + (p.type === "DP" ? p.paid : 0), 0);
  const { remaining, remaining_dp, remaining_installment } = remainingFields(
    booking.total_price,
    booking.dp_amount,
    paidTotal,
    dpPaidTotal,
  );

  return {
    invoice: {
      number: invoiceNumber(booking.id, payment.payment_no),
      type: payment.type,
      issued_at: payment.payment_at,
    },
    timezone: userTimeZone(user, req.tz),
    ...parties(booking),
    payment: {
      id: payment.id,
      payment_no: payment.payment_no,
      payment_at: payment.payment_at,
      paid: payment.paid,
      type: payment.type,
      note: payment.note,
    },
    previous_payments: previous.map((p) => ({
      payment_no: p.payment_no,
      payment_at: p.payment_at,
      paid: p.paid,
      type: p.type,
    })),
    summary: {
      total_price: booking.total_price,
      paid_before: paidBefore,
      paid: payment.paid,
      paid_total: paidTotal,
      remaining,
      remaining_dp,
      remaining_installment,
      is_paid_off: remaining <= 0,
    },
  };
}

export default { get, getForBooking };
