import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";

// ?tz= (opsional) nama zona IANA, menimpa zona yang tersimpan di akun admin.
// Tanpa ?tz= dipakai user.timezone admin, lalu Asia/Jakarta.
export const getAdminDashboardValidation = Joi.object({
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
});
