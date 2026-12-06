import Joi from "joi";

const id = Joi.string().uuid().required();
const url = Joi.string().trim().max(2048).uri({ scheme: ["http", "https"] }).allow("", null);

// `fields` dan `layout` diperiksa detail di service (validateCollageTemplate).
export const createCollageTemplateValidation = Joi.object({
  key: Joi.string().pattern(/^[a-z][a-z0-9-]{1,39}$/).required(), // "grid-2x2", "polaroid-trio"
  name: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().trim().max(1000).allow("", null),
  preview_url: url,
  pro_required: Joi.boolean().default(false),
  fields: Joi.array().default([]),
  layout: Joi.object().required(),
  is_active: Joi.boolean().default(true),
  sort_order: Joi.number().integer().min(0).max(10000).default(0),
});

// `key` tidak bisa diubah setelah dibuat (pengenal tetap untuk frontend).
export const updateCollageTemplateValidation = Joi.object({
  id,
  name: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(1000).allow("", null),
  preview_url: url,
  pro_required: Joi.boolean(),
  fields: Joi.array(),
  layout: Joi.object(),
  is_active: Joi.boolean(),
  sort_order: Joi.number().integer().min(0).max(10000),
}).min(2);

export const collageTemplateIdValidation = Joi.object({ id });
