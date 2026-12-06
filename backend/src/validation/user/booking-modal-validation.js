import Joi from "joi";
import { MAX_MODAL_AMOUNT } from "../../config/modal.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const itemId = Joi.string().uuid().required();
const name = Joi.string().trim().min(1).max(150);
const amount = Joi.number().integer().min(0).max(MAX_MODAL_AMOUNT);

export const listBookingModalValidation = Joi.object({
  id: bookingId,
});

export const addBookingModalItemValidation = Joi.object({
  id: bookingId,
  name: name.required(),
  amount: amount.required(),
});

// Semua opsional, minimal satu.
export const updateBookingModalItemValidation = Joi.object({
  id: bookingId,
  item_id: itemId,
  name,
  amount,
}).min(3);

export const removeBookingModalItemValidation = Joi.object({
  id: bookingId,
  item_id: itemId,
});

export const reorderBookingModalValidation = Joi.object({
  id: bookingId,
  ids: Joi.array().items(Joi.string().uuid()).unique().min(1).max(100).required(),
});
