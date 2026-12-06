import Joi from "joi";

export const registerValidation = Joi.object({
  name: Joi.string().trim().max(100).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).max(72).required(),
  business_name: Joi.string().trim().max(100).allow("", null),
});

export const loginValidation = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

export const refreshValidation = Joi.object({
  refresh_token: Joi.string().required(),
});

export const resendVerificationValidation = Joi.object({
  email: Joi.string().email().lowercase().required(),
});
export const forgotPasswordValidation = Joi.object({
  email: Joi.string().email().lowercase().required(),
});

// Aturan password sama dengan register (8-72 karakter; bcrypt hanya membaca 72 byte pertama).
// token_hash dari link email Supabase (hex, kadang berawalan "pkce_"); cuma karakter aman.
export const resetPasswordValidation = Joi.object({
  token_hash: Joi.string()
    .trim()
    .min(10)
    .max(256)
    .pattern(/^[\w-]+$/)
    .required(),
  password: Joi.string().min(8).max(72).required(),
});
