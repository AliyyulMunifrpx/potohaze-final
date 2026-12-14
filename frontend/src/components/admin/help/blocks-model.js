// Taruh sebagai components/admin/help-blocks-model.js
//
// Model editor untuk `blocks` halaman bantuan (format: block-format.md).
// Baris editor (rows) <-> blok server. Fungsi murni, tanpa React.
//
// Blok server:
//   heading   { type, text (1-150), level 2|3 }
//   paragraph { type, text (1-2000, boleh banyak baris) }
//   list      { type, items: [teks 1-500] (1-50), ordered }
//   callout   { type, text (1-1000), tone info|tip|warning }
//   image     { type, asset (id gambar), caption? (maks 200), alt? (maks 200) }   (respons membawa `url`)

// Path halaman admin bantuan. GANTI kalau rutemu berbeda.
export const ADMIN_HELP_PATH = "/admin/help";

export const KEY_PATTERN = /^[a-z][a-z0-9-]{1,59}$/;

export const LIMITS = {
  title: 100,
  sortOrder: 10000,
  blocks: 100,
  bytes: 64000,
  heading: 150,
  paragraph: 2000,
  listItems: 50,
  listItem: 500,
  callout: 1000,
  caption: 200,
  alt: 200,
};

export const BLOCK_TYPES = [
  { type: "heading", label: "Sub judul" },
  { type: "paragraph", label: "Paragraf" },
  { type: "list", label: "Daftar" },
  { type: "callout", label: "Catatan" },
  { type: "image", label: "Gambar" },
];
export const blockLabel = (type) =>
  BLOCK_TYPES.find((b) => b.type === type)?.label ?? type;

export const TONES = [
  { value: "info", label: "Info" },
  { value: "tip", label: "Tips" },
  { value: "warning", label: "Peringatan" },
];

const uid = () => Math.random().toString(36).slice(2, 10);
const eol = (s) => String(s ?? "").replace(/\r\n?/g, "\n");
const clean = (s) => eol(s).trim();

export function newBlock(type) {
  const base = { uid: uid(), type };
  switch (type) {
    case "heading":
      return { ...base, text: "", level: "2" };
    case "paragraph":
      return { ...base, text: "" };
    case "list":
      return { ...base, ordered: false, items: [{ uid: uid(), text: "" }] };
    case "callout":
      return { ...base, text: "", tone: "info" };
    case "image":
      return { ...base, asset: "", url: null, caption: "", alt: "" };
    default:
      throw new Error(`Tipe blok tidak dikenal: ${type}`);
  }
}

// Blok dari server -> baris editor. `url` (khusus respons) disimpan hanya untuk pratinjau.
export function blocksToRows(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map((b) => {
    switch (b.type) {
      case "heading":
        return {
          uid: uid(),
          type: "heading",
          text: b.text ?? "",
          level: String(b.level ?? 2),
        };
      case "paragraph":
        return { uid: uid(), type: "paragraph", text: b.text ?? "" };
      case "list":
        return {
          uid: uid(),
          type: "list",
          ordered: b.ordered === true,
          items: (b.items ?? []).map((text) => ({
            uid: uid(),
            text: text ?? "",
          })),
        };
      case "callout":
        return {
          uid: uid(),
          type: "callout",
          text: b.text ?? "",
          tone: b.tone ?? "info",
        };
      case "image":
        return {
          uid: uid(),
          type: "image",
          asset: b.asset ?? "",
          url: b.url ?? null,
          caption: b.caption ?? "",
          alt: b.alt ?? "",
        };
      default:
        return { uid: uid(), type: b.type, text: b.text ?? "" }; // tipe asing: tampil apa adanya, ditolak saat validasi
    }
  });
}

// Baris editor -> blocks yang dikirim ke server (tanpa `url`, tanpa uid).
export function compileBlocks(rows) {
  return rows.map((r) => {
    switch (r.type) {
      case "heading":
        return {
          type: "heading",
          text: clean(r.text),
          level: Number(r.level) === 3 ? 3 : 2,
        };
      case "paragraph":
        return { type: "paragraph", text: clean(r.text) };
      case "list":
        return {
          type: "list",
          items: r.items.map((i) => clean(i.text)).filter(Boolean),
          ordered: r.ordered === true,
        };
      case "callout":
        return { type: "callout", text: clean(r.text), tone: r.tone || "info" };
      case "image":
        return {
          type: "image",
          asset: r.asset,
          ...(clean(r.caption) && { caption: clean(r.caption) }),
          ...(clean(r.alt) && { alt: clean(r.alt) }),
        };
      default:
        return { type: r.type };
    }
  });
}

export const blocksByteSize = (blocks) =>
  new TextEncoder().encode(JSON.stringify(blocks)).length;

// Daftar masalah (teks siap tampil) sebelum dikirim. Kosong = aman.
export function getBlockProblems(rows) {
  const problems = [];
  if (rows.length === 0) problems.push("Tambahkan minimal 1 blok.");
  if (rows.length > LIMITS.blocks)
    problems.push(`Maksimal ${LIMITS.blocks} blok.`);

  rows.forEach((r, i) => {
    const at = `Blok ${i + 1} (${blockLabel(r.type)})`;
    switch (r.type) {
      case "heading": {
        const t = clean(r.text);
        if (!t) problems.push(`${at}: teks wajib diisi.`);
        else if (t.length > LIMITS.heading)
          problems.push(`${at}: maksimal ${LIMITS.heading} karakter.`);
        break;
      }
      case "paragraph": {
        const t = clean(r.text);
        if (!t) problems.push(`${at}: teks wajib diisi.`);
        else if (t.length > LIMITS.paragraph)
          problems.push(`${at}: maksimal ${LIMITS.paragraph} karakter.`);
        break;
      }
      case "callout": {
        const t = clean(r.text);
        if (!t) problems.push(`${at}: teks wajib diisi.`);
        else if (t.length > LIMITS.callout)
          problems.push(`${at}: maksimal ${LIMITS.callout} karakter.`);
        break;
      }
      case "list": {
        const items = r.items.map((x) => clean(x.text)).filter(Boolean);
        if (items.length === 0) problems.push(`${at}: isi minimal 1 poin.`);
        if (items.length > LIMITS.listItems)
          problems.push(`${at}: maksimal ${LIMITS.listItems} poin.`);
        if (items.some((x) => x.length > LIMITS.listItem)) {
          problems.push(
            `${at}: tiap poin maksimal ${LIMITS.listItem} karakter.`,
          );
        }
        break;
      }
      case "image":
        if (!r.asset) problems.push(`${at}: pilih gambarnya dulu.`);
        if (clean(r.caption).length > LIMITS.caption)
          problems.push(
            `${at}: keterangan maksimal ${LIMITS.caption} karakter.`,
          );
        if (clean(r.alt).length > LIMITS.alt)
          problems.push(
            `${at}: teks alternatif maksimal ${LIMITS.alt} karakter.`,
          );
        break;
      default:
        problems.push(`${at}: tipe blok tidak dikenal.`);
    }
  });

  if (problems.length === 0) {
    const size = blocksByteSize(compileBlocks(rows));
    if (size > LIMITS.bytes)
      problems.push(`Isi terlalu besar (${size} dari ${LIMITS.bytes} byte).`);
  }
  return problems;
}

// Baris editor -> blok untuk pratinjau (longgar: baris yang belum lengkap dilewati, bukan error).
export function rowsToPreviewBlocks(rows) {
  const out = [];
  for (const r of rows) {
    if (r.type === "heading" && clean(r.text))
      out.push({
        type: "heading",
        text: clean(r.text),
        level: Number(r.level) === 3 ? 3 : 2,
      });
    else if (r.type === "paragraph" && clean(r.text))
      out.push({ type: "paragraph", text: clean(r.text) });
    else if (r.type === "callout" && clean(r.text))
      out.push({
        type: "callout",
        text: clean(r.text),
        tone: r.tone || "info",
      });
    else if (r.type === "list") {
      const items = r.items.map((x) => clean(x.text)).filter(Boolean);
      if (items.length)
        out.push({ type: "list", items, ordered: r.ordered === true });
    } else if (r.type === "image" && r.url) {
      out.push({
        type: "image",
        url: r.url,
        caption: clean(r.caption) || null,
        alt: clean(r.alt) || null,
      });
    }
  }
  return out;
}

/**
 * Error API -> { message, detail } untuk kotak error di form.
 * `details` kubaca di body.errors.details atau body.details (cek tab Network kalau tidak muncul).
 */
export function readDetails(err) {
  const body = err?.response?.data;
  return body?.errors?.details ?? body?.details ?? {};
}

// "blocks[2].items" -> 3 (nomor blok untuk manusia), atau null
export const blockNumberFromPath = (path) => {
  const m = /blocks\[(\d+)\]/.exec(String(path ?? ""));
  return m ? Number(m[1]) + 1 : null;
};
