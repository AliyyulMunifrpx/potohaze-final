// Taruh di components/collage/collage-editor-model.js
//
// Model editor: posisi dalam PIKSEL (angka dari Canva), tiap properti bisa ditandai "User bisa ubah".
// compileTemplate() mengubahnya jadi { fields, layout } yang diterima backend:
//  - x, y, w, h piksel -> persen kanvas (x, w dibagi lebar; y, h dibagi tinggi)
//  - properti yang ditandai "User bisa ubah" -> dibuatkan field + { bind }

export const TYPE_LABEL = {
  photo: "Foto",
  text: "Teks",
  box: "Kotak",
  image: "Gambar",
};

export const DEFAULT_LABEL = {
  value: "Teks",
  color: "Warna",
  visible: "Tampilkan",
  italic: "Miring",
  uppercase: "Huruf besar",
  border_color: "Warna bingkai",
  background: "Warna latar",
  font: "Font",
};

// Pilihan font bawaan saat toggle "User bisa ubah" font dinyalakan. `value` dipakai langsung sebagai
// nama font di canvas (bukan kode seperti "sans" di contoh compro), jadi harus nama font sungguhan
// yang sudah dimuat di aplikasi. Tiga ini adalah font generik yang selalu ada di browser.
export const DEFAULT_FONT_OPTIONS = [
  { value: "sans-serif", label: "Sans-serif" },
  { value: "serif", label: "Serif" },
  { value: "monospace", label: "Monospace" },
];

// Aturan nama font dari backend: huruf, angka, spasi, _ dan -, maks 50
const FONT_NAME = /^[A-Za-z0-9 _-]{1,50}$/;

// Backend hanya punya satu perpustakaan gambar. Peran gambar dibedakan lewat awalan nama:
// gambar dekorasi (tanpa awalan), foto contoh slot, dan thumbnail daftar user.
export const THUMB_PREFIX = "Thumbnail: ";
export const SAMPLE_PREFIX = "Contoh: ";
export const isReservedAsset = (a) => {
  const n = String(a?.name ?? "");
  return n.startsWith(THUMB_PREFIX) || n.startsWith(SAMPLE_PREFIX);
};

// "decoration" | "sample" | "thumbnail", dibaca dari awalan nama
export const getAssetRole = (a) => {
  const n = String(a?.name ?? "");
  if (n.startsWith(THUMB_PREFIX)) return "thumbnail";
  if (n.startsWith(SAMPLE_PREFIX)) return "sample";
  return "decoration";
};

const ID_PREFIX = {
  photo: "foto",
  text: "teks",
  box: "kotak",
  image: "gambar",
};

// Input angka disimpan sebagai string (supaya bisa dikosongkan saat mengetik); ubah di sini.
export const num = (v, fallback) => {
  if (v === "" || v === null || v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const round3 = (n) => Math.round(n * 1000) / 1000;
const pct = (px, total) => round3((num(px, 0) / total) * 100);
const rid = () => Math.random().toString(36).slice(2, 10);

function nextId(type, elements) {
  const used = new Set(elements.map((e) => e.id));
  for (let i = 1; ; i += 1) {
    const id = `${ID_PREFIX[type]}${i}`; // cocok dengan ^[a-z][a-z0-9_]{0,39}$
    if (!used.has(id)) return id;
  }
}

export function newElement(type, model) {
  const W = num(model.canvas.width, 1080);
  const base = {
    uid: rid(),
    id: nextId(type, model.elements),
    type,
    x: 60,
    y: 60,
    w: 300,
    h: 300,
    rotation: 0,
    opacity: 1,
    edit: {}, // { [prop]: { on, label, fieldType } }
  };

  switch (type) {
    case "photo":
      return {
        ...base,
        w: Math.max(100, Math.min(480, W - 120)),
        h: 480,
        fit: "cover",
        shape: "rect",
        radius: 0,
        border_width: 0,
        border_color: "#ffffff",
        sample: "", // id gambar foto contoh slot ini ("" = tanpa)
      };
    case "text":
      return {
        ...base,
        w: Math.max(100, W - 120),
        h: 100,
        value: "Teks baru",
        size: 56,
        font: "",
        weight: "normal",
        italic: false,
        color: "#222222",
        align: "center",
        valign: "middle",
        uppercase: false,
        line_height: 1.2,
      };
    case "box":
      return { ...base, color: "#d4af37", shape: "rect", radius: 0 };
    case "image":
      return { ...base, asset: "", fit: "contain" };
    default:
      return base;
  }
}
/** Salinan elemen dengan uid dan id baru, digeser offset px. */
export function cloneElement(el, model, offset = 30) {
  const copy = JSON.parse(JSON.stringify(el));
  copy.uid = rid();
  copy.id = nextId(el.type, model.elements);
  copy.x = round3(num(el.x, 0) + offset);
  copy.y = round3(num(el.y, 0) + offset);
  return copy;
}
export function initialModel() {
  const base = {
    canvas: { width: 1080, height: 1350, background: "#ffffff", edit: {} },
    elements: [],
  };
  const foto = { ...newElement("photo", base), x: 60, y: 60, w: 960, h: 800 };
  const judul = {
    ...newElement("text", { ...base, elements: [foto] }),
    x: 60,
    y: 1210,
    w: 960,
    h: 100,
    value: "Wisuda 2026",
    weight: "bold",
    edit: { value: { on: true, label: "Judul Acara", fieldType: "text" } },
  };
  return { ...base, elements: [foto, judul] };
}

/** Ubah model editor jadi { fields, layout } sesuai format backend. */
export function compileTemplate(model) {
  const W = Math.max(1, num(model.canvas.width, 1080));
  const H = Math.max(1, num(model.canvas.height, 1350));
  const fields = [];

  // Kalau "User bisa ubah" aktif: buat field baru (default = nilai statis) dan kembalikan { bind }.
  // Kalau tidak: kembalikan nilai statisnya.
  const prop = (owner, name, staticValue, fieldType, extra = {}) => {
    const cfg = owner.edit?.[name];
    if (!cfg?.on) return staticValue;
    const key = `${owner.id}_${name}`;
    fields.push({
      key,
      type: fieldType,
      label: (cfg.label || "").trim() || DEFAULT_LABEL[name],
      ...extra, // mis. { options } untuk field select
      default: staticValue,
    });
    return { bind: key };
  };

  const canvas = {
    width: Math.round(W),
    height: Math.round(H),
    background: prop(
      { id: "canvas", edit: model.canvas.edit },
      "background",
      model.canvas.background,
      "color",
    ),
  };

  let slot = 0;
  const elements = model.elements.map((el) => {
    const out = {
      id: el.id,
      type: el.type,
      x: pct(el.x, W),
      y: pct(el.y, H),
      w: pct(el.w, W),
      h: pct(el.h, H),
    };
    const rotation = num(el.rotation, 0);
    if (rotation) out.rotation = rotation;
    const opacity = num(el.opacity, 1);
    if (opacity !== 1) out.opacity = opacity;
    if (el.edit?.visible?.on)
      out.visible = prop(el, "visible", true, "boolean");

    if (el.type === "photo") {
      slot += 1; // slot otomatis 1..n sesuai urutan, tanpa lubang
      out.slot = slot;
      out.fit = el.fit;
      out.shape = el.shape;
      out.radius = num(el.radius, 0);
      out.border_width = num(el.border_width, 0);
      out.border_color = prop(el, "border_color", el.border_color, "color");
      out.sample = el.sample || null;
    } else if (el.type === "text") {
      const valueType =
        el.edit?.value?.fieldType === "textarea" ? "textarea" : "text";
      out.value = prop(el, "value", String(el.value ?? ""), valueType);
      out.size = num(el.size, 40);
      const staticFont = (el.font || "").trim();
      if (el.edit?.font?.on) {
        // Font jadi dropdown untuk user: field `select` dengan options { value, label }.
        // `default` harus salah satu opsi, jadi font awal ditambahkan ke daftar kalau belum ada.
        const def = staticFont || "sans-serif";
        const options = (el.edit.font.options ?? [])
          .map((o) => ({
            value: (o.value ?? "").trim(),
            label: (o.label ?? "").trim(),
          }))
          .filter((o) => o.value)
          .map((o) => ({ value: o.value, label: o.label || o.value }));
        if (!options.some((o) => o.value === def))
          options.unshift({ value: def, label: def });
        out.font = prop(el, "font", def, "select", { options });
      } else if (staticFont) {
        out.font = staticFont;
      }
      out.weight = el.weight;
      out.italic = prop(el, "italic", !!el.italic, "boolean");
      out.color = prop(el, "color", el.color, "color");
      out.align = el.align;
      out.valign = el.valign;
      out.uppercase = prop(el, "uppercase", !!el.uppercase, "boolean");
      out.line_height = num(el.line_height, 1.2);
    } else if (el.type === "box") {
      out.color = prop(el, "color", el.color, "color");
      out.shape = el.shape;
      out.radius = num(el.radius, 0);
    } else if (el.type === "image") {
      out.asset = el.asset;
      out.fit = el.fit;
    }
    return out;
  });

  return { fields, layout: { canvas, elements } };
}

// ---------- Impor: template dari backend -> model editor (untuk halaman edit) ----------

const KNOWN_TYPES = ["photo", "text", "box", "image"];
const isBind = (v) => v && typeof v === "object" && "bind" in v;

// z kecil di belakang; kalau sama, urutan array. Editor menyimpan urutan itu sebagai urutan daftar.
function orderedElements(layout) {
  return (layout?.elements ?? [])
    .map((el, i) => ({ el, i }))
    .sort((a, b) => (a.el.z ?? a.i) - (b.el.z ?? b.i) || a.i - b.i)
    .map(({ el }) => el);
}

/** Ubah { fields, layout } dari backend (persen, dengan bind) jadi model editor (piksel, dengan toggle). */
export function fromTemplate(template) {
  const fields = Array.isArray(template?.fields) ? template.fields : [];
  const fieldByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const layout = template?.layout ?? {};
  const cv = layout.canvas ?? {};
  const W = num(cv.width, 1080);
  const H = num(cv.height, 1350);

  // Properti yang bisa berupa { bind }: kalau bind, aktifkan "User bisa ubah" dengan label field itu,
  // dan pakai `default` field sebagai nilai statisnya.
  const read = (owner, name, raw, fallback) => {
    if (isBind(raw)) {
      const f = fieldByKey[raw.bind];
      owner.edit[name] = {
        on: true,
        label: f?.label ?? "",
        fieldType: f?.type === "textarea" ? "textarea" : "text",
      };
      return f?.default ?? fallback;
    }
    return raw ?? fallback;
  };

  const canvas = { width: W, height: H, background: "#ffffff", edit: {} };
  canvas.background = read(canvas, "background", cv.background, "#ffffff");

  const toPx = (p, total) => round3((num(p, 0) / 100) * total);

  const elements = orderedElements(layout)
    .filter((el) => KNOWN_TYPES.includes(el.type))
    .map((el) => {
      const out = {
        uid: rid(),
        id: el.id,
        type: el.type,
        x: toPx(el.x, W),
        y: toPx(el.y, H),
        w: toPx(el.w, W),
        h: toPx(el.h, H),
        rotation: el.rotation ?? 0,
        opacity: el.opacity ?? 1,
        edit: {},
      };
      if (isBind(el.visible)) {
        out.edit.visible = {
          on: true,
          label: fieldByKey[el.visible.bind]?.label ?? "",
        };
      }

      if (el.type === "photo") {
        out.fit = el.fit ?? "cover";
        out.shape = el.shape ?? "rect";
        out.radius = el.radius ?? 0;
        out.border_width = el.border_width ?? 0;
        out.border_color = read(
          out,
          "border_color",
          el.border_color,
          "#ffffff",
        );
        out.sample = el.sample ?? "";
      } else if (el.type === "text") {
        out.value = String(read(out, "value", el.value, ""));
        out.size = el.size ?? 40;
        if (isBind(el.font)) {
          // font yang terhubung ke field: nilai awal jadi font tetap, daftar opsinya jadi pilihan user
          const f = fieldByKey[el.font.bind];
          out.font = f?.default ?? "";
          out.edit.font = {
            on: true,
            label: f?.label ?? "",
            options: Array.isArray(f?.options)
              ? f.options.map((o) => ({
                  value: String(o.value ?? ""),
                  label: String(o.label ?? o.value ?? ""),
                }))
              : [],
          };
        } else {
          out.font = el.font ?? "";
        }
        out.weight = el.weight ?? "normal";
        out.italic = !!read(out, "italic", el.italic, false);
        out.color = read(out, "color", el.color, "#000000");
        out.align = el.align ?? "left";
        out.valign = el.valign ?? "top";
        out.uppercase = !!read(out, "uppercase", el.uppercase, false);
        out.line_height = el.line_height ?? 1.2;
      } else if (el.type === "box") {
        out.color = read(out, "color", el.color, "#000000");
        out.shape = el.shape ?? "rect";
        out.radius = el.radius ?? 0;
      } else if (el.type === "image") {
        out.asset = el.asset ?? "";
        out.fit = el.fit ?? "contain";
      }
      return out;
    });

  return { canvas, elements };
}

/** Hal-hal dari template yang akan berubah atau hilang kalau disimpan lewat editor ini. */
export function getImportWarnings(template) {
  const warnings = [];
  const fields = Array.isArray(template?.fields) ? template.fields : [];
  const fieldByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const layout = template?.layout ?? {};
  const elements = orderedElements(layout);

  const uses = {}; // key field -> berapa kali di-bind
  const count = (v) => {
    if (isBind(v)) uses[v.bind] = (uses[v.bind] ?? 0) + 1;
  };
  count(layout.canvas?.background);

  for (const el of elements) {
    for (const p of [
      "visible",
      "value",
      "color",
      "border_color",
      "italic",
      "uppercase",
      "font",
    ]) {
      count(el[p]);
    }
    if (!KNOWN_TYPES.includes(el.type)) {
      warnings.push(
        `Elemen "${el.id}" bertipe tidak dikenal dan akan dihapus.`,
      );
    }
    if (el.visible === false) {
      warnings.push(
        `Elemen "${el.id}" disembunyikan permanen (visible: false) dan akan tampil lagi.`,
      );
    }
    if (isBind(el.visible) && fieldByKey[el.visible.bind]?.default === false) {
      warnings.push(
        `Elemen "${el.id}" awalnya tersembunyi (field-nya default false); di editor ini awalnya tampil.`,
      );
    }
    if (isBind(el.font) && fieldByKey[el.font.bind]?.type !== "select") {
      warnings.push(
        `Font elemen "${el.id}" terhubung ke field teks bebas; di editor ini jadi dropdown dengan nilai awal itu saja (tambahkan pilihan lain kalau perlu).`,
      );
    }
    if (isBind(el.value) && fieldByKey[el.value.bind]?.type === "select") {
      warnings.push(
        `Teks elemen "${el.id}" memakai field pilihan (select); di editor ini jadi input teks.`,
      );
    }
  }

  const unused = fields.filter((f) => !uses[f.key]);
  if (unused.length) {
    warnings.push(
      `Field yang tidak dipakai elemen mana pun akan hilang: ${unused.map((f) => f.key).join(", ")}.`,
    );
  }
  const shared = Object.entries(uses)
    .filter(([, n]) => n > 1)
    .map(([k]) => k);
  if (shared.length) {
    warnings.push(
      `Field yang dipakai lebih dari satu elemen akan dipecah jadi field sendiri-sendiri: ${shared.join(", ")}.`,
    );
  }

  const slots = elements.filter((e) => e.type === "photo").map((e) => e.slot);
  if (slots.some((s, i) => i > 0 && s < slots[i - 1])) {
    warnings.push(
      "Urutan slot foto tidak sama dengan urutan elemen; slot akan mengikuti urutan di daftar.",
    );
  }
  return warnings;
}

/** Daftar masalah yang harus dibereskan sebelum disimpan (kosong = aman). */
export function getModelProblems(model) {
  const problems = [];
  const W = num(model.canvas.width, 0);
  const H = num(model.canvas.height, 0);
  if (W < 200 || W > 4000 || H < 200 || H > 4000) {
    problems.push("Ukuran kanvas harus 200-4000 px.");
  }
  if (!model.elements.some((e) => e.type === "photo")) {
    problems.push("Minimal satu elemen Foto.");
  }
  if (model.elements.length > 60) problems.push("Maksimal 60 elemen.");

  for (const el of model.elements) {
    if (el.type === "image" && !el.asset)
      problems.push(`${el.id}: pilih gambarnya dulu.`);
    if (el.type === "text") {
      const staticFont = (el.font || "").trim();
      if (staticFont && !FONT_NAME.test(staticFont)) {
        problems.push(
          `${el.id}: nama font hanya boleh huruf, angka, spasi, _ dan - (maks 50).`,
        );
      }
      if (el.edit?.font?.on) {
        const values = (el.edit.font.options ?? [])
          .map((o) => (o.value ?? "").trim())
          .filter(Boolean);
        if (values.length === 0)
          problems.push(`${el.id}: tambahkan minimal satu pilihan font.`);
        if (values.some((v) => !FONT_NAME.test(v))) {
          problems.push(
            `${el.id}: nama font di pilihan hanya boleh huruf, angka, spasi, _ dan - (maks 50).`,
          );
        }
      }
    }
    for (const [name, cfg] of Object.entries(el.edit || {})) {
      if (cfg?.on && !(cfg.label || "").trim()) {
        problems.push(
          `${el.id}: isi nama di form untuk "${DEFAULT_LABEL[name] ?? name}".`,
        );
      }
    }
  }
  if (
    model.canvas.edit?.background?.on &&
    !(model.canvas.edit.background.label || "").trim()
  ) {
    problems.push("Kanvas: isi nama di form untuk warna latar.");
  }

  const { fields } = compileTemplate(model);
  if (fields.length > 30)
    problems.push("Maksimal 30 field yang bisa diubah user.");
  return problems;
}
