// Taruh di components/user/compro-content-model.js
//
// Fungsi murni untuk isi compro (content): nilai awal, pembersihan sebelum dikirim, pindah template,
// dan membaca error dari backend. Bentuk content:
//   { theme: { key: nilai }, sections: { sectionKey: { fieldKey: nilai } } }
// Field `list` = array objek; field `image` = id foto.

export const isEmpty = (v) =>
  v === null ||
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0);

export const themeFields = (schema) =>
  Array.isArray(schema?.theme) ? schema.theme : [];
export const sectionList = (schema) =>
  Array.isArray(schema?.sections) ? schema.sections : [];

// ---- baca / tulis nilai di dalam objek bertingkat (tidak mengubah objek asal) ----

export function getIn(obj, path) {
  return path.reduce(
    (cur, k) => (cur === null || cur === undefined ? undefined : cur[k]),
    obj,
  );
}

export function setIn(obj, path, value) {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  const base = obj ?? (typeof head === "number" ? [] : {});
  const copy = Array.isArray(base) ? [...base] : { ...base };
  copy[head] = setIn(base[head], rest, value);
  return copy;
}

// Item baru di list: tiap field bernilai default-nya (kalau ada).
export function newListItem(fields) {
  const item = {};
  for (const f of fields) {
    if (f.default !== undefined && f.type !== "list" && f.type !== "image")
      item[f.key] = f.default;
  }
  return item;
}

// ---- bersihkan sebelum dikirim ----
// Hanya key dari schema yang dikirim (backend menolak key asing), "" -> null, angka -> number.

function cleanValue(f, v) {
  switch (f.type) {
    case "list":
      return Array.isArray(v)
        ? v.map((item) => cleanGroup(f.fields ?? [], item))
        : [];
    case "boolean":
      return typeof v === "boolean" ? v : null;
    case "number": {
      if (v === "" || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    }
    default: {
      if (typeof v === "string") return v.trim() === "" ? null : v.trim();
      return v ?? null;
    }
  }
}

function cleanGroup(fields, obj) {
  const out = {};
  for (const f of fields) {
    const v = obj?.[f.key];
    if (v !== undefined) out[f.key] = cleanValue(f, v);
  }
  return out;
}

export function cleanContent(schema, content) {
  const out = {};
  if (themeFields(schema).length > 0)
    out.theme = cleanGroup(themeFields(schema), content?.theme);
  out.sections = {};
  for (const s of sectionList(schema)) {
    out.sections[s.key] = cleanGroup(
      s.fields ?? [],
      content?.sections?.[s.key],
    );
  }
  return out;
}

// ---- pindah template: salin field yang key dan tipenya sama ----

function migrateGroup(oldFields, oldObj, newFields, label, dropped) {
  const out = {};
  const carried = new Set();

  for (const nf of newFields) {
    const of = oldFields.find((o) => o.key === nf.key && o.type === nf.type);
    if (!of) continue;
    const ov = oldObj?.[nf.key];
    if (isEmpty(ov)) continue;

    if (nf.type === "select") {
      const ok = (nf.options ?? []).some((o) => o.value === ov);
      if (!ok) continue; // nilai tidak ada di pilihan baru: dihitung terbuang
    } else if (nf.type === "list") {
      const limit = nf.max ?? 50;
      const items = ov
        .slice(0, limit)
        .map((item, i) =>
          migrateGroup(
            of.fields ?? [],
            item,
            nf.fields ?? [],
            `${label} → ${nf.label} #${i + 1}`,
            dropped,
          ),
        );
      if (ov.length > limit)
        dropped.push(`${label} → ${nf.label} (item ke-${limit + 1} dst.)`);
      out[nf.key] = items;
      carried.add(nf.key);
      continue;
    }
    out[nf.key] = ov;
    carried.add(nf.key);
  }

  for (const of of oldFields) {
    if (!carried.has(of.key) && !isEmpty(oldObj?.[of.key])) {
      dropped.push(`${label} → ${of.label ?? of.key}`);
    }
  }
  return out;
}

/** -> { content, dropped: string[] } ; dropped = isian yang tidak bisa dibawa ke template baru. */
export function migrateContent(oldSchema, oldContent, newSchema) {
  const dropped = [];
  const content = {};

  if (themeFields(newSchema).length > 0) {
    content.theme = migrateGroup(
      themeFields(oldSchema),
      oldContent?.theme,
      themeFields(newSchema),
      "Tampilan",
      dropped,
    );
  } else {
    for (const of of themeFields(oldSchema)) {
      if (!isEmpty(oldContent?.theme?.[of.key]))
        dropped.push(`Tampilan → ${of.label ?? of.key}`);
    }
  }

  content.sections = {};
  for (const ns of sectionList(newSchema)) {
    const os = sectionList(oldSchema).find((s) => s.key === ns.key);
    content.sections[ns.key] = os
      ? migrateGroup(
          os.fields ?? [],
          oldContent?.sections?.[ns.key],
          ns.fields ?? [],
          ns.label,
          dropped,
        )
      : {};
  }
  for (const os of sectionList(oldSchema)) {
    if (sectionList(newSchema).some((s) => s.key === os.key)) continue;
    for (const of of os.fields ?? []) {
      if (!isEmpty(oldContent?.sections?.[os.key]?.[of.key]))
        dropped.push(`${os.label} → ${of.label ?? of.key}`);
    }
  }
  return { content, dropped };
}

// ---- error dari backend (COMPANY_PROFILE_INVALID / _INCOMPLETE) ----

const TYPE_TEXT = {
  "any.required": () => "wajib diisi",
  "string.empty": () => "wajib diisi",
  "string.max": (l) => `maksimal ${l} karakter`,
  "string.min": (l) => `minimal ${l} karakter`,
  "string.uri": () => "harus berupa tautan http(s)",
  "string.email": () => "email tidak valid",
  "string.pattern.base": () => "format tidak sesuai",
  "any.only": () => "pilihan tidak valid",
  "object.unknown": () => "isian tidak dikenal",
  "array.max": (l) => `maksimal ${l} item`,
  "array.min": (l) => `minimal ${l} item`,
  "number.min": (l) => `minimal ${l}`,
  "number.max": (l) => `maksimal ${l}`,
};

export const errorText = (e) =>
  (TYPE_TEXT[e.type] ?? (() => `tidak valid (${e.type})`))(e.limit);

// "sections.gallery.items[0].image" dan "sections.gallery.items.0.image" dianggap sama.
export const normalizePath = (path) =>
  String(path ?? "").replace(/\[(\d+)\]/g, ".$1");

/**
 * Error API -> { errors: Map(path -> teks), list: [{ path, text }] }.
 * `details` kubaca di body.errors.details atau body.details (lokasi persisnya kutebak, cek tab Network).
 */
export function parseContentErrors(err) {
  const body = err?.response?.data;
  const details = body?.errors?.details ?? body?.details;
  const raw = Array.isArray(details?.errors) ? details.errors : [];
  const errors = new Map();
  const list = [];
  for (const e of raw) {
    const path = normalizePath(e.path);
    const text = errorText(e);
    if (!errors.has(path)) errors.set(path, text);
    list.push({ path, text });
  }
  return { errors, list };
}

// "sections.hero.title" -> "Hero → Judul" (untuk daftar ringkasan error)
export function describePath(schema, path) {
  const parts = normalizePath(path).split(".");
  const names = [];
  let fields;

  if (parts[0] === "theme") {
    names.push("Tampilan");
    fields = themeFields(schema);
    parts.splice(0, 1);
  } else if (parts[0] === "sections") {
    const s = sectionList(schema).find((x) => x.key === parts[1]);
    names.push(s?.label ?? parts[1] ?? "");
    fields = s?.fields ?? [];
    parts.splice(0, 2);
  } else {
    return path;
  }

  while (parts.length > 0) {
    const part = parts.shift();
    if (/^\d+$/.test(part)) {
      names.push(`#${Number(part) + 1}`);
      continue;
    }
    const f = (fields ?? []).find((x) => x.key === part);
    names.push(f?.label ?? part);
    fields = f?.fields;
  }
  return names.filter(Boolean).join(" → ");
}
