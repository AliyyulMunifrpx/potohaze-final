// Perapi isian sosmed / kontak usaha. Semua mengembalikan nilai yang sudah rapi, atau null kalau tidak valid.

// "@Hann_Photo" / "https://www.tiktok.com/@hann_photo?lang=id" -> "hann_photo".
// Link pendek (vm.tiktok.com/...) bukan handle, jadi ditolak.
export function normalizeTiktok(v) {
  let s = String(v).trim();
  s = s.replace(/^https?:\/\/(www\.|m\.)?tiktok\.com\//i, "");
  s = s.replace(/^@/, "");
  s = s.split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9_](?:[a-z0-9_.]{0,22}[a-z0-9_])$/.test(s) ? s : null; // 2-24 karakter, tidak berakhir titik
}

const FACEBOOK_HOSTS = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
  "fb.com",
  "www.fb.com",
  "fb.me",
]);

// "facebook.com/hannphoto" / "http://m.facebook.com/hannphoto" -> "https://facebook.com/hannphoto"
// Hanya host Facebook yang dikenal (host mirip seperti facebook.com.evil.com ditolak). Wajib ada path.
export function normalizeFacebook(v) {
  let s = String(v).trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(u.protocol)) return null;
  if (u.username || u.password) return null;
  if (!FACEBOOK_HOSTS.has(u.hostname)) return null;
  if (u.pathname.replace(/\//g, "") === "") return null; // facebook.com saja bukan halaman usaha
  u.protocol = "https:";
  u.hash = "";
  return u.href;
}

// Nomor WhatsApp setelah normalizePhone: angka saja, boleh diawali "+", 8-20 karakter.
export function isValidWhatsapp(v) {
  return /^\+?\d{8,20}$/.test(v);
}

// Link Google (Maps / bisnis / apa saja) = URL http(s) biasa. Disimpan seperti yang diketik (di-trim).
export function isHttpUrl(v) {
  try {
    const u = new URL(String(v).trim());
    return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password && u.hostname.includes(".");
  } catch {
    return false;
  }
}
