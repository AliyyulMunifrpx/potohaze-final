import Joi from "joi";
import { dateTime } from "../date-time.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const paymentId = Joi.string().uuid().required();
const paid = Joi.number().integer().min(1).max(500_000_000);
const type = Joi.string().valid("DP", "INSTALLMENT", "FULL");
const note = Joi.string().trim().max(1000).allow("", null);

export const listPaymentsValidation = Joi.object({
  id: bookingId,
});

// payment_no dibuat server (berurutan per booking), nggak boleh dikirim client.
export const createPaymentValidation = Joi.object({
  id: bookingId,
  paid: paid.required(),
  type: type.required(),
  payment_at: dateTime(), // default: sekarang
  note,
});

export const updatePaymentValidation = Joi.object({
  id: bookingId,
  payment_id: paymentId,
  paid,
  type,
  payment_at: dateTime(),
  note,
}).min(3);

export const removePaymentValidation = Joi.object({
  id: bookingId,
  payment_id: paymentId,
});
