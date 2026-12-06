import Joi from "joi";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const money = Joi.number().integer().min(0).max(500_000_000);

export const addBookingCostValidation = Joi.object({
  id: bookingId,
  additional_cost_id: Joi.string().uuid().required(),
  price: money.required(),
  note: Joi.string().trim().max(1000).allow("", null),
});

export const updateBookingCostValidation = Joi.object({
  id: bookingId,
  cost_id: Joi.string().uuid().required(),
  price: money,
  note: Joi.string().trim().max(1000).allow("", null),
}).min(3);

export const removeBookingCostValidation = Joi.object({
  id: bookingId,
  cost_id: Joi.string().uuid().required(),
});
