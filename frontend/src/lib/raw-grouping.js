// Mencocokkan foto pilihan klien ke file RAW di komputer fotografer, lalu menyalinnya.
// File System Access API (Chrome / Edge desktop, HTTPS). Tidak ada yang diunggah.

const RAW_EXT = new Set(
  "3fr arw cr2 cr3 crw dcr dng erf fff iiq kdc mef mos mrw nef nrw orf pef raf raw rw2 rwl sr2 srf srw x3f".split(
    " ",
  ),
);

// Akhiran ekspor, hanya dibuang kalau nama persis tidak ketemu.
const SUFFIXES = [
  /[-_ ]edit(ed)?$/i,
  /[-_ ]enhanced(-nr)?$/i,
  /[-_ ]hdr$/i,
  /[-_ ]pano$/i,
  /[-_ ](web|small|resized)$/i,
  /-\d{1,2}$/,
  / \(\d{1,2}\)$/,
];

export function splitName(name) {
  const base = name.slice(
    Math.max(name.lastIndexOf("/"), name.lastIndexOf("\\")) + 1,
  );
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return { stem: base, ext: "" };
  return { stem: base.slice(0, dot), ext: base.slice(dot + 1).toLowerCase() };
}

const norm = (s) => s.normalize("NFC").trim().toLowerCase();
const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

function candidateStems(stem) {
  const out = [stem];
  let cur = stem;
  for (let i = 0; i < 3; i++) {
    let next = cur;
    for (const pattern of SUFFIXES) {
      const stripped = cur.replace(pattern, "");
      if (stripped !== cur && stripped) {
        next = stripped;
        break;
      }
    }
    if (next === cur) break;
    out.push(next);
    cur = next;
  }
  return out;
}

export function buildFolderName(parts, fallback = "Pilihan klien") {
  const name = parts
    .map((p) => (p ?? "").trim())
    .filter(Boolean)
    .join(" - ")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100)
    .replace(/[. ]+$/g, "");
  if (!name) return fallback;
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)
    ? `${name}_`
    : name;
}

export const isFileSystemAccessSupported = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "showDirectoryPicker" in window;

async function pick(id, mode) {
  try {
    return await window.showDirectoryPicker({ id, mode });
  } catch (e) {
    if (e?.name === "AbortError") return null; // dialog ditutup
    throw e;
  }
}

export const pickSourceDirectory = () => pick("raw-source", "read");
export const pickDestinationDirectory = () =>
  pick("raw-destination", "readwrite");
export const ensureSubfolder = (parent, name) =>
  parent.getDirectoryHandle(name, { create: true });

export async function scanDirectory(root, { signal, onProgress } = {}) {
  const out = [];
  let files = 0;

  async function walk(dir, path, depth) {
    for await (const [name, handle] of dir.entries()) {
      if (signal?.aborted) throw new DOMException("Dibatalkan", "AbortError");
      if (name.startsWith(".")) continue;
      const full = path ? `${path}/${name}` : name;
      if (handle.kind === "directory") {
        if (depth < 32) await walk(handle, full, depth + 1);
      } else {
        const { ext } = splitName(name);
        if (RAW_EXT.has(ext) || ext === "xmp") {
          out.push({
            name,
            path: full,
            dir: path,
            getFile: () => handle.getFile(),
          });
        }
        if (++files % 200 === 0) onProgress?.({ files, found: out.length });
      }
    }
  }

  await walk(root, "", 0);
  return out.sort(byPath);
}

export function matchSelection(selection, entries) {
  const raws = new Map();
  const sidecars = new Map();
  const add = (map, key, value) =>
    (map.get(key) ?? map.set(key, []).get(key)).push(value);

  for (const e of entries) {
    const { stem, ext } = splitName(e.name);
    if (RAW_EXT.has(ext)) add(raws, norm(stem), e);
    else add(sidecars, `${e.dir}|${norm(stem)}`, e);
  }

  // IMG.xmp (Adobe) atau IMG.NEF.xmp (darktable), di folder yang sama
  const sidecarsOf = (r) => [
    ...(sidecars.get(`${r.dir}|${norm(splitName(r.name).stem)}`) ?? []),
    ...(sidecars.get(`${r.dir}|${norm(r.name)}`) ?? []),
  ];

  const matched = [];
  const missing = [];
  for (const item of selection) {
    const stems = candidateStems(splitName(item.name).stem);
    const index = stems.findIndex((s) => raws.has(norm(s)));
    if (index === -1) {
      missing.push(item);
      continue;
    }
    const hit = [...raws.get(norm(stems[index]))].sort(byPath);
    matched.push({
      item,
      matchType: index === 0 ? "exact" : "suffix",
      raws: hit,
      sidecars: [...new Set(hit.flatMap(sidecarsOf))],
      ambiguous: hit.length > 1,
    });
  }
  return { matched, missing };
}

export function buildReport({ matched, missing }) {
  const lines = [
    `Foto dipilih: ${matched.length + missing.length}, RAW ditemukan: ${matched.length}, tidak ditemukan: ${missing.length}`,
  ];
  const section = (title, rows) =>
    rows.length && lines.push("", title, ...rows);
  const detail = (m) =>
    `- ${m.item.name} -> ${m.raws.map((r) => r.path).join(", ")}`;

  section(
    "Tidak ditemukan:",
    missing.map((m) => `- ${m.name}`),
  );
  section(
    "Cocok setelah akhiran nama dibuang (periksa):",
    matched.filter((m) => m.matchType === "suffix").map(detail),
  );
  section(
    "Nama sama di beberapa tempat (semua disalin):",
    matched.filter((m) => m.ambiguous).map(detail),
  );
  return lines.join("\n");
}

async function existingSize(dir, name) {
  try {
    return (await (await dir.getFileHandle(name)).getFile()).size;
  } catch (e) {
    if (e?.name === "NotFoundError") return null;
    throw e;
  }
}

function numbered(name, n) {
  const dot = name.lastIndexOf(".");
  return dot <= 0
    ? `${name} (${n})`
    : `${name.slice(0, dot)} (${n})${name.slice(dot)}`;
}

// Salin datar, tidak pernah menimpa. Nama + ukuran sama = sudah disalin sebelumnya, dilewati.
export async function copyMatches(dest, result, { signal, onProgress } = {}) {
  const unique = new Map();
  for (const m of result.matched) {
    for (const f of [...m.raws, ...m.sidecars]) unique.set(f.path, f);
  }

  const out = { copied: [], skippedExisting: [], failed: [], cancelled: false };
  const claimed = new Set();
  let done = 0;

  for (const entry of unique.values()) {
    onProgress?.({ done, total: unique.size, current: entry.path });
    if (signal?.aborted) {
      out.cancelled = true;
      break;
    }
    try {
      const file = await entry.getFile();
      let target = entry.name;
      let n = 1;
      let skip = false;
      for (;;) {
        if (!claimed.has(target.toLowerCase())) {
          const size = await existingSize(dest, target);
          if (size === null) break;
          if (size === file.size) {
            skip = true;
            break;
          }
        }
        target = numbered(entry.name, ++n);
      }
      claimed.add(target.toLowerCase());

      if (skip) {
        out.skippedExisting.push(entry.path);
      } else {
        const handle = await dest.getFileHandle(target, { create: true });
        const writable = await handle.createWritable();
        try {
          await writable.write(file);
          await writable.close();
        } catch (e) {
          await writable.abort().catch(() => {});
          await dest.removeEntry(target).catch(() => {});
          throw e;
        }
        out.copied.push({ from: entry.path, to: target });
      }
    } catch (e) {
      out.failed.push({ path: entry.path, error: e?.message ?? String(e) });
    }
    done++;
  }
  return out;
}
