import Joi from "joi";
import { SLUG_RE } from "../../config/compro.js";

const slug = Joi.string().trim().lowercase().min(3).max(40).pattern(SLUG_RE);
const templateId = Joi.string().uuid();

// `content` berbentuk bebas di sini; isinya divalidasi terhadap schema template di service.
export const createCompanyProfileValidation = Joi.object({
  template_id: templateId.required(),
  slug: slug.required(),
  content: Joi.object().default({}),
});

// Ganti template harus sekaligus kirim `content` baru (carry-over field dilakukan frontend,
// karena frontend yang tahu field mana yang sama di kedua template).
export const updateCompanyProfileValidation = Joi.object({
  template_id: templateId,
  slug,
  content: Joi.object(),
})
  .min(1)
  .with("template_id", "content");

export const templateIdValidation = Joi.object({ id: templateId.required() });

export const assetIdValidation = Joi.object({ id: Joi.string().uuid().required() });
