// Taruh sebagai lib/slug.js
// Aturan slug akun (alamat publik website + form booking): 3-40 karakter, huruf kecil, angka, tanda -.
// Diatur di halaman Bisnis lewat PATCH /api/business { slug }. Pola ini sama dengan yang dipakai backend.

export const SLUG_PATTERN = /^[a-z0-9-]{3,40}$/;

/** Dipakai sebagai `format` di field: huruf besar jadi kecil, karakter lain dibuang saat mengetik. */
export const cleanSlug = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

/** Untuk `validate` field. Kosong dianggap valid (slug opsional sampai dipakai). Mengembalikan pesan, atau "" kalau valid. */
export function validateSlug(value) {
  const v = String(value ?? "").trim();
  if (!v) return "";
  if (!SLUG_PATTERN.test(v))
    return "Alamat 3 sampai 40 karakter: huruf kecil, angka, atau tanda hubung (-).";
  return "";
}

/** Pesan untuk error slug dari PATCH /api/business. null = bukan error slug. */
export function slugErrorMessage(code) {
  switch (code) {
    case "SLUG_TAKEN":
      return "Alamat ini sudah dipakai. Coba yang lain.";
    case "SLUG_RESERVED":
      return "Alamat ini tidak boleh dipakai. Coba yang lain.";
    default:
      return null;
  }
}
