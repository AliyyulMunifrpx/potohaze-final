import Joi from "joi";

// Tanggal-jam dari client WAJIB bawa offset zona waktu ("Z" atau "+07:00").
// Tanpa offset ("2026-12-01T09:00:00") artinya ambigu: JavaScript menganggapnya
// jam lokal SERVER, jadi hasilnya salah kalau server (UTC) beda zona dengan user (WIB/WITA/WIT).
const ISO_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

// JavaScript diam-diam menggeser tanggal yang nggak ada ("2026-02-30" -> 2 Maret).
function isRealDate(value) {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const J = Joi.extend((joi) => ({
  type: "dateTime",
  base: joi.date(),
  messages: {
    "dateTime.offset":
      '{{#label}} must be an ISO 8601 date-time with timezone offset (e.g. "2026-12-01T09:00:00+07:00" or "2026-12-01T02:00:00Z")',
  },
  // jalan sebelum Joi mengubah string jadi Date, jadi input tanpa offset ditolak
  prepare(value, helpers) {
    if (typeof value !== "string") return;
    if (!ISO_WITH_OFFSET.test(value) || !isRealDate(value)) {
      return { value, errors: helpers.error("dateTime.offset") };
    }
  },
}));

// Pengganti Joi.date().iso(). Hasil validasi tetap objek Date (UTC), bisa
// dipakai .greater(Joi.ref("start_at")), .allow(null), dsb.
export const dateTime = () => J.dateTime();
