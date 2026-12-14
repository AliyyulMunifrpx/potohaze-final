import Joi from "joi";
import { ResponseError } from "../error/response-error.js";
import { CONTENT_MAX_BYTES } from "../config/compro.js";

// ---------------------------------------------------------------------------
// Template = daftar field yang boleh diisi user. Isi compro user = JSON yang
// divalidasi terhadap daftar itu, jadi menambah template baru (field apa pun)
// cukup lewat data, tanpa ubah backend. Format lengkap: docs/compro/template-schema.md
// ---------------------------------------------------------------------------

export const FIELD_TYPES = [
  "text",
  "textarea",
  "url",
  "email",
  "phone",
  "color",
  "select",
  "boolean",
  "number",
  "image",
  "list",
];

const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const PHONE_RE = /^\+?[0-9\s-]{8,20}$/;

const COMMON_PROPS = ["key", "type", "label", "help", "required", "default"];
const EXTRA_PROPS = {
  text: ["min_length", "max_length"],
  textarea: ["min_length", "max_length"],
  url: [],
  email: [],
  phone: [],
  color: [],
  boolean: [],
  image: [],
  select: ["options"],
  number: ["min", "max", "integer"],
  list: ["min", "max", "fields"],
};

const LIMITS = {
  sections: 30,
  themeFields: 30,
  fieldsPerSection: 40,
  listFields: 15,
  options: 30,
  maxListItems: 50,
  schemaBytes: 64_000,
};
const TEXT_CAPS = {
  text: { def: 200, cap: 500 },
  textarea: { def: 2000, cap: 10_000 },
};

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isInt = (v) => Number.isInteger(v);
const fail = (path, reason) => {
  throw new ResponseError(400, "TEMPLATE_SCHEMA_INVALID", { path, reason });
};

// ----------------------------- validasi schema template -----------------------------

function normalizeField(f, path, { inList }) {
  if (!isObj(f)) fail(path, "must be an object");
  if (!FIELD_TYPES.includes(f.type))
    fail(`${path}.type`, `must be one of: ${FIELD_TYPES.join(", ")}`);
  if (f.type === "list" && inList)
    fail(path, "list inside list is not supported");

  const allowed = new Set([...COMMON_PROPS, ...EXTRA_PROPS[f.type]]);
  for (const k of Object.keys(f)) {
    if (!allowed.has(k))
      fail(`${path}.${k}`, `unknown property for type "${f.type}"`);
  }

  if (typeof f.key !== "string" || !KEY_RE.test(f.key))
    fail(`${path}.key`, "must match ^[a-z][a-z0-9_]{0,39}$");
  if (typeof f.label !== "string" || !f.label.trim() || f.label.length > 100)
    fail(`${path}.label`, "must be 1-100 characters");
  if (
    f.help !== undefined &&
    (typeof f.help !== "string" || f.help.length > 300)
  )
    fail(`${path}.help`, "must be a string up to 300 characters");
  if (f.required !== undefined && typeof f.required !== "boolean")
    fail(`${path}.required`, "must be a boolean");

  const out = {
    key: f.key,
    type: f.type,
    label: f.label.trim(),
    required: f.required === true,
  };
  if (f.help) out.help = f.help;

  switch (f.type) {
    case "text":
    case "textarea": {
      const { def, cap } = TEXT_CAPS[f.type];
      const max = f.max_length ?? def;
      if (!isInt(max) || max < 1 || max > cap)
        fail(`${path}.max_length`, `must be an integer 1-${cap}`);
      const min = f.min_length ?? 0;
      if (!isInt(min) || min < 0 || min > max)
        fail(
          `${path}.min_length`,
          "must be an integer between 0 and max_length",
        );
      out.max_length = max;
      if (min > 0) out.min_length = min;
      break;
    }
    case "select": {
      if (
        !Array.isArray(f.options) ||
        f.options.length < 1 ||
        f.options.length > LIMITS.options
      ) {
        fail(
          `${path}.options`,
          `must be an array of 1-${LIMITS.options} items`,
        );
      }
      const seen = new Set();
      out.options = f.options.map((o, i) => {
        const p = `${path}.options[${i}]`;
        if (
          !isObj(o) ||
          Object.keys(o).some((k) => !["value", "label"].includes(k))
        )
          fail(p, "must be { value, label }");
        if (typeof o.value !== "string" || !o.value || o.value.length > 50)
          fail(`${p}.value`, "must be a string of 1-50 characters");
        if (
          typeof o.label !== "string" ||
          !o.label.trim() ||
          o.label.length > 100
        )
          fail(`${p}.label`, "must be 1-100 characters");
        if (seen.has(o.value)) fail(`${p}.value`, "duplicate value");
        seen.add(o.value);
        return { value: o.value, label: o.label.trim() };
      });
      break;
    }
    case "number": {
      for (const k of ["min", "max"]) {
        if (f[k] !== undefined && !Number.isFinite(f[k]))
          fail(`${path}.${k}`, "must be a number");
      }
      if (f.min !== undefined && f.max !== undefined && f.min > f.max)
        fail(`${path}.min`, "must be <= max");
      if (f.integer !== undefined && typeof f.integer !== "boolean")
        fail(`${path}.integer`, "must be a boolean");
      if (f.min !== undefined) out.min = f.min;
      if (f.max !== undefined) out.max = f.max;
      if (f.integer) out.integer = true;
      break;
    }

    case "list": {
      const min = f.min ?? 0;
      const max = f.max ?? LIMITS.maxListItems;

      if (!isInt(min) || min < 0 || min > LIMITS.maxListItems) {
        fail(`${path}.min`, `must be an integer 0-${LIMITS.maxListItems}`);
      }

      if (!isInt(max) || max < 1 || max > LIMITS.maxListItems) {
        fail(`${path}.max`, `must be an integer 1-${LIMITS.maxListItems}`);
      }

      if (min > max) {
        fail(`${path}.min`, "must be <= max");
      }

      if (
        !Array.isArray(f.fields) ||
        f.fields.length < 1 ||
        f.fields.length > LIMITS.listFields
      ) {
        fail(
          `${path}.fields`,
          `must be an array of 1-${LIMITS.listFields} fields`,
        );
      }

      out.min = min;
      out.max = max;
      out.fields = normalizeFields(f.fields, `${path}.fields`, {
        inList: true,
      });

      break;
    }
    default:
      break;
  }

  if (f.default !== undefined) {
    if (f.type === "image" || f.type === "list")
      fail(`${path}.default`, `not supported for type "${f.type}"`);
    const r = fieldJoi(out, false).validate(f.default);
    if (r.error) fail(`${path}.default`, r.error.message);
    out.default = r.value;
  }

  return out;
}

function normalizeFields(fields, path, { inList }) {
  const seen = new Set();
  return fields.map((f, i) => {
    const out = normalizeField(f, `${path}[${i}]`, { inList });
    if (seen.has(out.key))
      fail(`${path}[${i}].key`, `duplicate key "${out.key}"`);
    seen.add(out.key);
    return out;
  });
}

// Mengembalikan schema yang sudah dinormalisasi (default eksplisit). Dilempar 400 TEMPLATE_SCHEMA_INVALID kalau salah.
export function validateTemplateSchema(schema) {
  if (!isObj(schema)) fail("schema", "must be an object");
  for (const k of Object.keys(schema)) {
    if (!["theme", "sections"].includes(k))
      fail(`schema.${k}`, "unknown property (allowed: theme, sections)");
  }

  const theme = schema.theme ?? [];
  if (!Array.isArray(theme) || theme.length > LIMITS.themeFields) {
    fail(
      "schema.theme",
      `must be an array of up to ${LIMITS.themeFields} fields`,
    );
  }
  if (
    !Array.isArray(schema.sections) ||
    schema.sections.length < 1 ||
    schema.sections.length > LIMITS.sections
  ) {
    fail(
      "schema.sections",
      `must be an array of 1-${LIMITS.sections} sections`,
    );
  }

  const seen = new Set();
  const sections = schema.sections.map((s, i) => {
    const p = `schema.sections[${i}]`;
    if (!isObj(s)) fail(p, "must be an object");
    for (const k of Object.keys(s)) {
      if (!["key", "label", "help", "fields"].includes(k))
        fail(`${p}.${k}`, "unknown property");
    }
    if (typeof s.key !== "string" || !KEY_RE.test(s.key))
      fail(`${p}.key`, "must match ^[a-z][a-z0-9_]{0,39}$");
    if (seen.has(s.key)) fail(`${p}.key`, `duplicate key "${s.key}"`);
    seen.add(s.key);
    if (typeof s.label !== "string" || !s.label.trim() || s.label.length > 100)
      fail(`${p}.label`, "must be 1-100 characters");
    if (
      s.help !== undefined &&
      (typeof s.help !== "string" || s.help.length > 300)
    )
      fail(`${p}.help`, "must be a string up to 300 characters");
    if (
      !Array.isArray(s.fields) ||
      s.fields.length < 1 ||
      s.fields.length > LIMITS.fieldsPerSection
    ) {
      fail(
        `${p}.fields`,
        `must be an array of 1-${LIMITS.fieldsPerSection} fields`,
      );
    }
    const out = { key: s.key, label: s.label.trim() };
    if (s.help) out.help = s.help;
    out.fields = normalizeFields(s.fields, `${p}.fields`, { inList: false });
    return out;
  });

  const result = {
    theme: normalizeFields(theme, "schema.theme", { inList: false }),
    sections,
  };
  if (Buffer.byteLength(JSON.stringify(result)) > LIMITS.schemaBytes) {
    fail("schema", `too large (max ${LIMITS.schemaBytes} bytes)`);
  }
  return result;
}

// ----------------------------- validasi isi compro -----------------------------

// strict = false -> simpan draft (field wajib & minimal panjang belum dipaksa, "" / null = dikosongkan)
// strict = true  -> publish (field wajib harus terisi)
function fieldJoi(f, strict) {
  let j;
  switch (f.type) {
    case "text":
    case "textarea":
      j = Joi.string().trim().max(f.max_length);
      if (strict && f.min_length) j = j.min(f.min_length);
      break;
    case "url":
      j = Joi.string()
        .trim()
        .max(2048)
        .uri({ scheme: ["http", "https"] }); // bukan javascript:
      break;
    case "email":
      j = Joi.string()
        .trim()
        .max(254)
        .email({ tlds: { allow: false } });
      break;
    case "phone":
      j = Joi.string().trim().pattern(PHONE_RE);
      break;
    case "color":
      j = Joi.string().pattern(HEX_RE);
      break;
    case "select":
      j = Joi.string().valid(...f.options.map((o) => o.value));
      break;
    case "boolean":
      j = Joi.boolean();
      break;
    case "number":
      j = Joi.number();
      if (f.integer) j = j.integer();
      if (f.min !== undefined) j = j.min(f.min);
      if (f.max !== undefined) j = j.max(f.max);
      break;
    case "image":
      j = Joi.string().uuid(); // id asset milik user, dicek terpisah
      break;
    case "list": {
      let arr = Joi.array().items(objectJoi(f.fields, strict)).max(f.max);

      if (strict && (f.min > 0 || f.required)) {
        arr = arr.min(Math.max(f.min, 1));
      }

      return strict && f.required ? arr.required() : arr.allow(null).optional();
    }
    default:
      throw new Error(`unknown field type ${f.type}`);
  }
  return strict && f.required ? j.required() : j.allow("", null).optional();
}

function objectJoi(fields, strict) {
  return Joi.object(
    Object.fromEntries(fields.map((f) => [f.key, fieldJoi(f, strict)])),
  );
}

const hasRequired = (fields) =>
  fields.some((f) => f.required || (f.type === "list" && f.min > 0));

function sectionJoi(fields, strict) {
  const j = objectJoi(fields, strict);
  return strict && hasRequired(fields) ? j.required() : j.optional();
}

export function buildContentValidator(schema, strict) {
  const sections = Object.fromEntries(
    schema.sections.map((s) => [s.key, sectionJoi(s.fields, strict)]),
  );
  const anySectionRequired = schema.sections.some((s) => hasRequired(s.fields));
  return Joi.object({
    theme: sectionJoi(schema.theme, strict),
    sections:
      strict && anySectionRequired
        ? Joi.object(sections).required()
        : Joi.object(sections).optional(),
  });
}

// Isi default (mis. warna bawaan template) untuk field yang belum diisi.
function applyDefaults(schema, content) {
  const fill = (fields, target) => {
    for (const f of fields) {
      if (f.default !== undefined && target[f.key] === undefined)
        target[f.key] = f.default;
    }
  };

  if (schema.theme.some((f) => f.default !== undefined)) {
    content.theme = isObj(content.theme) ? content.theme : {};
    fill(schema.theme, content.theme);
  }
  for (const s of schema.sections) {
    if (!s.fields.some((f) => f.default !== undefined)) continue;
    content.sections = isObj(content.sections) ? content.sections : {};
    content.sections[s.key] = isObj(content.sections[s.key])
      ? content.sections[s.key]
      : {};
    fill(s.fields, content.sections[s.key]);
  }
}

// stripUnknown = true: key yang sudah nggak ada di schema (mis. field dihapus super admin
// setelah user menyimpan draft) dibuang diam-diam. Dipakai saat publish; saat simpan
// draft key asing tetap ditolak supaya salah ketik di frontend ketahuan.
export function validateContent(
  schema,
  content,
  { strict, stripUnknown = false },
) {
  if (!isObj(content)) {
    throw new ResponseError(400, "COMPANY_PROFILE_INVALID", {
      errors: [{ path: "", type: "object.base" }],
    });
  }
  if (Buffer.byteLength(JSON.stringify(content)) > CONTENT_MAX_BYTES) {
    throw new ResponseError(400, "CONTENT_TOO_LARGE", {
      max_bytes: CONTENT_MAX_BYTES,
    });
  }

  const draft = structuredClone(content);
  applyDefaults(schema, draft);

  const { error, value } = buildContentValidator(schema, strict).validate(
    draft,
    {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: stripUnknown ? { objects: true, arrays: false } : false,
    },
  );
  if (error) {
    throw new ResponseError(
      400,
      strict ? "COMPANY_PROFILE_INCOMPLETE" : "COMPANY_PROFILE_INVALID",
      {
        errors: error.details.map((d) => ({
          path: d.path.join("."),
          type: d.type,
          ...(d.context?.limit !== undefined && { limit: d.context.limit }),
        })),
      },
    );
  }
  return value;
}

// Semua id foto yang dipakai di isi compro (untuk dicek kepemilikannya).
export function collectImageIds(schema, content) {
  const ids = [];
  const walk = (fields, obj) => {
    if (!isObj(obj)) return;
    for (const f of fields) {
      const v = obj[f.key];
      if (v === undefined || v === null || v === "") continue;
      if (f.type === "image") ids.push(v);
      else if (f.type === "list" && Array.isArray(v))
        v.forEach((item) => walk(f.fields, item));
    }
  };
  walk(schema.theme, content.theme);
  for (const s of schema.sections) walk(s.fields, content.sections?.[s.key]);
  return ids;
}
