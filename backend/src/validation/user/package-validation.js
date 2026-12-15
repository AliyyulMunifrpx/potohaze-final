import Joi from "joi";

const money = Joi.number().integer().min(0).max(500_000_000);

// Tag bebas ("Recommended", "Best Seller", "Promo", dst), maks 30 karakter, tanpa karakter kontrol.
// "" atau null = tanpa tag / lepas tag. Hanya satu paket per user yang boleh bertag.
// eslint-disable-next-line no-control-regex
const tag = Joi.string().trim().max(30).pattern(/^[^\u0000-\u001f\u007f]*$/).allow("", null);

const itemInput = Joi.object({
  name: Joi.string().trim().max(150).required(),
  note: Joi.string().trim().max(500).allow("", null),
  is_active: Joi.boolean().default(true),
});

export const createPackageValidation = Joi.object({
  name: Joi.string().trim().max(100).required(),
  price: money.required(),
  is_active: Joi.boolean().default(true),
  show_public: Joi.boolean().default(true), // tampil di form booking publik dan compro
  tag,
  items: Joi.array().items(itemInput).max(100).default([]),
});

// Kalau `items` dikirim, seluruh daftar item diganti (urutan array = urutan tampil).
export const updatePackageValidation = Joi.object({
  id: Joi.string().uuid().required(),
  name: Joi.string().trim().max(100),
  price: money,
  is_active: Joi.boolean(),
  show_public: Joi.boolean(),
  tag,
  items: Joi.array().items(itemInput).max(100),
}).min(2);

export const listPackagesValidation = Joi.object({
  search: Joi.string().trim().allow("").optional(),
  is_active: Joi.boolean(),
});

export const packageIdValidation = Joi.object({
  id: Joi.string().uuid().required(),
});
