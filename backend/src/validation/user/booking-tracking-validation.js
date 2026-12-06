import Joi from "joi";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID

export const bookingTrackingIdValidation = Joi.object({ id: bookingId });

export const setBookingTrackingValidation = Joi.object({
  id: bookingId,
  enabled: Joi.boolean().strict().required(), // harus true/false asli, bukan "true"
});
