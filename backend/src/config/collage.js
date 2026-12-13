export const COLLAGE_LIMITS = Object.freeze({
  canvasMin: 200, // piksel, sisi terpendek / terpanjang yang boleh
  canvasMax: 4000,
  elements: 60,
  photoSlots: 30,
  fields: 30,
  textMax: 500,
  templateBytes: 64_000, // fields + layout setelah dinormalisasi
});

// Batas aman daftar template untuk user (daftar membawa layout supaya preview bisa dirender semua sekaligus).
export const MAX_TEMPLATES_PER_LIST = 200;

// ---- gambar dekorasi (asset) ----
export const COLLAGE_BUCKET = process.env.COLLAGE_BUCKET || "collage-assets"; // bucket Supabase Storage, harus PUBLIC
export const COLLAGE_ASSET_MAX_BYTES = 2 * 1024 * 1024; // 2 MB per gambar
export const COLLAGE_ASSET_UPLOAD = { maxBytes: COLLAGE_ASSET_MAX_BYTES, tooLargeCode: "COLLAGE_ASSET_TOO_LARGE" };
