import Joi from "joi";

// token_hash dari link email Supabase (hex, kadang berawalan "pkce_"). Cuma karakter aman.
export const verifyEmailValidation = Joi.object({
  token_hash: Joi.string()
    .trim()
    .min(10)
    .max(256)
    .pattern(/^[\w-]+$/)
    .required(),
});
