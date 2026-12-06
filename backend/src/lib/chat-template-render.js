import { PLACEHOLDER_KEYS } from "../config/chat-template.js";

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const TOKEN = /\{([A-Za-z0-9_]+)\}/g;

// ---------- placeholder ----------

export function extractPlaceholders(body) {
  return [...new Set([...body.matchAll(TOKEN)].map((m) => m[1]))];
}

export const findUnknownPlaceholders = (body) => extractPlaceholders(body).filter((k) => !PLACEHOLDER_KEYS.includes(k));

// values[key]: string = isi (boleh ""), null / undefined = datanya belum ada -> placeholder dibiarkan
// dan dicatat di `missing`. Nama yang tidak dikenal dibiarkan apa adanya (tidak masuk `missing`).
export function renderTemplate(body, values) {
  const missing = [];
  const text = body.replace(TOKEN, (whole, key) => {
    if (!PLACEHOLDER_KEYS.includes(key)) return whole;
    const v = values[key];
    if (v === null || v === undefined) {
      if (!missing.includes(key)) missing.push(key);
      return whole;
    }
    return v;
  });
  return { text, missing };
}

// ---------- format ----------

export const rupiah = (n) => `Rp${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

export const firstWord = (name) => name.trim().split(/\s+/)[0] ?? "";

// Bagian tanggal / jam di zona `tz`, tanpa bergantung pada data locale ICU.
function zoned(date, tz) {
  const o = {};
  for (const p of new Intl.DateTimeFormat("en-US", {
    timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(date)) {
    o[p.type] = Number(p.value);
  }
  o.hour %= 24;
  return o;
}

const pad = (n) => String(n).padStart(2, "0");

export function tzLabel(date, tz) {
  if (tz === "Asia/Jakarta" || tz === "Asia/Pontianak") return "WIB";
  if (tz === "Asia/Makassar") return "WITA";
  if (tz === "Asia/Jayapura") return "WIT";
  const z = zoned(date, tz);
  const minutes = (Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute) - Math.floor(date.getTime() / 60000) * 60000) / 60000;
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `UTC${sign}${Math.floor(abs / 60)}${abs % 60 ? `:${pad(abs % 60)}` : ""}`;
}

export function longDate(date, tz) {
  const z = zoned(date, tz);
  const weekday = DAYS[new Date(Date.UTC(z.year, z.month - 1, z.day)).getUTCDay()];
  return `${weekday}, ${z.day} ${MONTHS[z.month - 1]} ${z.year}`;
}

export function shortDate(date, tz) {
  const z = zoned(date, tz);
  return `${z.day} ${SHORT_MONTHS[z.month - 1]} ${z.year}`;
}

export function clock(date, tz) {
  const z = zoned(date, tz);
  return `${pad(z.hour)}.${pad(z.minute)}`;
}

export const timeRange = (start, end, tz) => `${clock(start, tz)} - ${clock(end, tz)} ${tzLabel(start, tz)}`;

export const clockWithZone = (date, tz) => `${clock(date, tz)} ${tzLabel(date, tz)}`;

// selisih hari kalender di zona `tz` (bukan selisih 24 jam)
export function daysUntil(target, now, tz) {
  const a = zoned(target, tz), b = zoned(now, tz);
  return Math.round((Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / 86400000);
}

export function relativeDays(n) {
  if (n === 0) return "hari ini";
  if (n === 1) return "besok";
  return n > 1 ? `${n} hari lagi` : `${-n} hari yang lalu`;
}

export const INVOICE_TITLES = Object.freeze({ DP: "Invoice DP", INSTALLMENT: "Invoice Cicilan", FULL: "Invoice Lunas" });

// label: DP / Cicilan N / Pelunasan. installmentNo = urutan cicilan itu (1, 2, ...).
export function paymentLabel(type, installmentNo) {
  if (type === "DP") return "DP";
  if (type === "FULL") return "Pelunasan";
  return `Cicilan ${installmentNo}`;
}
