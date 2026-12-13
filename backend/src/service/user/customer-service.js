import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { assertQuota } from "../../lib/plan-access.js";
import { emptyToNull } from "../../lib/normalize.js";
import { normalizePhone } from "../../lib/customer-normalize.js";
import { userTimeZone } from "../../lib/user-timezone.js";
import {
  localDate,
  localMidnight,
  nextMonthFirst,
} from "../../lib/zoned-time.js";
import {
  MAX_CUSTOMERS_PER_USER,
  CUSTOMER_DETAIL_BOOKINGS,
} from "../../config/customer.js";
import {
  createCustomerValidation,
  updateCustomerValidation,
  customerIdValidation,
  deleteCustomerValidation,
  listCustomersValidation,
} from "../../validation/user/customer-validation.js";

const baseSelect = {
  id: true,
  name: true,
  whatsapp: true,
  email: true,
  instagram: true,
  address: true,
  source: true,
  organization: true,
  note: true,
  created_at: true,
  updated_at: true,
};

const listSelect = {
  id: true,
  name: true,
  whatsapp: true,
  email: true,
  instagram: true,
  source: true,
  organization: true,
  created_at: true,
};

const OPTIONAL = [
  "whatsapp",
  "email",
  "instagram",
  "address",
  "source",
  "organization",
  "note",
];
const clean = (fields) => {
  const out = { ...fields };
  for (const k of OPTIONAL) if (k in out) out[k] = emptyToNull(out[k]);
  return out;
};

const isUniqueViolation = (e) => e?.code === "P2002";

async function assertWhatsappFree(userId, whatsapp, exceptId) {
  if (!whatsapp) return;
  const dupe = await prisma.customer.findFirst({
    where: {
      user_id: userId,
      whatsapp,
      ...(exceptId && { id: { not: exceptId } }),
    },
    select: { id: true, name: true },
  });
  if (dupe) {
    throw new ResponseError(409, "CUSTOMER_WHATSAPP_EXISTS", {
      customer_id: dupe.id,
      name: dupe.name,
    });
  }
}

async function detail(user, id) {
  const customer = await prisma.customer.findFirst({
    where: { id, user_id: user.id },
    select: baseSelect,
  });
  if (!customer) throw new ResponseError(404, "CUSTOMER_NOT_FOUND");

  const mine = { customer_id: id, user_id: user.id };
  const [agg, billed, paid, bookings] = await Promise.all([
    prisma.booking.aggregate({
      where: mine,
      _count: { _all: true },
      _min: { created_at: true }, // pertama / terakhir = kapan booking DIBUAT, bukan tanggal sesinya
      _max: { created_at: true },
    }),
    prisma.booking.aggregate({
      where: { ...mine, status: { not: "CANCELLED" } },
      _sum: { total_price: true },
    }),
    prisma.payment.aggregate({
      where: { booking: mine },
      _sum: { paid: true },
    }),
    prisma.booking.findMany({
      where: mine,
      select: {
        id: true,
        status: true,
        session_type: true,
        package_name: true,
        start_at: true,
        created_at: true,
        total_price: true,
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }], // yang terakhir dibuat dulu
      take: CUSTOMER_DETAIL_BOOKINGS,
    }),
  ]);

  return {
    ...customer,
    stats: {
      booking_count: agg._count._all,
      first_booking_at: agg._min.created_at, // kapan booking pertama dibuat
      last_booking_at: agg._max.created_at, // kapan booking terakhir dibuat
      total_billed: billed._sum.total_price ?? 0, // tanpa booking CANCELLED
      total_paid: paid._sum.paid ?? 0,
    },
    bookings, // terbaru dulu, maks CUSTOMER_DETAIL_BOOKINGS
  };
}

async function create(user, params) {
  const req = clean(validate(createCustomerValidation, params));

  // Semua klien dihitung, termasuk yang dibuat lewat booking. Klien yang sudah ada tetap bisa dikelola.
  const count = await prisma.customer.count({ where: { user_id: user.id } });
  assertQuota(user, "customer", count);
  if (count >= MAX_CUSTOMERS_PER_USER) {
    throw new ResponseError(400, "CUSTOMER_LIMIT_REACHED", {
      max: MAX_CUSTOMERS_PER_USER,
    });
  }

  await assertWhatsappFree(user.id, req.whatsapp);

  try {
    const created = await prisma.customer.create({
      data: { user_id: user.id, ...req },
      select: { id: true },
    });
    return detail(user, created.id);
  } catch (e) {
    if (isUniqueViolation(e))
      throw new ResponseError(409, "CUSTOMER_WHATSAPP_EXISTS");
    throw e;
  }
}

// Angka ringkasan untuk SEMUA klien milik user (tidak ikut filter, pencarian, maupun halaman):
//   total           semua klien
//   new_this_month  klien yang dibuat di bulan kalender ini (tanggal 1 00:00 sampai akhir bulan, zona waktu user),
//                   bukan 30 hari terakhir
//   no_booking      klien yang belum punya booking sama sekali
//   repeat          klien dengan 2 booking atau lebih
// Semua booking dihitung (termasuk CANCELLED), sama seperti booking_count dan filter has_booking.
async function metrics(userId, monthStart, nextMonthStart) {
  const [total, newThisMonth, noBooking, perClient] = await Promise.all([
    prisma.customer.count({ where: { user_id: userId } }),
    prisma.customer.count({
      where: {
        user_id: userId,
        created_at: { gte: monthStart, lt: nextMonthStart },
      },
    }),
    prisma.customer.count({
      where: { user_id: userId, bookings: { none: {} } },
    }),
    prisma.booking.groupBy({
      by: ["customer_id"],
      where: { user_id: userId, customer_id: { not: null } },
      _count: { _all: true },
    }),
  ]);
  return {
    total,
    new_this_month: newThisMonth,
    no_booking: noBooking,
    repeat: perClient.filter((g) => g._count._all >= 2).length,
  };
}

async function list(user, params, now = new Date()) {
  const req = validate(listCustomersValidation, params);
  const tz = userTimeZone(user, req.tz);
  const today = localDate(now, tz);
  const monthStart = localMidnight({ y: today.y, m: today.m, d: 1 }, tz);
  const nextMonthStart = localMidnight(nextMonthFirst(today), tz);

  const term = req.search?.trim();
  const phoneLike =
    term && /^[+\d\s-]+$/.test(term) ? normalizePhone(term) : null;

  const where = {
    user_id: user.id,
    ...(req.source && { source: { equals: req.source, mode: "insensitive" } }),
    ...(req.has_booking === true && { bookings: { some: {} } }),
    ...(req.has_booking === false && { bookings: { none: {} } }),
    ...(term && {
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { whatsapp: { contains: term } },
        ...(phoneLike && phoneLike !== term
          ? [{ whatsapp: { contains: phoneLike } }]
          : []),
        { instagram: { contains: term.replace(/^@/, "").toLowerCase() } },
        { email: { contains: term, mode: "insensitive" } },
        { organization: { contains: term, mode: "insensitive" } },
      ],
    }),
  };

  const [[rows, total], summary] = await Promise.all([
    prisma.$transaction([
      prisma.customer.findMany({
        where,
        select: listSelect,
        orderBy: [{ [req.sort]: req.order }, { id: "asc" }],
        skip: (req.page - 1) * req.limit,
        take: req.limit,
      }),
      prisma.customer.count({ where }),
    ]),
    metrics(user.id, monthStart, nextMonthStart),
  ]);

  const stats = rows.length
    ? await prisma.booking.groupBy({
        by: ["customer_id"],
        where: { customer_id: { in: rows.map((r) => r.id) } },
        _count: { _all: true },
        _max: { created_at: true },
      })
    : [];
  const statMap = new Map(stats.map((s) => [s.customer_id, s]));

  return {
    metrics: summary,
    data: rows.map((r) => ({
      ...r,
      booking_count: statMap.get(r.id)?._count._all ?? 0,
      last_booking_at: statMap.get(r.id)?._max.created_at ?? null, // kapan booking terakhir dibuat
    })),
    paging: {
      page: req.page,
      limit: req.limit,
      total,
      total_pages: Math.ceil(total / req.limit),
    },
  };
}

async function getById(user, params) {
  const req = validate(customerIdValidation, params);
  return detail(user, req.id);
}

async function update(user, params) {
  const req = validate(updateCustomerValidation, params);
  const { id, ...fields } = req;

  const existing = await prisma.customer.findFirst({
    where: { id, user_id: user.id },
    select: { id: true, whatsapp: true },
  });
  if (!existing) throw new ResponseError(404, "CUSTOMER_NOT_FOUND");

  const data = clean(fields);
  if (data.whatsapp !== undefined && data.whatsapp !== existing.whatsapp) {
    await assertWhatsappFree(user.id, data.whatsapp, id);
  }

  try {
    await prisma.customer.update({ where: { id }, data });
  } catch (e) {
    if (isUniqueViolation(e))
      throw new ResponseError(409, "CUSTOMER_WHATSAPP_EXISTS");
    throw e;
  }
  return detail(user, id);
}

// Klien yang sudah punya booking ditolak kecuali ?force=true. Dengan force, klien dihapus
// dan booking-nya tetap ada (customer_id jadi null; nama / WA / sumber di booking tetap, karena salinan).
async function remove(user, params) {
  const req = validate(deleteCustomerValidation, params);

  const customer = await prisma.customer.findFirst({
    where: { id: req.id, user_id: user.id },
    select: { id: true },
  });
  if (!customer) throw new ResponseError(404, "CUSTOMER_NOT_FOUND");

  if (!req.force) {
    const bookings = await prisma.booking.count({
      where: { customer_id: req.id },
    });
    if (bookings > 0)
      throw new ResponseError(409, "CUSTOMER_HAS_BOOKINGS", {
        booking_count: bookings,
      });
  }

  await prisma.customer.delete({ where: { id: req.id } });
}

// Asal klien yang pernah dipakai + jumlahnya: buat autocomplete dan lihat dari mana klien terbanyak.
async function sources(user) {
  const rows = await prisma.customer.groupBy({
    by: ["source"],
    where: { user_id: user.id, source: { not: null } },
    _count: { _all: true },
  });
  return rows
    .map((r) => ({ source: r.source, count: r._count._all }))
    .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source));
}

export default { create, list, getById, update, remove, sources };
