import Joi from "joi";
import { MAX_SELECTED_ITEMS } from "../../config/gallery.js";

// id = id file Drive. name = nama file (tanpa karakter kontrol).
const item = Joi.object({
  id: Joi.string().pattern(/^[A-Za-z0-9_-]{10,100}$/).required(),
  name: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .pattern(/^[^\u0000-\u001f\u007f]+$/)
    .required(),
});

// Mengganti seluruh pilihan. items kosong = kosongkan pilihan.
export const saveGallerySelectionValidation = Joi.object({
  items: Joi.array().items(item).max(MAX_SELECTED_ITEMS).required(),
});
