import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { invoiceNumber } from "../../lib/invoice-number.js";
import { dpFields } from "../../lib/dp-status.js";
import {
  renderTemplate, rupiah, firstWord, longDate, shortDate, timeRange, clockWithZone,
  daysUntil, relativeDays, INVOICE_TITLES, paymentLabel,
} from "../../lib/chat-template-render.js";
import { renderChatValidation } from "../../validation/user/chat-template-validation.js";

const bookingSelect = {
  id: true,
  name: true,
  package_name: true,
  session_type: true,
  university_or_agency: true,
  start_at: true,
  end_at: true,
  location: true,
  number_of_people: true,
  total_price: true,
  dp_amount: true,
  gallery: { select: { drive_url: true } },
};

// Urutan sama dengan daftar payment / invoice.
const paymentOrder = [{ payment_at: "asc" }, { payment_no: "asc" }];

// Mengisi template dengan data booking. Tidak menyimpan apa pun.
//
// Angka bayar ({dibayar}, {sisa}, {status_bayar}, {info_sisa}, {dp}) = kondisi booking SAAT INI (semua pembayaran).
// Placeholder nota ({no_nota}, {judul_nota}, {label_bayar}, {catatan_nota}, {jam_nota}) diambil dari satu
// pembayaran: `payment_id` kalau dikirim, kalau tidak pembayaran terakhir. Belum ada pembayaran -> `missing`.
async function render(user, params, now = new Date()) {
  const req = validate(renderChatValidation, params);
  const tz = userTimeZone(user, req.tz);

  const booking = await prisma.booking.findFirst({ where: { id: req.id, user_id: user.id }, select: bookingSelect });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");

  const template = await prisma.chatTemplate.findFirst({
    where: { id: req.template_id, OR: [{ user_id: user.id }, { user_id: null, is_active: true }] },
    select: { id: true, kind: true, name: true, body: true },
  });
  if (!template) throw new ResponseError(404, "CHAT_TEMPLATE_NOT_FOUND");

  const [payments, accounts] = await Promise.all([
    prisma.payment.findMany({
      where: { booking_id: booking.id },
      select: { id: true, payment_no: true, payment_at: true, paid: true, type: true, note: true },
      orderBy: paymentOrder,
    }),
    prisma.bankAccount.findMany({
      where: { user_id: user.id },
      select: { bank_name: true, account_number: true, account_name: true },
      orderBy: [{ sort_order: "asc" }, { created_at: "asc" }],
    }),
  ]);

  let target = payments[payments.length - 1];
  if (req.payment_id) {
    target = payments.find((p) => p.id === req.payment_id);
    if (!target) throw new ResponseError(404, "PAYMENT_NOT_FOUND");
  }

  const paid = payments.reduce((s, p) => s + p.paid, 0);
  const remaining = booking.total_price - paid;
  const dpPaid = payments.filter((p) => p.type === "DP").reduce((s, p) => s + p.paid, 0);
  const dp = dpFields(booking.dp_amount, dpPaid);

  let installmentNo = 0;
  if (target) installmentNo = payments.slice(0, payments.indexOf(target) + 1).filter((p) => p.type === "INSTALLMENT").length;

  const values = {
    nama: booking.name,
    panggilan: firstWord(booking.name),
    paket: booking.package_name,
    jenis_sesi: booking.session_type,
    universitas: booking.university_or_agency,
    tanggal: longDate(booking.start_at, tz),
    tanggal_pendek: shortDate(booking.start_at, tz),
    jam: timeRange(booking.start_at, booking.end_at, tz),
    lokasi: booking.location,
    jumlah_orang: String(booking.number_of_people),
    hari_lagi: relativeDays(daysUntil(booking.start_at, now, tz)),
    total: rupiah(booking.total_price),
    dp: dp.dp_remaining === null ? null : rupiah(dp.dp_remaining),
    dibayar: rupiah(paid),
    sisa: rupiah(Math.max(0, remaining)),
    info_sisa: remaining > 0 ? `Sisa pembayaran ${rupiah(remaining)}` : "Pembayaran sudah lunas",
    status_bayar: paid <= 0 ? "Belum bayar" : remaining <= 0 ? "Lunas" : "Belum lunas",
    rekening: accounts.length ? accounts.map((a) => `${a.bank_name} ${a.account_number} a.n. ${a.account_name}`).join("\n") : null,
    link_drive: booking.gallery?.drive_url ?? null,
    no_nota: target ? invoiceNumber(booking.id, target.payment_no) : null,
    judul_nota: target ? INVOICE_TITLES[target.type] : null,
    label_bayar: target ? paymentLabel(target.type, installmentNo) : null,
    catatan_nota: target ? (target.note ?? "") : null,
    jam_nota: target ? clockWithZone(target.payment_at, tz) : null,
  };

  const { text, missing } = renderTemplate(template.body, values);
  return {
    template: { id: template.id, name: template.name, kind: template.kind },
    text,
    missing,
    payment_id: target?.id ?? null,
    timezone: tz,
    dp,
  };
}

export default { render };
