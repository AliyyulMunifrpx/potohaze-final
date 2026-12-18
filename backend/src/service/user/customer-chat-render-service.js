import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { RECEIVABLE_STATUSES } from "../../config/dashboard.js";
import {
  renderTemplate,
  rupiah,
  firstWord,
  shortDate,
} from "../../lib/chat-template-render.js";
import { renderCustomerChatValidation } from "../../validation/user/chat-template-validation.js";

// Mengisi template chat (jenis apa pun, biasanya PAYMENT_REMINDER) dengan data SATU klien: piutangnya dari semua booking.
// Placeholder angka bayar ({total}, {dibayar}, {sisa}, {info_sisa}, {status_bayar}) diisi dengan jumlah semua booking klien yang
// belum lunas. Placeholder khusus satu sesi ({paket}, {tanggal}, {jam}, {lokasi}, ...) nggak punya satu nilai untuk klien yang
// bookingnya banyak, jadi dibiarkan apa adanya dan dicatat di `missing`. Tidak menyimpan apa pun.
//
// Definisi piutang SAMA PERSIS dengan dashboard (`unpaid_clients`): booking milik user itu, status PENDING_DP /
// CONFIRMED / COMPLETED, sisa = total_price - jumlah semua pembayaran, hanya yang sisanya > 0.
// Angka `{piutang}` karena itu selalu sama dengan `receivable` klien itu di dashboard.
async function render(user, params) {
  const req = validate(renderCustomerChatValidation, params);
  const tz = userTimeZone(user, req.tz);

  const customer = await prisma.customer.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true, name: true, whatsapp: true },
  });
  if (!customer) throw new ResponseError(404, "CUSTOMER_NOT_FOUND");

  const template = await prisma.chatTemplate.findFirst({
    where: {
      id: req.template_id,
      OR: [{ user_id: user.id }, { user_id: null, is_active: true }],
    },
    select: { id: true, kind: true, name: true, body: true },
  });
  if (!template) throw new ResponseError(404, "CHAT_TEMPLATE_NOT_FOUND");
  const bookings = await prisma.booking.findMany({
    where: {
      user_id: user.id,
      customer_id: customer.id,
      status: { in: RECEIVABLE_STATUSES },
    },
    select: {
      id: true,
      session_type: true,
      package_name: true,
      start_at: true,
      total_price: true,
    },
    orderBy: [{ start_at: "asc" }, { id: "asc" }], // sesi terlama dulu: itu yang paling lama menunggak
  });

  const [paidRows, accounts] = await Promise.all([
    bookings.length
      ? prisma.payment.groupBy({
          by: ["booking_id"],
          where: { booking_id: { in: bookings.map((b) => b.id) } },
          _sum: { paid: true },
        })
      : [],
    prisma.bankAccount.findMany({
      where: { user_id: user.id },
      select: { bank_name: true, account_number: true, account_name: true },
      orderBy: [{ sort_order: "asc" }, { created_at: "asc" }],
    }),
  ]);
  const paidMap = new Map(
    paidRows.map((r) => [r.booking_id, r._sum.paid ?? 0]),
  );

  const unpaid = [];
  for (const b of bookings) {
    const remaining = b.total_price - (paidMap.get(b.id) ?? 0);
    if (remaining > 0)
      unpaid.push({ ...b, remaining, paid: paidMap.get(b.id) ?? 0 });
  }
  // Tidak ada piutang (mis. baru saja dilunasi): jangan hasilkan pesan tagihan "Rp0" ke klien.
  if (unpaid.length === 0) throw new ResponseError(409, "NO_RECEIVABLE");

  const total = unpaid.reduce((s, b) => s + b.remaining, 0);
  // Angka bayar level klien = jumlah dari booking yang BELUM LUNAS saja (booking lunas nggak ikut), jadi tiga angka ini
  // selalu konsisten: total_tagihan - dibayar = sisa = piutang. Supaya template pengingat pelunasan yang sudah ada
  // ({total}, {dibayar}, {sisa}, {info_sisa}, {status_bayar}) langsung terisi di sini.
  const grossTotal = unpaid.reduce((s, b) => s + b.total_price, 0);
  const paidTotal = unpaid.reduce((s, b) => s + b.paid, 0);
  const values = {
    nama: customer.name,
    panggilan: firstWord(customer.name),
    piutang: rupiah(total),
    jumlah_booking: String(unpaid.length),
    total: rupiah(grossTotal),
    dibayar: rupiah(paidTotal),
    sisa: rupiah(total),
    info_sisa: `Sisa pembayaran ${rupiah(total)}`,
    status_bayar: paidTotal <= 0 ? "Belum bayar" : "Belum lunas",
    rincian: unpaid
      .map(
        (b) =>
          `• ${b.session_type || b.package_name || "Sesi"}, ${shortDate(b.start_at, tz)} — sisa ${rupiah(b.remaining)}`,
      )
      .join("\n"),
    rekening: accounts.length
      ? accounts
          .map(
            (a) => `${a.bank_name} ${a.account_number} a.n. ${a.account_name}`,
          )
          .join("\n")
      : null,
  };

  const { text, missing } = renderTemplate(template.body, values);
  return {
    template: { id: template.id, name: template.name, kind: template.kind },
    customer: {
      id: customer.id,
      name: customer.name,
      whatsapp: customer.whatsapp,
    },
    text,
    missing,
    receivable: { total, booking_count: unpaid.length },
    timezone: tz,
  };
}

export default { render };
