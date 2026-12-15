import { prisma } from "../../lib/database.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { normalizePhone } from "../../lib/customer-normalize.js";
import { safely } from "../../lib/notify.js";
import { PENDING_COUNT_CAP, DEFAULT_CLIENT_SOURCE } from "../../config/booking-form.js";
import bookingService from "./booking-service.js";
import {
  listBookingRequestsValidation,
  requestIdValidation,
  acceptBookingRequestValidation,
} from "../../validation/user/booking-form-validation.js";

const select = {
  id: true,
  status: true,
  name: true,
  whatsapp: true,
  instagram: true,
  package_id: true,
  package_name: true,
  package_price: true,
  session_type: true,
  number_of_people: true,
  university_or_agency: true,
  client_source: true,
  start_at: true,
  end_at: true,
  location: true,
  note: true,
  booking_id: true,
  handled_at: true,
  created_at: true,
};

// Kursor = posisi item terakhir "<created_at ISO>|<id>" (base64url); urutan terbaru dulu, id sebagai pemecah seri.
const encodeCursor = (r) => Buffer.from(`${r.created_at.toISOString()}|${r.id}`).toString("base64url");
function decodeCursor(raw) {
  try {
    const [iso, id] = Buffer.from(raw, "base64url").toString("utf8").split("|");
    const at = new Date(iso);
    if (!id || Number.isNaN(at.getTime()) || at.toISOString() !== iso) throw new Error("bad");
    return { at, id };
  } catch {
    throw new ResponseError(400, "INVALID_CURSOR");
  }
}

async function pendingCount(userId) {
  const n = await prisma.bookingRequest.count({ where: { user_id: userId, status: "PENDING" }, take: PENDING_COUNT_CAP + 1 });
  return { count: Math.min(n, PENDING_COUNT_CAP), more: n > PENDING_COUNT_CAP };
}

async function list(user, query) {
  const req = validate(listBookingRequestsValidation, query ?? {});
  const where = { user_id: user.id, status: req.status };
  if (req.cursor) {
    const c = decodeCursor(req.cursor);
    where.OR = [{ created_at: { lt: c.at } }, { created_at: c.at, id: { lt: c.id } }];
  }

  const rows = await prisma.bookingRequest.findMany({
    where,
    select,
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    take: req.limit + 1,
  });
  const hasMore = rows.length > req.limit;
  const items = hasMore ? rows.slice(0, req.limit) : rows;

  return { items, next_cursor: hasMore ? encodeCursor(items[items.length - 1]) : null, pending: await pendingCount(user.id) };
}

async function findMine(user, id) {
  const row = await prisma.bookingRequest.findFirst({ where: { id, user_id: user.id }, select });
  if (!row) throw new ResponseError(404, "BOOKING_REQUEST_NOT_FOUND");
  return row;
}

async function get(user, params) {
  const { id } = validate(requestIdValidation, params);
  return findMine(user, id);
}

// Notifikasi "permintaan baru" ikut dianggap selesai dibaca begitu permintaannya ditangani (dari mana pun).
const clearNotification = (user, id, now) =>
  safely(() =>
    prisma.notification.updateMany({
      where: { user_id: user.id, dedupe_key: `booking_request:${id}`, read_at: null },
      data: { read_at: now },
    }),
  );

// Terima = BUAT BOOKING SUNGGUHAN lewat bookingService.create (aturan, kuota, workflow, checklist, modal, klien: semua sama
// dengan membuat booking biasa) dan tandai permintaan ACCEPTED di TRANSAKSI YANG SAMA. Kalau booking gagal dibuat
// (kuota, validasi) permintaan tetap PENDING; kalau permintaan sudah ditangani lebih dulu (klik ganda / dua perangkat)
// booking dibatalkan (409 REQUEST_NOT_PENDING), jadi tidak mungkin ada dua booking dari satu permintaan.
//
// `body` = field booking yang ditambahkan / diubah fotografer. Yang wajib dari fotografer karena klien tidak tahu:
// photographer_name, editor_name, deadline (dan end_at kalau klien tidak mengisi jam selesai). Nilai dari klien
// dipakai sebagai bawaan; field yang sama di body menggantikannya.
async function accept(user, params, body) {
  const { id } = validate(requestIdValidation, params);
  const over = validate(acceptBookingRequestValidation, body ?? {});
  const r = await findMine(user, id);
  if (r.status !== "PENDING") throw new ResponseError(409, "REQUEST_NOT_PENDING");

  const base = {
    package_id: r.package_id,
    number_of_people: r.number_of_people,
    session_type: r.session_type,
    start_at: r.start_at,
    location: r.location,
  };
  if (r.end_at) base.end_at = r.end_at;
  if (r.university_or_agency) base.university_or_agency = r.university_or_agency;
  if (r.note) base.note = r.note;

  if (!over.customer_id) {
    // klien yang nomor WA-nya sudah ada: nama diambil dari data klien, jadi `name` TIDAK dikirim (aturan booking biasa)
    const existing = await prisma.customer.findFirst({
      where: { user_id: user.id, whatsapp: normalizePhone(r.whatsapp) },
      select: { id: true },
    });
    base.whatsapp = r.whatsapp;
    // dari klien sendiri; baris lama (sebelum kolom ini ada) memakai bawaan
    base.client_source = r.client_source || DEFAULT_CLIENT_SOURCE;
    if (!existing) base.name = r.name;
  }

  const acceptedAt = new Date();
  const result = await bookingService.create(
    user,
    { ...base, ...over },
    {
      // dijalankan di dalam transaksi pembuatan booking
      inTransaction: async (tx, created) => {
        const claim = await tx.bookingRequest.updateMany({
          where: { id, user_id: user.id, status: "PENDING" },
          data: { status: "ACCEPTED", handled_at: acceptedAt, booking_id: created.id },
        });
        if (claim.count !== 1) throw new ResponseError(409, "REQUEST_NOT_PENDING");
        // Instagram dari form dicatat ke klien kalau datanya masih kosong (klien lama tidak ditimpa)
        if (r.instagram && created.customer_id) {
          await tx.customer.updateMany({ where: { id: created.customer_id, user_id: user.id, instagram: null }, data: { instagram: r.instagram } });
        }
      },
    },
  );

  await clearNotification(user, id, acceptedAt);
  return { request: { id, status: "ACCEPTED", booking_id: result.id }, booking: result };
}

async function reject(user, params) {
  const { id } = validate(requestIdValidation, params);
  await findMine(user, id);
  const now = new Date();
  const { count } = await prisma.bookingRequest.updateMany({
    where: { id, user_id: user.id, status: "PENDING" },
    data: { status: "REJECTED", handled_at: now },
  });
  if (count !== 1) throw new ResponseError(409, "REQUEST_NOT_PENDING");
  await clearNotification(user, id, now);
  return findMine(user, id);
}

export default { list, get, accept, reject };
