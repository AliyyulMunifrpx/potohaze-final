import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";
import { MAX_NAME_LENGTH, PASSWORD_MIN, PASSWORD_MAX } from "../../config/profile.js";

// PATCH /users/me: nama dan zona waktu. Email / password punya endpoint sendiri.
// Nama zona dirapikan ("asia/jakarta" -> "Asia/Jakarta") sebelum disimpan.
export const updateMeValidation = Joi.object({
  name: Joi.string()
    .trim()
    .min(1)
    .max(MAX_NAME_LENGTH)
    .pattern(/^[^\u0000-\u001f\u007f]+$/),
  timezone: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
}).min(1);

export const changeEmailValidation = Joi.object({
  new_email: Joi.string().trim().lowercase().email().max(254).required(),
});

// current_password sengaja tanpa batas minimum: yang dicek Supabase, bukan aturan form.
export const changePasswordValidation = Joi.object({
  current_password: Joi.string().max(PASSWORD_MAX).required(),
  new_password: Joi.string().min(PASSWORD_MIN).max(PASSWORD_MAX).required(),
});
