// "0812-3456 7890" / "+62 812 3456 7890" / "6281234567890" -> "081234567890"
// Nomor luar negeri (bukan +62 / 62) hanya dibersihkan dari spasi dan "-".
export function normalizePhone(v) {
  const s = String(v).replace(/[\s-]/g, "");
  const m = s.match(/^\+?62(8\d{6,12})$/);
  return m ? "0" + m[1] : s;
}

export const phoneDigits = (v) => String(v).replace(/\D/g, "").length;

// "@Budi.Foto" / "https://www.instagram.com/budi.foto/?hl=id" -> "budi.foto"; tidak valid -> null
export function normalizeInstagram(v) {
  let s = String(v).trim();
  s = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
  s = s.replace(/^@/, "");
  s = s.split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(s) ? s : null;
}
