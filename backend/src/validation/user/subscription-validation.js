import Joi from "joi";
import { PLAN_CODES } from "../../config/billing.js";

export const checkoutValidation = Joi.object({
  plan_code: Joi.string().valid(...PLAN_CODES).required(),
});

export const orderIdValidation = Joi.object({
  id: Joi.string().pattern(/^SUB-[0-9a-fA-F-]{36}$/).required(),
});
