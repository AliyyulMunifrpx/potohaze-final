import Joi from "joi";
import { canonicalTimeZone } from "../../lib/zoned-time.js";
import { REPORT_MAX_DAYS } from "../../config/report.js";

const DAY_MS = 86_400_000;

// "YYYY-MM-DD" -> { y, m, d }, atau null kalau bukan tanggal kalender yang valid (mis. 2026-02-30).
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return { y, m: mo, d };
}

const date = Joi.string()
  .trim()
  .custom((v, helpers) => parseDate(v) ?? helpers.error("any.invalid"));

// Hasil validasi: from / to berbentuk { y, m, d } (tanggal lokal user).
// `from` dan `to` (tanggal lokal, dua-duanya ikut dihitung) harus dikirim bersamaan atau tidak sama sekali.
// Tanpa keduanya = bulan kalender berjalan.
export const getReportValidation = Joi.object({
  from: date,
  to: date,
  tz: Joi.string()
    .trim()
    .max(64)
    .custom((v, helpers) => canonicalTimeZone(v) ?? helpers.error("any.invalid")),
})
  .and("from", "to")
  .custom((value, helpers) => {
    if (value.from === undefined) return value;
    const a = value.from; // sudah berbentuk { y, m, d } (hasil custom di atas)
    const b = value.to;
    const days = (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS + 1;
    if (days < 1) return helpers.message("to must not be before from");
    if (days > REPORT_MAX_DAYS) return helpers.message(`range must not exceed ${REPORT_MAX_DAYS} days`);
    return value;
  });
