import Joi from "joi";

const id = Joi.string().uuid().required();
const url = Joi.string().trim().max(2048).uri({ scheme: ["http", "https"] }).allow("", null);

// Isi `schema` diperiksa lebih detail di service (validateTemplateSchema).
export const createTemplateValidation = Joi.object({
  key: Joi.string().pattern(/^[a-z][a-z0-9-]{1,39}$/).required(), // "minimalis", "neo-brutalism"
  name: Joi.string().trim().min(1).max(100).required(),
  description: Joi.string().trim().max(1000).allow("", null),
  preview_url: url,
  pro_required: Joi.boolean().default(false), // true = hanya akun trial / PRO aktif
  schema: Joi.object().required(),
  is_active: Joi.boolean().default(true),
  sort_order: Joi.number().integer().min(0).max(10000).default(0),
});

// `key` sengaja nggak bisa diubah: frontend memakainya untuk memilih komponen tampilan.
export const updateTemplateValidation = Joi.object({
  id,
  name: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(1000).allow("", null),
  preview_url: url,
  pro_required: Joi.boolean(),
  schema: Joi.object(),
  is_active: Joi.boolean(),
  sort_order: Joi.number().integer().min(0).max(10000),
}).min(2);

export const templateIdValidation = Joi.object({ id });
