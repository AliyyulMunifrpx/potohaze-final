import Joi from "joi";

// token_hash dari link email Supabase (hex, kadang berawalan "pkce_"); cuma karakter aman.
export const confirmEmailChangeValidation = Joi.object({
  token_hash: Joi.string()
    .trim()
    .min(10)
    .max(256)
    .pattern(/^[\w-]+$/)
    .required(),
});
