import Joi from "joi";

const title = Joi.string().trim().min(1).max(150);

export const createChecklistTemplateItemValidation = Joi.object({
  title: title.required(),
});

export const updateChecklistTemplateItemValidation = Joi.object({
  id: Joi.string().uuid().required(),
  title: title.required(),
});

// Urutan baru = semua id item template milik user.
export const reorderChecklistTemplateValidation = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).unique().min(1).max(100).required(),
});

export const checklistTemplateItemIdValidation = Joi.object({
  id: Joi.string().uuid().required(),
});
