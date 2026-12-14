import Joi from "joi";

const id = Joi.string().uuid().required();

// `blocks` diperiksa detail di service (validateHelpBlocks).
export const createHelpPageValidation = Joi.object({
  key: Joi.string().pattern(/^[a-z][a-z0-9-]{1,59}$/).required(), // "dashboard", "booking-detail"
  title: Joi.string().trim().min(1).max(100).required(),
  blocks: Joi.array().required(),
  is_active: Joi.boolean().default(true),
  sort_order: Joi.number().integer().min(0).max(10000).default(0),
});

// `key` tidak bisa diubah setelah dibuat (FE memakainya untuk mencari halaman bantuan).
export const updateHelpPageValidation = Joi.object({
  id,
  title: Joi.string().trim().min(1).max(100),
  blocks: Joi.array(),
  is_active: Joi.boolean(),
  sort_order: Joi.number().integer().min(0).max(10000),
}).min(2);

export const helpPageIdValidation = Joi.object({ id });

// Halaman bantuan untuk user dicari lewat key.
export const helpPageKeyValidation = Joi.object({ key: Joi.string().pattern(/^[a-z][a-z0-9-]{1,59}$/).required() });

// Field teks dari form multipart (file-nya di field "file", diperiksa di service).
export const uploadHelpAssetValidation = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(), // label untuk admin
});

export const helpAssetIdValidation = Joi.object({ id });
