import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

// ?tz= (opsional) nama zona IANA, menimpa zona yang tersimpan di akun user.
// Tanpa ?tz= dipakai user.timezone.
export const getDashboardValidation = Joi.object({
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
});
