// Taruh di components/admin/compro-schema-model.js
//
// Model editor schema compro: admin menyusun theme + section + field lewat form, lalu
// compileSchema() mengubahnya jadi JSON schema yang diterima backend (lihat template-schema.md).
// Semua input angka disimpan sebagai string supaya bisa dikosongkan saat mengetik.

export const FIELD_TYPES = [
  ["text", "Teks satu baris"],
  ["textarea", "Teks panjang"],
  ["url", "Tautan (URL)"],
  ["email", "Email"],
  ["phone", "Telepon"],
  ["color", "Warna"],
  ["select", "Pilihan (dropdown)"],
  ["boolean", "Ya / Tidak"],
  ["number", "Angka"],
  ["image", "Foto"],
  ["list", "Daftar berulang"],
];
export const TYPE_LABEL = Object.fromEntries(FIELD_TYPES);

const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const rid = () => Math.random().toString(36).slice(2, 10);

const numOrNull = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function nextKey(base, taken) {
  const used = new Set(taken);
  for (let i = 1; ; i += 1) {
    const key = `${base}${i}`; // cocok dengan ^[a-z][a-z0-9_]{0,39}$
    if (!used.has(key)) return key;
  }
}

export function newField(type = "text", takenKeys = []) {
  const field = {
    uid: rid(),
    key: nextKey(type, takenKeys),
    type,
    label: "",
    help: "",
    required: false,
    default: type === "boolean" ? false : "",
    min_length: "",
    max_length: "",
    min: "",
    max: "",
    integer: false,
    options: [],
    fields: [],
  };
  if (type === "select") field.options = [{ value: "", label: "" }];
  if (type === "list") field.fields = [newField("text", [])];
  return field;
}

// Ganti tipe field: nilai awal direset (nilai lama belum tentu cocok), dan bagian khusus tipe baru disiapkan.
export function changeFieldType(field, type) {
  return {
    ...field,
    type,
    default: type === "boolean" ? false : "",
    options:
      type === "select" && field.options.length === 0
        ? [{ value: "", label: "" }]
        : field.options,
    fields:
      type === "list" && field.fields.length === 0
        ? [newField("text", [])]
        : field.fields,
  };
}

export function newSection(sections) {
  return {
    uid: rid(),
    key: nextKey(
      "section",
      sections.map((s) => s.key),
    ),
    label: "",
    help: "",
    fields: [],
  };
}

export function initialSchemaModel() {
  const color = {
    ...newField("color", []),
    key: "primary_color",
    label: "Warna utama",
    default: "#111111",
  };
  const title = {
    ...newField("text", []),
    key: "title",
    label: "Judul",
    required: true,
    max_length: "120",
  };
  const cover = {
    ...newField("image", []),
    key: "cover",
    label: "Foto sampul",
  };
  return {
    theme: [color],
    sections: [
      {
        uid: rid(),
        key: "hero",
        label: "Hero",
        help: "",
        fields: [title, cover],
      },
    ],
  };
}

function cleanOptions(options) {
  return options
    .map((o) => ({
      value: (o.value ?? "").trim(),
      label: (o.label ?? "").trim(),
    }))
    .filter((o) => o.value)
    .map((o) => ({ value: o.value, label: o.label || o.value }));
}

export function compileField(f) {
  const out = { key: f.key.trim(), type: f.type, label: f.label.trim() };
  if (f.help.trim()) out.help = f.help.trim();
  if (f.required) out.required = true;

  const put = (name, v) => {
    const n = numOrNull(v);
    if (n !== null) out[name] = n;
  };

  switch (f.type) {
    case "text":
    case "textarea":
      put("min_length", f.min_length);
      put("max_length", f.max_length);
      break;
    case "select":
      out.options = cleanOptions(f.options);
      break;
    case "number":
      put("min", f.min);
      put("max", f.max);
      if (f.integer) out.integer = true;
      break;
    case "list":
      put("min", f.min);
      put("max", f.max);
      out.fields = f.fields.map(compileField);
      break;
    default:
      break;
  }

  // nilai awal: tidak untuk image / list; kosong = tidak dikirim
  if (f.type !== "image" && f.type !== "list") {
    if (f.type === "boolean") {
      if (f.default === true) out.default = true;
    } else if (f.type === "number") {
      const n = numOrNull(f.default);
      if (n !== null) out.default = n;
    } else if (String(f.default ?? "").trim()) {
      out.default = String(f.default).trim();
    }
  }
  return out;
}

export function compileSchema(model) {
  const schema = {};
  if (model.theme.length > 0) schema.theme = model.theme.map(compileField);
  schema.sections = model.sections.map((s) => ({
    key: s.key.trim(),
    label: s.label.trim(),
    ...(s.help.trim() && { help: s.help.trim() }),
    fields: s.fields.map(compileField),
  }));
  return schema;
}

function checkFields(fields, where, problems, maxFields) {
  if (fields.length > maxFields)
    problems.push(`${where}: maksimal ${maxFields} field.`);

  const keys = new Set();
  for (const f of fields) {
    const key = f.key.trim();
    const at = `${where} → ${key || "(tanpa key)"}`;

    if (!KEY_RE.test(key)) {
      problems.push(
        `${at}: key harus huruf kecil / angka / _, diawali huruf, maks 40 karakter.`,
      );
    } else if (keys.has(key)) {
      problems.push(`${at}: key kembar di grup yang sama.`);
    }
    keys.add(key);

    const label = f.label.trim();
    if (!label) problems.push(`${at}: isi label.`);
    else if (label.length > 100)
      problems.push(`${at}: label maksimal 100 karakter.`);
    if (f.help.trim().length > 300)
      problems.push(`${at}: petunjuk maksimal 300 karakter.`);

    if (f.type === "text" || f.type === "textarea") {
      const cap = f.type === "text" ? 500 : 10000;
      const min = numOrNull(f.min_length);
      const max = numOrNull(f.max_length);
      if (min !== null && min < 0)
        problems.push(`${at}: panjang minimal tidak boleh negatif.`);
      if (max !== null && (max < 1 || max > cap)) {
        problems.push(`${at}: panjang maksimal harus 1-${cap}.`);
      }
      if (min !== null && max !== null && min > max) {
        problems.push(`${at}: panjang minimal tidak boleh melebihi maksimal.`);
      }
    }

    if (f.type === "select") {
      const values = f.options
        .map((o) => (o.value ?? "").trim())
        .filter(Boolean);
      if (values.length < 1) problems.push(`${at}: isi minimal satu pilihan.`);
      if (values.length > 30) problems.push(`${at}: maksimal 30 pilihan.`);
      if (new Set(values).size !== values.length)
        problems.push(`${at}: ada nilai pilihan yang kembar.`);
      if (String(f.default ?? "") && !values.includes(f.default)) {
        problems.push(`${at}: nilai awal harus salah satu pilihan.`);
      }
    }

    if (
      f.type === "color" &&
      String(f.default ?? "").trim() &&
      !COLOR_RE.test(String(f.default).trim())
    ) {
      problems.push(`${at}: nilai awal warna harus format #RRGGBB.`);
    }

    if (f.type === "number") {
      const min = numOrNull(f.min);
      const max = numOrNull(f.max);
      const def = numOrNull(f.default);
      if (min !== null && max !== null && min > max)
        problems.push(`${at}: minimal tidak boleh melebihi maksimal.`);
      if (
        def !== null &&
        ((min !== null && def < min) || (max !== null && def > max))
      ) {
        problems.push(`${at}: nilai awal di luar batas minimal / maksimal.`);
      }
      if (def !== null && f.integer && !Number.isInteger(def)) {
        problems.push(`${at}: nilai awal harus bilangan bulat.`);
      }
    }

    if (f.type === "list") {
      const min = numOrNull(f.min);
      const max = numOrNull(f.max);
      if (f.fields.length < 1)
        problems.push(`${at}: daftar butuh minimal satu field.`);
      if (f.fields.some((child) => child.type === "list")) {
        problems.push(`${at}: daftar tidak boleh bersarang di dalam daftar.`);
      }
      if (min !== null && min < 0)
        problems.push(`${at}: jumlah item minimal tidak boleh negatif.`);
      if (max !== null && (max < 1 || max > 50))
        problems.push(`${at}: jumlah item maksimal harus 1-50.`);
      if (min !== null && max !== null && min > max) {
        problems.push(
          `${at}: jumlah item minimal tidak boleh melebihi maksimal.`,
        );
      }
      checkFields(f.fields, at, problems, 15);
    }
  }
}

export function schemaByteSize(model) {
  return new TextEncoder().encode(JSON.stringify(compileSchema(model))).length;
}

/** Daftar masalah yang harus dibereskan sebelum disimpan (kosong = aman). */
export function getSchemaProblems(model) {
  const problems = [];

  if (model.sections.length < 1)
    problems.push("Minimal satu bagian (section).");
  if (model.sections.length > 30) problems.push("Maksimal 30 bagian.");

  checkFields(model.theme, "Tampilan (theme)", problems, 30);

  const sectionKeys = new Set();
  model.sections.forEach((s, i) => {
    const key = s.key.trim();
    const where = `Bagian ${i + 1}${key ? ` (${key})` : ""}`;
    if (!KEY_RE.test(key)) {
      problems.push(
        `${where}: key harus huruf kecil / angka / _, diawali huruf, maks 40 karakter.`,
      );
    } else if (sectionKeys.has(key)) {
      problems.push(`${where}: key bagian kembar.`);
    }
    sectionKeys.add(key);

    if (!s.label.trim()) problems.push(`${where}: isi label.`);
    if (s.help.trim().length > 300)
      problems.push(`${where}: petunjuk maksimal 300 karakter.`);
    checkFields(s.fields, where, problems, 40);
  });

  if (schemaByteSize(model) > 64000) problems.push("Schema melebihi 64 KB.");
  return problems;
}

// ---------------------------------------------------------------------------
// Edit: schema dari server -> model builder
// ---------------------------------------------------------------------------

const str = (v) => (v === undefined || v === null ? "" : String(v));

function fromField(f) {
  const type = f?.type ?? "text";
  const base = newField(type, []);
  const field = {
    ...base,
    key: str(f?.key),
    type,
    label: str(f?.label),
    help: str(f?.help),
    required: f?.required === true,
    min_length: str(f?.min_length),
    max_length: str(f?.max_length),
    min: str(f?.min),
    max: str(f?.max),
    integer: f?.integer === true,
  };

  if (type === "boolean") field.default = f?.default === true;
  else if (type === "image" || type === "list") field.default = "";
  else field.default = str(f?.default);

  if (type === "select") {
    const options = Array.isArray(f?.options)
      ? f.options.map((o) => ({ value: str(o?.value), label: str(o?.label) }))
      : [];
    field.options = options.length > 0 ? options : [{ value: "", label: "" }];
  } else {
    field.options = [];
  }

  field.fields =
    type === "list" && Array.isArray(f?.fields) ? f.fields.map(fromField) : [];
  if (type === "list" && field.fields.length === 0)
    field.fields = [newField("text", [])];

  return field;
}

/** Schema dari server ({ theme, sections }) -> model yang dipakai builder. */
export function fromSchema(schema) {
  return {
    theme: Array.isArray(schema?.theme) ? schema.theme.map(fromField) : [],
    sections: Array.isArray(schema?.sections)
      ? schema.sections.map((s) => ({
          uid: rid(),
          key: str(s?.key),
          label: str(s?.label),
          help: str(s?.help),
          fields: Array.isArray(s?.fields) ? s.fields.map(fromField) : [],
        }))
      : [],
  };
}

// JSON dengan urutan key yang stabil, untuk membandingkan dua schema.
export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

const KNOWN_FIELD_PROPS = new Set([
  "key",
  "type",
  "label",
  "help",
  "required",
  "default",
  "min_length",
  "max_length",
  "min",
  "max",
  "integer",
  "options",
  "fields",
]);
const KNOWN_SECTION_PROPS = new Set(["key", "label", "help", "fields"]);

function unknownPropsIn(fields, where, out) {
  (Array.isArray(fields) ? fields : []).forEach((f) => {
    const at = `${where} → ${f?.key ?? "?"}`;
    Object.keys(f ?? {}).forEach((k) => {
      if (!KNOWN_FIELD_PROPS.has(k)) out.push(`${at}: properti "${k}"`);
    });
    if (f?.type === "list") unknownPropsIn(f.fields, at, out);
  });
}

/**
 * Builder hanya mengenal properti yang ditulis compileSchema(). Properti lain di schema dari server
 * hilang kalau schema disimpan dari builder. (Nilai bawaan yang diisi backend, mis. max_length 200,
 * bukan masalah: itu dikenal builder dan dikirim balik apa adanya.)
 */
export function getSchemaImportWarnings(schema) {
  const unknown = [];
  unknownPropsIn(schema?.theme, "theme", unknown);
  (Array.isArray(schema?.sections) ? schema.sections : []).forEach((s) => {
    const where = `Bagian ${s?.key ?? "?"}`;
    Object.keys(s ?? {}).forEach((k) => {
      if (!KNOWN_SECTION_PROPS.has(k))
        unknown.push(`${where}: properti "${k}"`);
    });
    unknownPropsIn(s?.fields, where, unknown);
  });
  if (unknown.length === 0) return [];
  return [
    `Schema ini punya properti yang tidak dikenali builder dan akan hilang kalau disimpan: ${unknown
      .slice(0, 5)
      .join(
        "; ",
      )}${unknown.length > 5 ? ` (+${unknown.length - 5} lagi)` : ""}.`,
  ];
}
