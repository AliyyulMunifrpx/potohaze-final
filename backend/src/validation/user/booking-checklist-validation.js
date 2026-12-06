import Joi from "joi";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const itemId = Joi.string().uuid().required();
const title = Joi.string().trim().min(1).max(150);

export const listBookingChecklistValidation = Joi.object({
  id: bookingId,
});

export const addBookingChecklistItemValidation = Joi.object({
  id: bookingId,
  title: title.required(),
});

// Semua opsional, minimal satu.
export const updateBookingChecklistItemValidation = Joi.object({
  id: bookingId,
  item_id: itemId,
  title,
  is_done: Joi.boolean(),
}).min(3);

export const removeBookingChecklistItemValidation = Joi.object({
  id: bookingId,
  item_id: itemId,
});

export const reorderBookingChecklistValidation = Joi.object({
  id: bookingId,
  ids: Joi.array().items(Joi.string().uuid()).unique().min(1).max(100).required(),
});
