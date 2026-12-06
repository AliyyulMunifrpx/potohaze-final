import Joi from "joi";
import { MAX_MODAL_AMOUNT } from "../../config/modal.js";

const name = Joi.string().trim().min(1).max(150);
const amount = Joi.number().integer().min(0).max(MAX_MODAL_AMOUNT);

// amount opsional, default 0
export const createModalTemplateItemValidation = Joi.object({
  name: name.required(),
  amount: amount.default(0),
});

// Semua opsional, minimal satu (selain id).
export const updateModalTemplateItemValidation = Joi.object({
  id: Joi.string().uuid().required(),
  name,
  amount,
}).min(2);

// Urutan baru = semua id item template milik user.
export const reorderModalTemplateValidation = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).unique().min(1).max(100).required(),
});

export const modalTemplateItemIdValidation = Joi.object({
  id: Joi.string().uuid().required(),
});
