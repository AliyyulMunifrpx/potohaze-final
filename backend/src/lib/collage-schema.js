import { ResponseError } from "../error/response-error.js";
import { validateTemplateSchema } from "./compro-schema.js";
import { COLLAGE_LIMITS as L } from "../config/collage.js";

// ---------------------------------------------------------------------------
// Template kolase = `fields` (opsi yang bisa diubah user) + `layout` (kanvas dan elemen).
// Backend hanya memvalidasi definisi template; kolase dirender di frontend.
// Format lengkap: docs/collage/template-format.md
// ---------------------------------------------------------------------------

const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const FONT_RE = /^[A-Za-z0-9 _-]{1,50}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Tipe field yang masuk akal untuk kolase. Foto datang dari input foto di atas halaman, bukan dari field.
export const COLLAGE_FIELD_TYPES = ["text", "textarea", "color", "select", "boolean", "number"];

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const fail = (path, reason) => {
  throw new ResponseError(400, "COLLAGE_TEMPLATE_INVALID", { path, reason });
};
const round = (n) => Math.round(n * 1000) / 1000;

// ----------------------------- fields -----------------------------

// Memakai ulang validator field compro (tipe, batas, default, select). Dibungkus jadi satu section sementara,
// lalu path error dikembalikan ke "fields[...]".
function normalizeFields(raw) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > L.fields) fail("fields", `must be an array of up to ${L.fields} fields`);
  raw.forEach((f, i) => {
    if (isObj(f) && f.type !== undefined && !COLLAGE_FIELD_TYPES.includes(f.type)) {
      fail(`fields[${i}].type`, `must be one of: ${COLLAGE_FIELD_TYPES.join(", ")}`);
    }
  });
  if (raw.length === 0) return [];

  try {
    return validateTemplateSchema({ sections: [{ key: "fields", label: "Fields", fields: raw }] }).sections[0].fields;
  } catch (e) {
    if (e instanceof ResponseError && e.message === "TEMPLATE_SCHEMA_INVALID") {
      let path = String(e.details?.path ?? "").replace(/^schema\.sections\[0\]\.fields/, "fields");
      if (!path.startsWith("fields")) path = "fields"; // mis. "schema" (terlalu besar) -> "fields"
      fail(path, e.details?.reason ?? "invalid");
    }
    throw e;
  }
}

// ----------------------------- layout -----------------------------

// Nilai elemen boleh literal atau terhubung ke field: { "bind": "<key field>" }.
function makeResolver(fields) {
  const byKey = new Map(fields.map((f) => [f.key, f]));

  // literal(v) -> nilai rapi atau melempar string alasan; bindTypes = tipe field yang boleh dipakai
  return function prop(raw, path, { literal, bindTypes, def }) {
    if (raw === undefined) return def;
    if (isObj(raw)) {
      const keys = Object.keys(raw);
      if (keys.length !== 1 || keys[0] !== "bind" || typeof raw.bind !== "string") {
        fail(path, 'must be a literal value or { "bind": "<field key>" }');
      }
      const f = byKey.get(raw.bind);
      if (!f) fail(path, `bind "${raw.bind}" does not match any key in fields`);
      if (!bindTypes.includes(f.type)) {
        fail(path, `bind "${raw.bind}" is a ${f.type} field; allowed: ${bindTypes.join(", ")}`);
      }
      return { bind: raw.bind };
    }
    const r = literal(raw);
    if (typeof r === "string" && r.startsWith("\u0000")) fail(path, r.slice(1));
    return r;
  };
}

const bad = (m) => `\u0000${m}`; // penanda "literal salah" supaya prop() bisa melempar dengan path yang benar

const lit = {
  color: (v) => (typeof v === "string" && HEX_RE.test(v) ? v.toLowerCase() : bad("must be a #RRGGBB color")),
  bool: (v) => (typeof v === "boolean" ? v : bad("must be a boolean")),
  font: (v) => (typeof v === "string" && FONT_RE.test(v) ? v : bad("must be 1-50 characters: letters, digits, space, _ or -")),
  text: (v) => {
    if (typeof v !== "string" || v.length > L.textMax) return bad(`must be a string up to ${L.textMax} characters`);
    // eslint-disable-next-line no-control-regex
    return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v) ? bad("must not contain control characters") : v;
  },
};

function num(raw, path, { min, max, def, int = false }) {
  if (raw === undefined) {
    if (def === undefined) fail(path, "is required");
    return def;
  }
  if (typeof raw !== "number" || !Number.isFinite(raw)) fail(path, "must be a number");
  if (int && !Number.isInteger(raw)) fail(path, "must be an integer");
  if (raw < min || raw > max) fail(path, `must be between ${min} and ${max}`);
  return int ? raw : round(raw);
}

function oneOf(raw, path, values, def) {
  if (raw === undefined) return def;
  if (!values.includes(raw)) fail(path, `must be one of: ${values.join(", ")}`);
  return raw;
}

const COMMON = ["id", "type", "x", "y", "w", "h", "rotation", "z", "visible", "opacity"];
const EXTRA = {
  // `sample_url` hanya dikirim server ke FE (hasil dari asset `sample`), kalau ikut terkirim balik diabaikan.
  photo: ["slot", "fit", "shape", "radius", "border_width", "border_color", "sample", "sample_url"],
  text: ["value", "font", "size", "weight", "italic", "color", "align", "valign", "uppercase", "line_height"],
  box: ["shape", "color", "radius"],
  // `url` hanya dikirim server ke FE (hasil dari asset). Boleh ikut terkirim balik saat admin PATCH hasil GET, diabaikan.
  image: ["asset", "fit", "url"],
};

function normalizeElement(e, i, prop) {
  const p = `layout.elements[${i}]`;
  if (!isObj(e)) fail(p, "must be an object");
  if (!Object.keys(EXTRA).includes(e.type)) fail(`${p}.type`, `must be one of: ${Object.keys(EXTRA).join(", ")}`);

  const allowed = new Set([...COMMON, ...EXTRA[e.type]]);
  for (const k of Object.keys(e)) if (!allowed.has(k)) fail(`${p}.${k}`, `unknown property for type "${e.type}"`);

  if (typeof e.id !== "string" || !KEY_RE.test(e.id)) fail(`${p}.id`, "must match ^[a-z][a-z0-9_]{0,39}$");

  // Posisi / ukuran dalam persen kanvas (0-100). Boleh sedikit keluar kanvas (bleed).
  const out = {
    id: e.id,
    type: e.type,
    x: num(e.x, `${p}.x`, { min: -50, max: 150 }),
    y: num(e.y, `${p}.y`, { min: -50, max: 150 }),
    w: num(e.w, `${p}.w`, { min: 0.1, max: 200 }),
    h: num(e.h, `${p}.h`, { min: 0.1, max: 200 }),
    rotation: num(e.rotation, `${p}.rotation`, { min: -360, max: 360, def: 0 }),
    z: num(e.z, `${p}.z`, { min: -1000, max: 1000, def: i, int: true }),
    opacity: num(e.opacity, `${p}.opacity`, { min: 0, max: 1, def: 1 }),
    visible: prop(e.visible, `${p}.visible`, { literal: lit.bool, bindTypes: ["boolean"], def: true }),
  };

  const color = (k, def) => prop(e[k], `${p}.${k}`, { literal: lit.color, bindTypes: ["color"], def });

  switch (e.type) {
    case "photo":
      out.slot = num(e.slot, `${p}.slot`, { min: 1, max: L.photoSlots, int: true });
      out.fit = oneOf(e.fit, `${p}.fit`, ["cover", "contain"], "cover");
      out.shape = oneOf(e.shape, `${p}.shape`, ["rect", "ellipse"], "rect");
      out.radius = num(e.radius, `${p}.radius`, { min: 0, max: 50, def: 0 });
      out.border_width = num(e.border_width, `${p}.border_width`, { min: 0, max: 200, def: 0 });
      out.border_color = color("border_color", "#ffffff");
      // Foto contoh untuk slot ini (id asset) dipakai FE selama user belum mengisi slotnya, mis. untuk pratinjau daftar template.
      if (e.sample === undefined || e.sample === null) out.sample = null;
      else if (typeof e.sample === "string" && UUID_RE.test(e.sample)) out.sample = e.sample.toLowerCase();
      else fail(`${p}.sample`, "must be an asset id (uuid) or null");
      break;
    case "text":
      if (e.value === undefined) fail(`${p}.value`, "is required");
      out.value = prop(e.value, `${p}.value`, { literal: lit.text, bindTypes: ["text", "textarea", "select"] });
      out.font = prop(e.font, `${p}.font`, { literal: lit.font, bindTypes: ["select", "text"], def: "sans-serif" });
      out.size = num(e.size, `${p}.size`, { min: 1, max: 1000 }); // piksel pada kanvas (width x height)
      out.weight = oneOf(e.weight, `${p}.weight`, ["normal", "bold"], "normal");
      out.italic = prop(e.italic, `${p}.italic`, { literal: lit.bool, bindTypes: ["boolean"], def: false });
      out.color = color("color", "#000000");
      out.align = oneOf(e.align, `${p}.align`, ["left", "center", "right"], "left");
      out.valign = oneOf(e.valign, `${p}.valign`, ["top", "middle", "bottom"], "top");
      out.uppercase = prop(e.uppercase, `${p}.uppercase`, { literal: lit.bool, bindTypes: ["boolean"], def: false });
      out.line_height = num(e.line_height, `${p}.line_height`, { min: 0.5, max: 3, def: 1.2 });
      break;
    case "box":
      out.shape = oneOf(e.shape, `${p}.shape`, ["rect", "ellipse"], "rect");
      if (e.color === undefined) fail(`${p}.color`, "is required");
      out.color = color("color");
      out.radius = num(e.radius, `${p}.radius`, { min: 0, max: 50, def: 0 });
      break;
    case "image":
      // Gambar dekorasi tetap (daun, pita, dll), bukan foto user. Menunjuk ke asset lewat id, bukan URL bebas.
      if (typeof e.asset !== "string" || !UUID_RE.test(e.asset)) fail(`${p}.asset`, "must be an asset id (uuid)");
      out.asset = e.asset.toLowerCase();
      out.fit = oneOf(e.fit, `${p}.fit`, ["contain", "cover"], "contain");
      break;
    default:
      break;
  }
  return out;
}

function normalizeLayout(raw, fields) {
  if (!isObj(raw)) fail("layout", "must be an object");
  for (const k of Object.keys(raw)) if (!["canvas", "elements"].includes(k)) fail(`layout.${k}`, "unknown property (allowed: canvas, elements)");

  const prop = makeResolver(fields);

  if (!isObj(raw.canvas)) fail("layout.canvas", "must be an object");
  for (const k of Object.keys(raw.canvas)) {
    if (!["width", "height", "background"].includes(k)) fail(`layout.canvas.${k}`, "unknown property (allowed: width, height, background)");
  }
  const size = { min: L.canvasMin, max: L.canvasMax, int: true };
  const canvas = {
    width: num(raw.canvas.width, "layout.canvas.width", size),
    height: num(raw.canvas.height, "layout.canvas.height", size),
    background: prop(raw.canvas.background, "layout.canvas.background", { literal: lit.color, bindTypes: ["color"], def: "#ffffff" }),
  };

  if (!Array.isArray(raw.elements) || raw.elements.length < 1 || raw.elements.length > L.elements) {
    fail("layout.elements", `must be an array of 1-${L.elements} elements`);
  }

  const ids = new Set();
  const elements = raw.elements.map((e, i) => {
    const out = normalizeElement(e, i, prop);
    if (ids.has(out.id)) fail(`layout.elements[${i}].id`, `duplicate id "${out.id}"`);
    ids.add(out.id);
    return out;
  });

  // Slot foto harus 1..n tanpa lubang / duplikat: foto ke-N yang diinput user masuk ke slot N.
  const slots = elements.filter((e) => e.type === "photo").map((e) => e.slot).sort((a, b) => a - b);
  if (slots.length < 1) fail("layout.elements", "needs at least one photo element");
  if (slots.length > L.photoSlots) fail("layout.elements", `too many photo elements (max ${L.photoSlots})`);
  slots.forEach((s, i) => {
    if (s !== i + 1) fail("layout.elements", `photo slots must be 1..${slots.length} without gaps or duplicates`);
  });

  return { canvas, elements };
}

// ----------------------------- publik -----------------------------

// Mengembalikan { fields, layout } yang sudah dinormalisasi (default eksplisit).
// Melempar 400 COLLAGE_TEMPLATE_INVALID dengan details { path, reason }.
export function validateCollageTemplate({ fields, layout }) {
  const nf = normalizeFields(fields);
  const nl = normalizeLayout(layout, nf);
  const bytes = Buffer.byteLength(JSON.stringify({ fields: nf, layout: nl }));
  if (bytes > L.templateBytes) fail("layout", `template too large (max ${L.templateBytes} bytes)`);
  return { fields: nf, layout: nl };
}

// Id asset (unik) yang dipakai layout yang sudah dinormalisasi: gambar dekorasi (`image.asset`) dan foto contoh (`photo.sample`).
export function collectAssetIds(layout) {
  const ids = (layout?.elements ?? []).map((e) => (e.type === "image" ? e.asset : e.type === "photo" ? e.sample : null));
  return [...new Set(ids.filter(Boolean))];
}

// Turunan dari layout, dikirim ke FE untuk filter / tampilan daftar.
export function describeLayout(layout) {
  const els = layout?.elements ?? [];
  return {
    photo_count: els.filter((e) => e.type === "photo").length,
    has_text: els.some((e) => e.type === "text"),
  };
}
