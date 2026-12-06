import Joi from "joi";
import { MAX_GALLERY_DURATION_DAYS, MAX_GALLERY_QUOTA } from "../../config/gallery.js";
import { parseDriveFolderId } from "../../lib/drive-link.js";

const bookingId = Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(); // ULID

// Hanya link FOLDER Google Drive (drive.google.com/drive/folders/<id>).
// Bukan sekadar "http/https": link ini dirender sebagai <a href> di halaman klien dan
// dipakai FE untuk menampilkan foto dari folder. Publik atau tidaknya dicek di service.
const driveUrl = Joi.string()
  .trim()
  .max(2048)
  .custom((v, helpers) => (parseDriveFolderId(v) ? v : helpers.error("any.invalid")))
  .messages({
    "any.invalid":
      '{{#label}} must be a Google Drive folder link (https://drive.google.com/drive/folders/...)',
  });

export const bookingGalleryIdValidation = Joi.object({ id: bookingId });

// drive_url wajib. quota / duration_days opsional:
// nggak dikirim = pakai nilai lama (atau bawaan kalau gallery baru). quota: null = tidak dibatasi.
export const saveBookingGalleryValidation = Joi.object({
  id: bookingId,
  drive_url: driveUrl.required(),
  quota: Joi.number().integer().min(1).max(MAX_GALLERY_QUOTA).allow(null),
  duration_days: Joi.number().integer().min(1).max(MAX_GALLERY_DURATION_DAYS),
});
