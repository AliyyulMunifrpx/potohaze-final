import Joi from "joi";

export const getUsersValidation = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow("").optional(),
});

export const updateUserStatusValidation = Joi.object({
  id: Joi.string().uuid().required(),
  is_active: Joi.boolean().required(),
});
