import Joi from "joi";
import { INTRO_MAX, LIST_DEFAULT_LIMIT, LIST_MAX_LIMIT } from "../../config/booking-form.js";

// Simpan pengaturan form; sebagian boleh. Slug bukan isian form: diatur di pengaturan bisnis (PATCH /api/business).
export const saveBookingFormValidation = Joi.object({
  is_enabled: Joi.boolean(),
  intro_text: Joi.string().trim().max(INTRO_MAX).allow("", null),
}).min(1);

const requestId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/); // ULID

export const requestIdValidation = Joi.object({ id: requestId.required() });

export const listBookingRequestsValidation = Joi.object({
  status: Joi.string().valid("PENDING", "ACCEPTED", "REJECTED").default("PENDING"),
  limit: Joi.number().integer().min(1).max(LIST_MAX_LIMIT).default(LIST_DEFAULT_LIMIT),
  cursor: Joi.string().max(200),
});

// Isi body terima = field booking (dicek penuh oleh bookingService.create), jadi di sini cukup objek.
export const acceptBookingRequestValidation = Joi.object().unknown(true);
