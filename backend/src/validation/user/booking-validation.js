import Joi from "joi";
import { dateTime } from "../date-time.js";
import { canonicalTimeZone } from "../../lib/zoned-time.js";
import { MAX_MODAL_ITEMS, MAX_MODAL_AMOUNT } from "../../config/modal.js";
import { MAX_CHECKLIST_ITEMS } from "../../config/checklist.js";

const STATUSES = ["INQUIRY", "PENDING_DP", "CONFIRMED", "COMPLETED", "CANCELLED"];

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/); // ULID
const money = Joi.number().integer().min(0).max(500_000_000);
const text = (max) => Joi.string().trim().max(max);
// DP yang diminta ke klien (rupiah), null = belum ditentukan. Tidak boleh melebihi total booking (dicek di service).
const dpAmount = Joi.number().integer().min(1).max(500_000_000).allow(null);
const whatsapp = Joi.string().trim().pattern(/^\+?[0-9\s-]{8,20}$/);

// Biaya tambahan: pilih jenis dari master (`additional_cost_id`) ATAU biaya custom khusus booking ini (`name`).
// Tepat salah satu. Biaya custom hanya untuk trial / PRO (403 PRO_REQUIRED, dicek di service).
const costInput = Joi.object({
  additional_cost_id: Joi.string().uuid(),
  name: text(100).min(1),
  price: money.required(),
  note: text(1000).allow("", null),
}).xor("additional_cost_id", "name");

// Data klien: pilih klien yang sudah ada (customer_id) ATAU isi data klien lewat whatsapp + client_source
// (+ name hanya untuk klien BARU). Dua-duanya sekaligus ditolak.
//
// `name` dilarang kalau customer_id dikirim. Kalau nomor WA sudah dimiliki klien, nama booking selalu nama klien
// dan `name` yang dikirim ditolak (400 BOOKING_NAME_FORBIDDEN, dicek di service karena butuh data klien).
// Kalau nomor WA belum ada, `name` wajib (400 NAME_REQUIRED, dicek di service).
const whenNoCustomer = (schema) =>
  schema.when("customer_id", {
    is: Joi.exist(),
    then: Joi.forbidden(),
    otherwise: Joi.required(),
  });

// Modal booking yang dikirim saat membuat booking. Dikirim = menggantikan salinan template (aturan kuota dan
// pencocokan nama: lib/modal-items.js). Nggak dikirim (undefined) = template disalin dengan nominal default.
const modalItemInput = Joi.object({
  name: Joi.string().trim().min(1).max(150).required(),
  amount: Joi.number().integer().min(0).max(MAX_MODAL_AMOUNT).required(),
});

export const createBookingValidation = Joi.object({
  customer_id: Joi.string().uuid(),
  name: text(100).allow("", null).when("customer_id", { is: Joi.exist(), then: Joi.forbidden() }),
  whatsapp: whenNoCustomer(whatsapp),
  client_source: whenNoCustomer(text(100)),
  status: Joi.string().valid(...STATUSES).default("INQUIRY"),
  package_id: Joi.string().uuid().required(),
  number_of_people: Joi.number().integer().min(1).max(100000).required(),
  session_type: text(100).required(),
  university_or_agency: text(150).required(),
  start_at: dateTime().required(),
  end_at: dateTime().greater(Joi.ref("start_at")).required(),
  location: text(255).required(),
  photographer_name: text(100).required(),
  editor_name: text(100).required(),
  note: text(5000).allow("", null),
  dp_amount: dpAmount,
  deadline: dateTime().required(),
  additional_costs: Joi.array().items(costInput).max(50).default([]),
  modal_items: Joi.array().items(modalItemInput).max(MAX_MODAL_ITEMS), // tanpa default: undefined = pakai template
  // item checklist TAMBAHAN (judul). Template selalu ikut penuh; ini ditambahkan setelahnya (lib/checklist-items.js).
  checklist_items: Joi.array().items(Joi.string().trim().min(1).max(150)).max(MAX_CHECKLIST_ITEMS),
});

// Semua field opsional, minimal satu field selain id.
// total_price / package_price sengaja nggak boleh dikirim client.
// name / whatsapp / client_source di sini hanya mengubah salinan di booking, bukan data klien.
// Booking yang sudah punya klien nggak boleh mengirim name (400 BOOKING_NAME_FORBIDDEN, dicek di service).
// deadline harus setelah end_at (400 INVALID_DEADLINE, dicek di service).
export const updateBookingValidation = Joi.object({
  id: bookingId.required(),
  name: text(100),
  whatsapp,
  client_source: text(100),
  status: Joi.string().valid(...STATUSES),
  package_id: Joi.string().uuid(),
  number_of_people: Joi.number().integer().min(1).max(100000),
  session_type: text(100),
  university_or_agency: text(150),
  start_at: dateTime(),
  end_at: dateTime(),
  location: text(255),
  photographer_name: text(100),
  editor_name: text(100),
  note: text(5000).allow("", null),
  deadline: dateTime(),
  dp_amount: dpAmount, // null = hapus DP yang diminta
}).min(2);

export const bookingIdValidation = Joi.object({
  id: bookingId.required(),
});

export const listBookingsValidation = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...STATUSES),
  from: dateTime(), // filter start_at >= from
  to: dateTime(), // filter start_at <= to
  search: Joi.string().trim().max(100).allow(""), // nama atau lokasi
  order: Joi.string().valid("asc", "desc").default("desc"), // urut start_at
  // opsional: menimpa zona waktu akun, hanya untuk menentukan "booking hari ini" di metrics
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
});
