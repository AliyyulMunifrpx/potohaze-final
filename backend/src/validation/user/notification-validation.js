import Joi from "joi";
import { LIST_DEFAULT_LIMIT, LIST_MAX_LIMIT } from "../../config/notification.js";

export const listNotificationsValidation = Joi.object({
  limit: Joi.number().integer().min(1).max(LIST_MAX_LIMIT).default(LIST_DEFAULT_LIMIT),
  cursor: Joi.string().max(200), // dari next_cursor respons sebelumnya
  unread: Joi.boolean(), // true = hanya yang belum dibaca
});

// id notifikasi = ULID (26 karakter)
export const notificationIdValidation = Joi.object({
  id: Joi.string().pattern(/^[0-9A-Za-z]{26}$/).required(),
});
