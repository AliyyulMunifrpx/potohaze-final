import { canonicalTimeZone } from "./zoned-time.js";
import { DEFAULT_TIMEZONE } from "../config/dashboard.js";

// Zona waktu yang dipakai untuk menentukan "hari ini" / batas hari:
// override (?tz=) > zona akun (user.timezone) > bawaan.
export const userTimeZone = (user, override) =>
  override ?? canonicalTimeZone(user?.timezone) ?? DEFAULT_TIMEZONE;
