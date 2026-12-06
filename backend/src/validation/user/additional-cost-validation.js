import Joi from "joi";

export const createAdditionalCostValidation = Joi.object({
  name: Joi.string().trim().max(100).required(),
});

export const updateAdditionalCostValidation = Joi.object({
  id: Joi.string().uuid().required(),
  name: Joi.string().trim().max(100).required(),
});

export const listAdditionalCostsValidation = Joi.object({
  search: Joi.string().trim().allow("").optional(),
});

export const additionalCostIdValidation = Joi.object({
  id: Joi.string().uuid().required(),
});
