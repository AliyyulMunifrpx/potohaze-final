export const COMPRO_BUCKET = process.env.COMPRO_BUCKET || "compro-assets"; // bucket Supabase Storage, harus PUBLIC

export const MAX_ASSET_BYTES = 5 * 1024 * 1024; // 5 MB per file
export const MAX_ASSETS_PER_USER = 100;

// Batas isi compro (JSON). Default body express.json() = 100kb, jadi tetap di bawah itu.
export const CONTENT_MAX_BYTES = 80_000;

// Kalau true: compro offline (404) saat trial / langganan user habis.
export const PUBLIC_PROFILE_REQUIRES_ACTIVE_PLAN = false;

// Slug yang nggak boleh dipakai user (bentrok sama route frontend / kata sensitif)
export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "www", "login", "logout", "register", "signup", "signin",
  "dashboard", "public", "static", "assets", "_next", "about", "help", "support",
  "pricing", "terms", "privacy", "contact", "blog", "docs", "status", "mail",
  "settings", "account", "billing", "verify", "verification", "forgot-password",
  "reset-password", "new", "null", "undefined", "p", "c",
]);

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
