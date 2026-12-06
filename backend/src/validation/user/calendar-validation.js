import Joi from "joi";
import { dateTime } from "../date-time.js";

// from / to wajib pakai offset zona waktu (lihat docs/general/datetime-timezone.md).
// Keduanya inklusif.
export const getCalendarValidation = Joi.object({
  from: dateTime().required(),
  to: dateTime().greater(Joi.ref("from")).required(),
  include_cancelled: Joi.boolean().default(false),
});
