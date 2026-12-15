import Joi from "joi";
import { normalizeInstagram, normalizePhone } from "../../lib/customer-normalize.js";
import {
  normalizeTiktok,
  normalizeFacebook,
  isValidWhatsapp,
  isHttpUrl,
} from "../../lib/business-normalize.js";
import { SLUG_RE } from "../../config/compro.js";
import {
  MAX_BUSINESS_NAME_LENGTH,
  MAX_ADDRESS_LENGTH,
  MAX_URL_LENGTH,
} from "../../config/business.js";

// Semua field opsional di PATCH; "" atau null = kosongkan field itu.
// Nilai yang lolos sudah dalam bentuk rapi (handle tanpa @, nomor tanpa spasi, https, dst).
const clearable = (schema) => schema.allow("", null);
const normalized = (fn) => (v, helpers) => fn(v) ?? helpers.error("any.invalid");

export const updateBusinessValidation = Joi.object({
  // Alamat publik akun, dipakai bersama compro dan form booking publik. Bisa diganti, TIDAK bisa dikosongkan
  // (mengosongkan = semua halaman publik mati diam-diam). Uniknya dicek di service.
  slug: Joi.string().trim().lowercase().min(3).max(40).pattern(SLUG_RE),
  business_name: clearable(
    Joi.string().trim().max(MAX_BUSINESS_NAME_LENGTH).pattern(/^[^\u0000-\u001f\u007f]+$/)
  ),
  instagram: clearable(Joi.string().trim().max(200).custom(normalized(normalizeInstagram))),
  facebook: clearable(Joi.string().trim().max(MAX_URL_LENGTH).custom(normalized(normalizeFacebook))),
  tiktok: clearable(Joi.string().trim().max(200).custom(normalized(normalizeTiktok))),
  whatsapp: clearable(
    Joi.string()
      .trim()
      .max(40)
      .custom((v, helpers) => {
        const n = normalizePhone(v);
        return isValidWhatsapp(n) ? n : helpers.error("any.invalid");
      })
  ),
  // baris baru (\n, \r\n) dan tab boleh di alamat, karakter kontrol lain tidak
  address: clearable(
    Joi.string().trim().max(MAX_ADDRESS_LENGTH).pattern(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+$/)
  ),
  google_link: clearable(
    Joi.string()
      .trim()
      .max(MAX_URL_LENGTH)
      .custom((v, helpers) => (isHttpUrl(v) ? v : helpers.error("any.invalid")))
  ),
}).min(1);
