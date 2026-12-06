// Hitung batas hari / bulan di zona waktu tertentu (IANA, mis. "Asia/Jakarta") tanpa library.
// Backend tetap menyimpan UTC; di sini hanya menentukan "hari ini" itu mulai dan berakhir kapan.

const formatters = new Map();
function fmt(tz) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    });
    formatters.set(tz, f);
  }
  return f;
}

export function isValidTimeZone(tz) {
  try {
    fmt(tz);
    return true;
  } catch {
    return false;
  }
}

// "asia/jakarta" -> "Asia/Jakarta"; nama tidak valid -> null
export function canonicalTimeZone(tz) {
  if (typeof tz !== "string" || !tz) return null; // undefined = zona server di Intl, jangan sampai kebawa
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: tz }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

function parts(date, tz) {
  const o = {};
  for (const p of fmt(tz).formatToParts(date)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute, s: o.second };
}

// Tanggal kalender (y, m, d) dari satu instan, menurut zona itu.
export function localDate(date, tz) {
  const { y, m, d } = parts(date, tz);
  return { y, m, d };
}

function offsetMs(date, tz) {
  const p = parts(date, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(date.getTime() / 1000) * 1000;
}

// Instan UTC dari jam 00:00 pada tanggal kalender {y, m, d} di zona itu.
export function localMidnight({ y, m, d }, tz) {
  const guess = Date.UTC(y, m - 1, d);
  const o1 = offsetMs(new Date(guess), tz);
  const t1 = guess - o1;
  const o2 = offsetMs(new Date(t1), tz);
  return new Date(o2 === o1 ? t1 : guess - o2); // dua langkah: aman di zona ber-DST
}

// Geser tanggal kalender n hari (n boleh negatif).
export function shiftLocalDate({ y, m, d }, n) {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const nextMonthFirst = ({ y, m }) => (m === 12 ? { y: y + 1, m: 1, d: 1 } : { y, m: m + 1, d: 1 });

const pad = (n) => String(n).padStart(2, "0");
export const formatLocalDate = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
