import Joi from "joi";
import { dateTime } from "../date-time.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID
const stepName = Joi.string().trim().min(1).max(100);

export const listBookingWorkflowsValidation = Joi.object({
  id: bookingId,
});

// Semua opsional, minimal satu. null = kosongkan.
// `name`: ganti nama tahap di booking ini saja. null = kembali ke nama template (tidak boleh untuk tahap custom).
export const updateBookingWorkflowValidation = Joi.object({
  id: bookingId,
  workflow_booking_id: Joi.string().uuid().required(),
  deadline: dateTime().allow(null),
  finish_at: dateTime().allow(null),
  name: stepName.allow(null),
}).min(3);

// Tambah tahap custom ke satu booking (selalu di urutan paling akhir booking itu).
export const addBookingStepValidation = Joi.object({
  id: bookingId,
  name: stepName.required(),
  deadline: dateTime().allow(null),
});

export const removeBookingStepValidation = Joi.object({
  id: bookingId,
  workflow_booking_id: Joi.string().uuid().required(),
});

// Urutan baru: semua id tahap booking itu, tepat sekali masing-masing.
export const reorderBookingStepsValidation = Joi.object({
  id: bookingId,
  ids: Joi.array().items(Joi.string().uuid()).min(1).max(100).unique().required(),
});
