import Joi from "joi";

export const googleLoginValidation = Joi.object({
  // ID token Google = JWT (3 bagian base64url dipisah titik)
  credential: Joi.string()
    .max(4096)
    .pattern(/^[\w-]+\.[\w-]+\.[\w-]+$/)
    .required(),
  nonce: Joi.string().hex().length(64).required(),
});
