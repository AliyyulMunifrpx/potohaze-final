import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const paymentId = Joi.string().uuid().required();

// ?tz= (opsional) nama zona IANA, menimpa zona akun. Hanya memengaruhi field `timezone` di response
// (tanggal tetap dikirim ISO UTC; frontend yang memformatnya ke zona itu).
const tz = Joi.string()
  .trim()
  .max(64)
  .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid"));

export const getInvoiceValidation = Joi.object({
  id: bookingId,
  payment_id: paymentId,
  tz,
});

export const getBookingInvoiceValidation = Joi.object({
  id: bookingId,
  tz,
});
