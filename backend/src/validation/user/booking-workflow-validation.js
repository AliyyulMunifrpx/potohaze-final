import Joi from "joi";
import { dateTime } from "../date-time.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID

export const listBookingWorkflowsValidation = Joi.object({
  id: bookingId,
});

// Semua opsional, minimal satu. null = kosongkan.
export const updateBookingWorkflowValidation = Joi.object({
  id: bookingId,
  workflow_booking_id: Joi.string().uuid().required(),
  deadline: dateTime().allow(null),
  finish_at: dateTime().allow(null),
}).min(3);
