import Joi from "joi";
const templateId = Joi.string().uuid();

// Slug (alamat publik) bukan milik compro: diatur di pengaturan bisnis (PATCH /api/business, field `slug`) dan
// dipakai bersama form booking publik.
// `content` berbentuk bebas di sini; isinya divalidasi terhadap schema template di service.
export const createCompanyProfileValidation = Joi.object({
  template_id: templateId.required(),
  content: Joi.object().default({}),
});

// Ganti template harus sekaligus kirim `content` baru (carry-over field dilakukan frontend,
// karena frontend yang tahu field mana yang sama di kedua template).
export const updateCompanyProfileValidation = Joi.object({
  template_id: templateId,
  content: Joi.object(),
})
  .min(1)
  .with("template_id", "content");

export const templateIdValidation = Joi.object({ id: templateId.required() });

export const assetIdValidation = Joi.object({ id: Joi.string().uuid().required() });
