import Joi from "joi";

// Field teks dari form multipart (file-nya di field "file", diperiksa di service).
export const uploadCollageAssetValidation = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(), // label untuk admin, mis. "Daun pojok kiri"
});

export const collageAssetIdValidation = Joi.object({ id: Joi.string().uuid().required() });
