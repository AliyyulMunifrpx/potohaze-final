import Joi from "joi";
import { dateTime } from "../date-time.js";
import { SLUG_RE, SLUG_MIN, SLUG_MAX } from "../../config/booking-form.js";

const text = (max) => Joi.string().trim().max(max);

export const formSlugValidation = Joi.object({
  slug: Joi.string().trim().lowercase().min(SLUG_MIN).max(SLUG_MAX).pattern(SLUG_RE).required(),
});

// Isi form yang diisi klien. `website` = kolom jebakan bot (disembunyikan di FE, harus kosong).
export const createBookingRequestValidation = Joi.object({
  name: text(100).min(1).required(),
  whatsapp: Joi.string().trim().pattern(/^\+?[0-9\s-]{8,20}$/).required(),
  instagram: text(100).allow("", null),
  package_id: Joi.string().uuid().required(),
  session_type: text(100).min(1).required(),
  number_of_people: Joi.number().integer().min(1).max(100000).required(),
  university_or_agency: text(150).min(1).required(),
  client_source: text(100).min(1).required(), // "tahu dari mana"; FE menyediakan pilihan, yang dikirim string biasa
  start_at: dateTime().required(),
  end_at: dateTime().greater(Joi.ref("start_at")).allow(null),
  location: text(255).min(1).required(),
  note: text(2000).allow("", null),
  turnstile_token: Joi.string().min(1).max(2048).required(),
  website: Joi.string().max(500).allow("", null),
});
