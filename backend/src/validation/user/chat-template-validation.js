import Joi from "joi";
import { CHAT_TEMPLATE_KINDS, MAX_CHAT_TEMPLATE_BODY } from "../../config/chat-template.js";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

const id = Joi.string().uuid().required();
const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const kind = Joi.string().valid(...CHAT_TEMPLATE_KINDS);
const name = Joi.string().trim().min(1).max(100);
// isi pesan: boleh baris baru dan tab, karakter kontrol lain ditolak
const body = Joi.string().trim().min(1).max(MAX_CHAT_TEMPLATE_BODY).pattern(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/);
const sortOrder = Joi.number().integer().min(0).max(9999);

export const listChatTemplatesValidation = Joi.object({ kind });

export const chatTemplateIdValidation = Joi.object({ id });

export const createChatTemplateValidation = Joi.object({
  kind: kind.required(),
  name: name.required(),
  body: body.required(),
  is_active: Joi.boolean().default(true),
  sort_order: sortOrder.default(0),
});

export const updateChatTemplateValidation = Joi.object({
  id,
  kind,
  name,
  body,
  is_active: Joi.boolean(),
  sort_order: sortOrder,
}).min(2);

// ?payment_id= : pembayaran yang dipakai untuk placeholder nota (default: pembayaran terakhir)
// ?tz=        : menimpa zona waktu akun untuk format tanggal / jam
export const renderChatValidation = Joi.object({
  id: bookingId,
  template_id: id,
  payment_id: Joi.string().uuid(),
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
});

// Render klien: id klien (uuid) + template. ?tz= sama seperti render booking.
export const renderCustomerChatValidation = Joi.object({
  id,
  template_id: id,
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
});
