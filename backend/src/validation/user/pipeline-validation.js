import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

// ?tz= (opsional) nama zona IANA, menimpa zona akun. Dipakai untuk menghitung "sisa hari".
const tz = Joi.string()
  .trim()
  .max(64)
  .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid"));

export const getPipelineValidation = Joi.object({ tz });

const bookingId = Joi.string()
  .pattern(/^[0-9A-Za-z]{26}$/)
  .required(); // ULID

// workflow_id: uuid tahap tujuan, atau null = tandai semua tahap selesai ("Selesai").
export const moveBookingValidation = Joi.object({
  id: bookingId,
  workflow_id: Joi.string().uuid().allow(null).required(),
  tz,
});
