// Taruh sebagai components/user/compro/compro-edit-model.js
// Alamat (path) di tampilan -> isian apa yang dibuka di panel edit.

import { sectionList, themeFields } from "./compro-content-model.js";

/**
 * path: ["theme"] | ["theme","font"] | ["sections","hero"] | ["sections","hero","title"] |
 *       ["sections","gallery","items"] | ["sections","gallery","items",2,"caption"]
 * -> { fields, valuesPath } : isian yang ditampilkan, dan alamat objek tempat nilainya berada.
 *    null kalau alamat tidak ada di schema template.
 */
export function resolveEditTarget(schema, path) {
  let fields;
  let idx;

  if (path[0] === "theme") {
    fields = themeFields(schema);
    if (path.length === 1)
      return fields.length ? { fields, valuesPath: ["theme"] } : null;
    idx = 1;
  } else if (path[0] === "sections") {
    const section = sectionList(schema).find((s) => s.key === path[1]);
    if (!section) return null;
    fields = section.fields ?? [];
    if (path.length === 2) return { fields, valuesPath: path.slice(0, 2) };
    idx = 2;
  } else {
    return null;
  }

  let field = null;
  let lastKeyIdx = idx;
  for (; idx < path.length; idx++) {
    const part = path[idx];
    if (typeof part === "number") {
      if (field?.type !== "list") return null;
      fields = field.fields ?? [];
      field = null;
      continue;
    }
    if (field) return null; // setelah isian non-list tidak boleh ada kunci lagi; setelah list harus indeks
    field = fields.find((f) => f.key === part) ?? null;
    if (!field) return null;
    lastKeyIdx = idx;
  }
  if (!field) return null;
  return { fields: [field], valuesPath: path.slice(0, lastKeyIdx) };
}
