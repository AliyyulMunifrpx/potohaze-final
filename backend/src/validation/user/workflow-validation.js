import Joi from "joi";

const id = Joi.string().uuid().required();
const name = Joi.string().trim().min(1).max(100);

export const createWorkflowValidation = Joi.object({
  name: name.required(),
});

export const updateWorkflowValidation = Joi.object({
  id,
  name: name.required(),
});

// Urutan baru = semua id workflow milik user, dari yang pertama ke terakhir.
export const reorderWorkflowValidation = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).unique().min(1).max(100).required(),
});

export const removeWorkflowValidation = Joi.object({
  id,
  force: Joi.boolean().default(false),
});
