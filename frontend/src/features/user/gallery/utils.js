import { trim } from "../../../lib/validate.js";
import { formatDateTime, zoneLabel } from "../../../lib/format.js";

/* ------------------------------- Status ------------------------------- */

// Status tidak disimpan, dihitung server dari opens_at dan select_until.
// tone dipakai langsung sebagai props UniversalTag.
const STATUS = {
  DRAFT: { label: "Draft", tone: {} },
  OPEN: { label: "Dibuka", tone: { success: true } },
  EXPIRED: { label: "Berakhir", tone: { danger: true } },
};

export const galleryStatus = (status) =>
  Object.hasOwn(STATUS, status)
    ? STATUS[status]
    : { label: status ?? "-", tone: {} };

// "8 Desember 2026, 23.59 WIB"
export const deadlineText = (iso, timeZone) =>
  iso ? `${formatDateTime(iso, timeZone)} ${zoneLabel(timeZone)}` : "-";

export const NO_CHANGES = "Tidak ada perubahan yang perlu disimpan.";

/* ------------------------- Form gallery (fotografer) ------------------------- */

// Link folder (bukan file): /drive/folders/<id>, /drive/u/0/folders/<id>, /folderview?id=, /open?id=
// Server tetap yang memastikan folder-nya publik.
const FOLDER_URL =
  /^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/[\w-]+|folderview\?id=[\w-]+|open\?id=[\w-]+)/;

export function validateDriveFolderUrl(value) {
  const text = trim(value);

  if (!/^https:\/\/drive\.google\.com\//.test(text)) {
    return "Link harus dari drive.google.com (https).";
  }

  return FOLDER_URL.test(text)
    ? ""
    : "Link harus menunjuk ke folder Drive, bukan file. Salin link folder.";
}

const integerBetween = (value, min, max) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max;
};

/*
  Field untuk komponen Form. Batas dari dokumen: kuota 1-100.000 (kosong = tanpa
  batas), durasi 1-365 hari (bawaan 7). validate hanya dipanggil Form untuk field
  yang terisi, jadi kuota kosong lolos.
*/
export const galleryFields = () => [
  {
    name: "drive_url",
    label: "Link folder Google Drive",
    required: "Link folder wajib diisi",
    placeholder: "https://drive.google.com/drive/folders/...",
    validate: validateDriveFolderUrl,
    hint: 'Folder harus dibagikan ke "Anyone with the link" (Siapa saja yang memiliki link) sebagai Viewer.',
  },
  {
    name: "quota",
    label: "Kuota foto",
    type: "number",
    inputMode: "numeric",
    placeholder: "Kosongkan = tanpa batas",
    validate: (value) =>
      integerBetween(value, 1, 100000)
        ? ""
        : "Kuota harus angka bulat 1 sampai 100.000.",
    hint: "Jumlah foto yang boleh dipilih klien. Klien bisa menyimpan maksimal 500 foto sekaligus.",
  },
  {
    name: "duration_days",
    label: "Durasi memilih (hari)",
    type: "number",
    inputMode: "numeric",
    defaultValue: "7",
    required: "Isi durasi memilih",
    validate: (value) =>
      integerBetween(value, 1, 365)
        ? ""
        : "Durasi harus angka bulat 1 sampai 365 hari.",
    hint: "Dihitung dari saat gallery dikirim, sampai akhir hari (23.59) pada tanggal terakhir.",
  },
];

export const galleryValues = (gallery) => ({
  drive_url: gallery?.drive_url ?? "",
  quota:
    gallery?.quota === null || gallery?.quota === undefined
      ? ""
      : String(gallery.quota),
  duration_days: String(gallery?.duration_days ?? 7),
});

/*
  Body PUT. drive_url wajib selalu dikirim. quota dan duration_days: "tidak dikirim =
  nilai lama", jadi saat mengubah hanya yang berubah yang dikirim. quota null berarti
  tanpa batas (bukan "tidak dikirim").
*/
export function diffGallery(gallery, values) {
  const payload = { drive_url: trim(values.drive_url) };
  const quota = trim(values.quota) === "" ? null : Number(values.quota);
  const duration = Number(values.duration_days);

  if (!gallery) {
    if (quota !== null) payload.quota = quota;
    payload.duration_days = duration;
    return payload;
  }

  if (quota !== (gallery.quota ?? null)) payload.quota = quota;
  if (duration !== gallery.duration_days) payload.duration_days = duration;

  return payload;
}

export function galleryChanged(gallery, values) {
  if (!gallery) return true;

  const payload = diffGallery(gallery, values);
  return (
    payload.drive_url !== gallery.drive_url || Object.keys(payload).length > 1
  );
}

/* ------------------------------ Pilihan foto ------------------------------ */

// Server menerima maksimal 500 elemen per simpan, walaupun kuota bisa lebih besar
export const MAX_SELECTION = 500;

export const selectionLimit = (quota) =>
  Math.min(quota ?? MAX_SELECTION, MAX_SELECTION);

// Tambah atau lepas satu foto. blocked = ditolak karena sudah mencapai batas.
export function toggleSelection(list, file, limit) {
  if (list.some((item) => item.id === file.id)) {
    return { list: list.filter((item) => item.id !== file.id), blocked: false };
  }

  if (list.length >= limit) return { list, blocked: true };

  return { list: [...list, { id: file.id, name: file.name }], blocked: false };
}

export const selectionIds = (list) => new Set(list.map((item) => item.id));

// Beda isi (bukan beda urutan): urutan klik tidak dianggap perubahan
export function selectionDirty(saved, current) {
  const a = selectionIds(saved);
  const b = selectionIds(current);

  return a.size !== b.size || [...a].some((id) => !b.has(id));
}

const numbered = (items) =>
  items.map((item, index) => `${index + 1}. ${item.name}`);

// Pesan klien ke fotografer, sesuai contoh di dokumen selection
export function clientSelectionText({ clientName, items }) {
  const head = clientName
    ? `Halo, saya ${clientName}. Foto pilihan saya (${items.length}):`
    : `Halo, ini foto pilihan saya (${items.length}):`;

  return [head, ...numbered(items)].join("\n");
}

// Daftar yang disalin fotografer (untuk editor)
export function photographerSelectionText({ clientName, items }) {
  const head = `Foto pilihan ${clientName || "klien"} (${items.length}):`;

  return [head, ...numbered(items)].join("\n");
}
