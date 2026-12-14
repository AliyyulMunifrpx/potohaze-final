import { ResponseError } from "../error/response-error.js";
import { HELP_LIMITS as L } from "../config/help.js";

// ---------------------------------------------------------------------------
// Isi halaman bantuan = daftar blok terstruktur (bukan HTML / markdown), jadi FE merender per tipe blok
// dan tidak ada risiko script. Format lengkap: docs/help/block-format.md
// ---------------------------------------------------------------------------

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/; // \n (baris baru) boleh, sisanya tidak
const TYPES = ["heading", "paragraph", "list", "callout", "image"];
const EXTRA = {
  heading: ["text", "level"],
  paragraph: ["text"],
  list: ["items", "ordered"],
  callout: ["text", "tone"],
  image: ["asset", "caption", "alt", "url"], // `url` hanya dikirim server, kalau ikut terkirim balik diabaikan
};

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const fail = (path, reason) => {
  throw new ResponseError(400, "HELP_BLOCKS_INVALID", { path, reason });
};

// Teks: string, baris baru dinormalisasi ke \n, dipangkas, tidak kosong, tanpa karakter kontrol.
function text(raw, path, max, { multiline = false, optional = false } = {}) {
  if (raw === undefined || raw === null) {
    if (optional) return null;
    fail(path, "is required");
  }
  if (typeof raw !== "string") fail(path, "must be a string");
  const v = raw.replace(/\r\n?/g, "\n").trim();
  if (v.length === 0) {
    if (optional) return null; // "" = tidak diisi
    fail(path, "must not be empty");
  }
  if (v.length > max) fail(path, `must be at most ${max} characters`);
  if (CONTROL_RE.test(v)) fail(path, "must not contain control characters");
  if (!multiline && v.includes("\n")) fail(path, "must be a single line");
  return v;
}

function oneOf(raw, path, values, def) {
  if (raw === undefined) return def;
  if (!values.includes(raw)) fail(path, `must be one of: ${values.join(", ")}`);
  return raw;
}

function normalizeBlock(b, i) {
  const p = `blocks[${i}]`;
  if (!isObj(b)) fail(p, "must be an object");
  if (!TYPES.includes(b.type)) fail(`${p}.type`, `must be one of: ${TYPES.join(", ")}`);
  const allowed = new Set(["type", ...EXTRA[b.type]]);
  for (const k of Object.keys(b)) if (!allowed.has(k)) fail(`${p}.${k}`, `unknown property for type "${b.type}"`);

  switch (b.type) {
    case "heading":
      return { type: "heading", text: text(b.text, `${p}.text`, L.heading), level: oneOf(b.level, `${p}.level`, [2, 3], 2) };
    case "paragraph":
      return { type: "paragraph", text: text(b.text, `${p}.text`, L.paragraph, { multiline: true }) };
    case "callout":
      return {
        type: "callout",
        tone: oneOf(b.tone, `${p}.tone`, ["info", "tip", "warning"], "info"),
        text: text(b.text, `${p}.text`, L.callout, { multiline: true }),
      };
    case "list": {
      if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > L.listItems) {
        fail(`${p}.items`, `must be an array of 1-${L.listItems} items`);
      }
      if (b.ordered !== undefined && typeof b.ordered !== "boolean") fail(`${p}.ordered`, "must be a boolean");
      return {
        type: "list",
        ordered: b.ordered ?? false, // true = langkah bernomor
        items: b.items.map((it, j) => text(it, `${p}.items[${j}]`, L.listItem)),
      };
    }
    case "image":
      // Gambar dari perpustakaan gambar bantuan, ditunjuk lewat id (bukan URL bebas).
      if (typeof b.asset !== "string" || !UUID_RE.test(b.asset)) fail(`${p}.asset`, "must be an asset id (uuid)");
      return {
        type: "image",
        asset: b.asset.toLowerCase(),
        caption: text(b.caption, `${p}.caption`, L.caption, { optional: true }),
        alt: text(b.alt, `${p}.alt`, L.alt, { optional: true }),
      };
    default:
      return fail(`${p}.type`, "unknown type");
  }
}

// Mengembalikan blok yang sudah dinormalisasi (default eksplisit). Melempar 400 HELP_BLOCKS_INVALID { path, reason }.
export function validateHelpBlocks(raw) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > L.blocks) fail("blocks", `must be an array of 1-${L.blocks} blocks`);
  const blocks = raw.map(normalizeBlock);
  if (Buffer.byteLength(JSON.stringify(blocks)) > L.contentBytes) fail("blocks", `content too large (max ${L.contentBytes} bytes)`);
  return blocks;
}

// Id asset (unik) yang dipakai blok image.
export function collectHelpAssetIds(blocks) {
  return [...new Set((blocks ?? []).filter((b) => b.type === "image").map((b) => b.asset))];
}
