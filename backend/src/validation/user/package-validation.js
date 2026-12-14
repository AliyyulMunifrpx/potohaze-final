import Joi from "joi";

const money = Joi.number().integer().min(0).max(500_000_000);

const itemInput = Joi.object({
  name: Joi.string().trim().max(150).required(),
  note: Joi.string().trim().max(500).allow("", null),
  is_active: Joi.boolean().default(true),
});

export const createPackageValidation = Joi.object({
  name: Joi.string().trim().max(100).required(),
  price: money.required(),
  is_active: Joi.boolean().default(true),
  tag: Joi.string().trim().max(100),
  items: Joi.array().items(itemInput).max(100).default([]),
});

// Kalau `items` dikirim, seluruh daftar item diganti (urutan array = urutan tampil).
export const updatePackageValidation = Joi.object({
  id: Joi.string().uuid().required(),
  name: Joi.string().trim().max(100),
  price: money,
  is_active: Joi.boolean(),
  tag: Joi.optional(),
  items: Joi.array().items(itemInput).max(100),
}).min(2);

export const listPackagesValidation = Joi.object({
  search: Joi.string().trim().allow("").optional(),
  is_active: Joi.boolean(),
});

export const packageIdValidation = Joi.object({
  id: Joi.string().uuid().required(),
});
