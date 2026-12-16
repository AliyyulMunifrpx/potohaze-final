import Joi from "joi";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const money = Joi.number().integer().min(0).max(500_000_000);

// Pilih jenis dari master (`additional_cost_id`) ATAU biaya custom khusus booking ini (`name`): tepat salah satu.
export const addBookingCostValidation = Joi.object({
  id: bookingId,
  additional_cost_id: Joi.string().uuid(),
  name: Joi.string().trim().min(1).max(100),
  price: money.required(),
  note: Joi.string().trim().max(1000).allow("", null),
}).xor("additional_cost_id", "name");

export const updateBookingCostValidation = Joi.object({
  id: bookingId,
  cost_id: Joi.string().uuid().required(),
  price: money,
  note: Joi.string().trim().max(1000).allow("", null),
  name: Joi.string().trim().min(1).max(100), // hanya untuk biaya custom (400 NAME_NOT_EDITABLE kalau dari master)
}).min(3);

export const removeBookingCostValidation = Joi.object({
  id: bookingId,
  cost_id: Joi.string().uuid().required(),
});
