// Format teks notifikasi dalam bahasa Indonesia, menurut zona waktu akun.

const ZONE_LABEL = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const cache = new Map();
function parts(date, tz) {
  let f = cache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
    cache.set(tz, f);
  }
  const o = {};
  for (const p of f.formatToParts(date)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o;
}

const pad = (n) => String(n).padStart(2, "0");

export const rupiah = (n) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
export const fmtDate = (date, tz) => {
  const p = parts(date, tz);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
};
export const fmtTime = (date, tz) => {
  const p = parts(date, tz);
  return `${pad(p.hour)}:${pad(p.minute)}`;
};
// "12 Des 2026, 09:00 WIB"
export const fmtDateTime = (date, tz) => `${fmtDate(date, tz)}, ${fmtTime(date, tz)}${ZONE_LABEL[tz] ? ` ${ZONE_LABEL[tz]}` : ""}`;
