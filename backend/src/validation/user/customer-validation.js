import Joi from "joi";
import {
  normalizePhone,
  normalizeInstagram,
  phoneDigits,
} from "../../lib/customer-normalize.js";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

const customerId = Joi.string().uuid();
const text = (max) => Joi.string().trim().max(max);

// Boleh dikosongkan ("" / null) kalau opsional; hasil validasi sudah dinormalisasi.
const phone = Joi.string()
  .trim()
  .pattern(/^\+?[0-9\s-]{8,20}$/)
  .custom((v, helpers) =>
    phoneDigits(v) < 8 ? helpers.error("any.invalid") : normalizePhone(v),
  )
  .allow("", null);

const instagram = Joi.string()
  .trim()
  .max(100)
  .custom((v, helpers) => normalizeInstagram(v) ?? helpers.error("any.invalid"))
  .allow("", null);

const fields = {
  whatsapp: phone,
  email: Joi.string().trim().lowercase().max(254).email().allow("", null),
  instagram,
  address: text(1000).allow("", null),
  source: text(100).allow("", null),
  organization: text(150).allow("", null),
  note: text(2000).allow("", null),
};

export const createCustomerValidation = Joi.object({
  name: text(100).required(),
  ...fields,
});

// Semua opsional, minimal satu field selain id. "" / null = kosongkan.
export const updateCustomerValidation = Joi.object({
  id: customerId.required(),
  name: text(100),
  ...fields,
}).min(2);

export const customerIdValidation = Joi.object({ id: customerId.required() });

export const deleteCustomerValidation = Joi.object({
  id: customerId.required(),
  force: Joi.boolean().default(false),
});

export const listCustomersValidation = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().max(100).allow("").optional(), // nama / WA / IG / email / instansi
  source: text(100), // persis sama (tanpa huruf besar/kecil)
  has_booking: Joi.boolean(), // true = pernah booking, false = belum pernah
  sort: Joi.string().valid("created_at", "name").default("created_at"),
  order: Joi.string().valid("asc", "desc").default("desc"),
  // opsional: menimpa zona waktu akun, hanya untuk menentukan batas "bulan ini" di metrics.new_this_month
  tz: Joi.string()
    .trim()
    .max(64)
    .custom(
      (v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid"),
    ),
});
