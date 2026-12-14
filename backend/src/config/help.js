export const HELP_BUCKET = process.env.HELP_BUCKET || "help-assets"; // bucket Supabase Storage, harus PUBLIC

export const HELP_ASSET_MAX_BYTES = 3 * 1024 * 1024; // 3 MB per gambar (tangkapan layar bisa besar)
export const HELP_ASSET_UPLOAD = { maxBytes: HELP_ASSET_MAX_BYTES, tooLargeCode: "HELP_ASSET_TOO_LARGE" };

export const HELP_LIMITS = Object.freeze({
  blocks: 100,
  heading: 150,
  paragraph: 2000,
  callout: 1000,
  listItems: 50,
  listItem: 500,
  caption: 200,
  alt: 200,
  contentBytes: 64_000, // semua blok setelah dinormalisasi
});
