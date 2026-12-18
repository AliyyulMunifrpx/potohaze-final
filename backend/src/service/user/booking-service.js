import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { assertQuota } from "../../lib/plan-access.js";
import { MAX_INT, recalcTotal } from "../../lib/booking-total.js";
import { hasProAccess } from "../../lib/pro-access.js";
import { resolveCustomerForBooking } from "../../lib/customer-resolve.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import { dpFields, remainingFields } from "../../lib/dp-status.js";
import { profitFields } from "../../lib/modal-profit.js";
import { prepareBookingModalItems } from "../../lib/modal-items.js";
import { prepareBookingChecklistItems } from "../../lib/checklist-items.js";
import { syncBookingsCompletion } from "../../lib/booking-completion.js";
import { localDate, localMidnight, shiftLocalDate } from "../../lib/zoned-time.js";
import {
  createBookingValidation,
  updateBookingValidation,
  bookingIdValidation,
  listBookingsValidation,
} from "../../validation/user/booking-validation.js";

// Kolom daftar booking: sengaja ramping (detail lengkap ada di GET /bookings/:id).
const listSelect = {
  id: true,
  name: true,
  status: true,
  start_at: true,
  end_at: true,
  location: true,
  total_price: true,
};

const detailSelect = {
  id: true,
  customer_id: true,
  name: true,
  whatsapp: true,
  client_source: true,
  status: true,
  package_id: true,
  package_name: true,
  package_price: true,
  total_price: true,
  dp_amount: true,
  number_of_people: true,
  session_type: true,
  university_or_agency: true,
  start_at: true,
  end_at: true,
  location: true,
  photographer_name: true,
  editor_name: true,
  note: true,
  deadline: true,
  created_at: true,
  updated_at: true,
  additional_cost_booking: {
    orderBy: { created_at: "asc" },
    select: {
      id: true,
      additional_cost_id: true,
      name: true, // snapshot: nama saat biaya dicatat di booking ini (tidak ikut berubah kalau template diganti nama / dihapus)
      price: true,
      note: true,
    },
  },
};

function toDetail({ additional_cost_booking, ...booking }, paid, dpPaid = 0, totalModal = 0) {
  return {
    ...booking,
    additional_costs: additional_cost_booking.map((c) => ({
      id: c.id,
      additional_cost_id: c.additional_cost_id, // null = biaya custom, ATAU template-nya sudah dihapus (sama saja: tinggal baris di booking ini)
      is_custom: c.additional_cost_id === null,
      name: c.name,
      price: c.price,
      note: c.note,
    })),
    paid,
    ...remainingFields(booking.total_price, booking.dp_amount, paid, dpPaid), // remaining, remaining_dp, remaining_installment
    ...dpFields(booking.dp_amount, dpPaid),
    ...profitFields(booking.total_price, totalModal), // total_modal, profit (daftar modal: /bookings/:id/modal)
  };
}

async function findActivePackage(userId, packageId) {
  const pkg = await prisma.bookingPackage.findFirst({
    where: { id: packageId, user_id: userId },
  });
  if (!pkg) throw new ResponseError(404, "PACKAGE_NOT_FOUND");
  if (!pkg.is_active) throw new ResponseError(400, "PACKAGE_INACTIVE");
  return pkg;
}

// dipakai juga oleh service biaya tambahan booking
async function detail(user, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: detailSelect,
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");

  // total dibayar + DP yang sudah dibayar (hanya pembayaran bertipe DP), dan total modal
  const [byType, modal] = await Promise.all([
    prisma.payment.groupBy({ by: ["type"], where: { booking_id: id }, _sum: { paid: true } }),
    prisma.bookingModalItem.aggregate({ where: { booking_id: id }, _sum: { amount: true } }),
  ]);
  const paid = byType.reduce((sum, r) => sum + (r._sum.paid ?? 0), 0);
  const dpPaid = byType.find((r) => r.type === "DP")?._sum.paid ?? 0;
  return toDetail(booking, paid, dpPaid, modal._sum.amount ?? 0);
}

// `hooks.inTransaction(tx, created)` (opsional) berjalan DI DALAM transaksi yang membuat booking: kalau melempar error,
// booking ikut dibatalkan. Dipakai "terima permintaan booking" supaya booking dan penandaan permintaan satu kesatuan.
async function create(user, params, { inTransaction } = {}) {
  const req = validate(createBookingValidation, params);

  // deadline harus SETELAH end_at (deadline == end_at juga ditolak)
  if (req.deadline <= req.end_at) {
    throw new ResponseError(400, "INVALID_DEADLINE", { end_at: req.end_at, deadline: req.deadline });
  }

  // Kuota booking: semua booking selain CANCELLED (INQUIRY ikut dihitung). Booking yang dibatalkan atau
  // dihapus mengosongkan kuota. Booking yang dibuat langsung berstatus CANCELLED nggak memakai kuota.
  if ((req.status ?? "INQUIRY") !== "CANCELLED") {
    const active = await prisma.booking.count({ where: { user_id: user.id, status: { not: "CANCELLED" } } });
    assertQuota(user, "booking", active);
  }

  const pkg = await findActivePackage(user.id, req.package_id);

  const costs = req.additional_costs ?? [];
  // biaya custom (`name`, tanpa jenis dari master) hanya untuk trial / PRO
  if (costs.some((c) => c.name !== undefined) && !hasProAccess(user)) {
    throw new ResponseError(403, "PRO_REQUIRED");
  }
  const costIds = costs.filter((c) => c.name === undefined).map((c) => c.additional_cost_id);
  if (new Set(costIds).size !== costIds.length) {
    throw new ResponseError(400, "DUPLICATE_ADDITIONAL_COST");
  }
  // nama template disalin ke baris booking (snapshot), jadi ikut dibaca di sini
  const templateNames = new Map();
  if (costIds.length > 0) {
    const found = await prisma.additionalCost.findMany({
      where: { id: { in: costIds }, user_id: user.id },
      select: { id: true, name: true },
    });
    if (found.length !== costIds.length) {
      throw new ResponseError(404, "ADDITIONAL_COST_NOT_FOUND");
    }
    for (const t of found) templateNames.set(t.id, t.name);
  }

  const total = pkg.price + costs.reduce((sum, c) => sum + c.price, 0);
  if (total > MAX_INT) throw new ResponseError(400, "TOTAL_PRICE_TOO_LARGE");
  if (req.dp_amount != null && req.dp_amount > total) throw new ResponseError(400, "DP_EXCEEDS_TOTAL", { total_price: total });

  // workflow milik user otomatis dibuatkan per booking (deadline kosong)
  const workflows = await prisma.workflow.findMany({
    where: { user_id: user.id },
    select: { id: true, order: true },
  });

  // checklist booking = semua item template milik user + `checklist_items` tambahan dari client (kalau ada).
  // Dicek (termasuk kuota plan) SEBELUM transaksi, jadi kalau ditolak nggak ada yang terbentuk.
  const checklistTemplate = await prisma.checklistTemplateItem.findMany({
    where: { user_id: user.id },
    select: { title: true },
    orderBy: { order: "asc" },
  });
  const checklistItems = prepareBookingChecklistItems(user, req.checklist_items, checklistTemplate);

  // modal booking: `modal_items` dari client kalau dikirim, kalau nggak template milik user disalin (nominal
  // default). Dicek (termasuk kuota plan) SEBELUM transaksi, jadi kalau ditolak nggak ada yang terbentuk.
  const modalTemplate = await prisma.modalTemplateItem.findMany({
    where: { user_id: user.id },
    select: { name: true, amount: true },
    orderBy: { order: "asc" },
  });
  const modalItems = prepareBookingModalItems(user, req.modal_items, modalTemplate);
  // Booking + data klien dibuat dalam satu transaksi: kalau salah satu gagal, dua-duanya batal.
  const created = await prisma.$transaction(async (tx) => {
    const c = await resolveCustomerForBooking(tx, user, req);

    const booking = await tx.booking.create({
      data: {
        user_id: user.id,
        customer_id: c.customer_id,
        name: c.name,
        whatsapp: c.whatsapp,
        client_source: c.client_source,
        status: req.status ?? "INQUIRY",
        package_id: pkg.id,
        package_name: pkg.name,
        package_price: pkg.price,
        total_price: total,
        dp_amount: req.dp_amount ?? null,
        number_of_people: req.number_of_people,
        session_type: req.session_type,
        university_or_agency: req.university_or_agency,
        start_at: req.start_at,
        end_at: req.end_at,
        location: req.location,
        photographer_name: req.photographer_name,
        editor_name: req.editor_name,
        note: req.note || null,
        deadline: req.deadline,
        additional_cost_booking: {
          create: costs.map((c) => ({
            additional_cost_id: c.additional_cost_id ?? null,
            name: c.name ?? templateNames.get(c.additional_cost_id), // selalu terisi
            price: c.price,
            note: c.note || null,
          })),
        },
        workflow_booking: {
          create: workflows.map((w) => ({ workflow_id: w.id, order: w.order })), // urutan template disalin; booking ini bisa mengubahnya sendiri
        },
        checklist_item: {
          create: checklistItems,
        },
        modal_item: {
          create: modalItems,
        },
      },
      select: { id: true, customer_id: true },
    });
    if (inTransaction) await inTransaction(tx, booking);
    return booking;
  });

  return detail(user, created.id);
}

// Daftar booking + metrics.
//
// metrics = angka untuk SEMUA booking milik user (nggak ikut filter / halaman):
//   total   semua booking, semua status
//   today   sesi (start_at) jatuh hari ini menurut zona waktu user, tanpa yang CANCELLED
//   paid    lunas: total pembayaran >= total_price, tanpa yang CANCELLED
//   unpaid  belum lunas: total pembayaran < total_price (termasuk yang baru DP), tanpa yang CANCELLED
//
// payment_status per baris: "PAID" | "UNPAID" (aturan yang sama dengan paid / unpaid di atas).
async function list(user, params) {
  const req = validate(listBookingsValidation, params);

  const tz = userTimeZone(user, req.tz);
  const today = localDate(new Date(), tz);
  const dayStart = localMidnight(today, tz);
  const dayEnd = localMidnight(shiftLocalDate(today, 1), tz);

  const where = {
    user_id: user.id,
    ...(req.status && { status: req.status }),
    ...((req.from || req.to) && {
      start_at: {
        ...(req.from && { gte: req.from }),
        ...(req.to && { lte: req.to }),
      },
    }),
    ...(req.search && {
      OR: [
        { name: { contains: req.search, mode: "insensitive" } },
        { location: { contains: req.search, mode: "insensitive" } },
      ],
    }),
  };

  const [rows, filteredTotal, allTotal, todayCount, payCounts] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      select: listSelect,
      orderBy: [{ start_at: req.order }, { id: "desc" }],
      skip: (req.page - 1) * req.limit,
      take: req.limit,
    }),
    prisma.booking.count({ where }),
    prisma.booking.count({ where: { user_id: user.id } }),
    prisma.booking.count({
      where: {
        user_id: user.id,
        status: { not: "CANCELLED" },
        start_at: { gte: dayStart, lt: dayEnd },
      },
    }),
    // lunas / belum lunas: bandingkan jumlah pembayaran dengan total_price di database,
    // jadi nggak perlu menarik semua booking ke server.
    prisma.$queryRaw`
      SELECT
        (COUNT(*) FILTER (WHERE COALESCE(p.paid, 0) >= b.total_price))::int AS paid,
        (COUNT(*) FILTER (WHERE COALESCE(p.paid, 0) <  b.total_price))::int AS unpaid
      FROM "booking" b
      LEFT JOIN LATERAL (
        SELECT SUM(pay.paid) AS paid FROM "payment" pay WHERE pay.booking_id = b.id
      ) p ON true
      WHERE b.user_id = ${user.id} AND b.status <> 'CANCELLED'
    `,
  ]);

  const ids = rows.map((r) => r.id);
  const [sums, modalSums] = rows.length
    ? await Promise.all([
        prisma.payment.groupBy({ by: ["booking_id"], where: { booking_id: { in: ids } }, _sum: { paid: true } }),
        prisma.bookingModalItem.groupBy({ by: ["booking_id"], where: { booking_id: { in: ids } }, _sum: { amount: true } }),
      ])
    : [[], []];
  const paidMap = new Map(sums.map((s) => [s.booking_id, s._sum.paid ?? 0]));
  const modalMap = new Map(modalSums.map((s) => [s.booking_id, s._sum.amount ?? 0]));

  const pay = payCounts[0] ?? {};

  return {
    metrics: {
      total: allTotal,
      today: todayCount,
      paid: Number(pay.paid ?? 0),
      unpaid: Number(pay.unpaid ?? 0),
    },
    data: rows.map((r) => ({
      ...r,
      payment_status: (paidMap.get(r.id) ?? 0) >= r.total_price ? "PAID" : "UNPAID",
      ...profitFields(r.total_price, modalMap.get(r.id)),
    })),
    paging: {
      page: req.page,
      limit: req.limit,
      total: filteredTotal,
      total_pages: Math.ceil(filteredTotal / req.limit),
    },
  };
}

async function getById(user, params) {
  const req = validate(bookingIdValidation, params);
  return detail(user, req.id);
}

async function update(user, params) {
  const req = validate(updateBookingValidation, params);
  const { id, package_id, ...fields } = req;

  const existing = await prisma.booking.findFirst({
    where: { id, user_id: user.id },
    select: {
      start_at: true,
      end_at: true,
      deadline: true,
      package_id: true,
      status: true,
      customer_id: true,
      customer: { select: { name: true } },
    },
  });
  if (!existing) throw new ResponseError(404, "BOOKING_NOT_FOUND");

  // Booking yang punya klien: nama selalu nama klien (ubah lewat data klien).
  if (fields.name !== undefined && existing.customer_id) {
    throw new ResponseError(400, "BOOKING_NAME_FORBIDDEN", {
      customer_id: existing.customer_id,
      customer_name: existing.customer?.name ?? null,
    });
  }

  const start = fields.start_at ?? existing.start_at;
  const end = fields.end_at ?? existing.end_at;
  if (end <= start) throw new ResponseError(400, "INVALID_TIME_RANGE");

  // deadline harus setelah end_at. Hanya dicek kalau deadline atau end_at ikut diubah, jadi booking lama
  // yang deadline-nya sudah telanjur sebelum end_at tetap bisa diedit field lain.
  if (fields.deadline !== undefined || fields.end_at !== undefined) {
    const deadline = fields.deadline ?? existing.deadline;
    if (deadline <= end) throw new ResponseError(400, "INVALID_DEADLINE", { end_at: end, deadline });
  }

  // Membatalkan booking mengosongkan kuota; mengaktifkan lagi booking CANCELLED memakai kuota lagi.
  if (existing.status === "CANCELLED" && fields.status !== undefined && fields.status !== "CANCELLED") {
    const active = await prisma.booking.count({ where: { user_id: user.id, status: { not: "CANCELLED" } } });
    assertQuota(user, "booking", active);
  }

  if (fields.note !== undefined) fields.note = fields.note || null;

  // ganti paket -> snapshot nama & harga baru, total dihitung ulang
  let packageChanged = false;
  if (package_id !== undefined && package_id !== existing.package_id) {
    const pkg = await findActivePackage(user.id, package_id);
    fields.package_id = pkg.id;
    fields.package_name = pkg.name;
    fields.package_price = pkg.price;
    packageChanged = true;
  }

  await prisma.$transaction(async (tx) => {
    // dp_amount = batas DP yang boleh dibayar: nggak boleh diubah ke bawah DP yang sudah dibayar (null dihitung 0)
    if (fields.dp_amount !== undefined) {
      const dp = await tx.payment.aggregate({ where: { booking_id: id, type: "DP" }, _sum: { paid: true } });
      const dpPaid = dp._sum.paid ?? 0;
      if ((fields.dp_amount ?? 0) < dpPaid) throw new ResponseError(400, "DP_BELOW_PAID", { dp_paid: dpPaid });
    }

    await tx.booking.update({ where: { id }, data: fields });
    if (packageChanged) await recalcTotal(tx, id);

    // status diubah manual jadi PENDING_DP / CONFIRMED padahal semua tahapnya sudah selesai -> langsung COMPLETED
    // (aturan yang sama dengan penyelesaian tahap). Status yang kamu pilih sendiri nggak pernah dibuka lagi di sini.
    if (fields.status !== undefined) await syncBookingsCompletion(tx, [id], { reopen: false });

    // DP yang diminta tidak boleh melebihi total (dicek setelah total dihitung ulang)
    if (fields.dp_amount != null || packageChanged) {
      const now = await tx.booking.findUnique({ where: { id }, select: { dp_amount: true, total_price: true } });
      if (now.dp_amount != null && now.dp_amount > now.total_price) {
        throw new ResponseError(400, "DP_EXCEEDS_TOTAL", { total_price: now.total_price });
      }
    }

    // jatah cicilan = total - dp_amount; dp_amount baru nggak boleh membuat cicilan / pelunasan yang sudah dibayar kelebihan
    if (fields.dp_amount != null) {
      const now = await tx.booking.findUnique({ where: { id }, select: { total_price: true } });
      const inst = await tx.payment.aggregate({ where: { booking_id: id, type: { not: "DP" } }, _sum: { paid: true } });
      const installPaid = inst._sum.paid ?? 0;
      if (now.total_price - fields.dp_amount < installPaid) {
        throw new ResponseError(400, "DP_AMOUNT_TOO_HIGH", {
          max_dp_amount: Math.max(0, now.total_price - installPaid),
          installment_paid: installPaid,
        });
      }
    }
  });

  return detail(user, id);
}

// Booking yang sudah punya pembayaran nggak boleh dihapus (catatan keuangan),
// ubah status jadi CANCELLED saja.
async function remove(user, params) {
  const req = validate(bookingIdValidation, params);

  const booking = await prisma.booking.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true },
  });
  if (!booking) throw new ResponseError(404, "BOOKING_NOT_FOUND");

  const payments = await prisma.payment.count({ where: { booking_id: req.id } });
  if (payments > 0) throw new ResponseError(409, "BOOKING_HAS_PAYMENTS");

  await prisma.booking.delete({ where: { id: req.id } });
}

export default {
  create,
  list,
  getById,
  update,
  remove,
  detail,
};
