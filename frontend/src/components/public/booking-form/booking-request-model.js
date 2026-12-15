// Taruh sebagai components/public/booking-form/booking-request-model.js
// Logika murni form permintaan booking publik: nilai awal, validasi, bentuk payload, pemetaan error.
// (Aturan mengikuti docs POST /api/public/booking-forms/:slug/requests.)

import { zonedLocalToIso } from "../../../lib/datetime.js";
import { normalizeApiError } from "../../../lib/api/errors.js";

// Zona waktu perangkat klien (form publik tidak tahu zona fotografer). Gagal -> WIB.
export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
  } catch {
    return "Asia/Jakarta";
  }
}

// Nilai <input type="datetime-local"> di zona `tz` -> ISO UTC. Tidak valid -> null (zonedLocalToIso melempar).
function toIso(value, tz) {
  if (!value) return null;
  try {
    return zonedLocalToIso(value, tz || browserTimeZone());
  } catch {
    return null;
  }
}

export const FIELD_ORDER = [
  "name",
  "whatsapp",
  "instagram",
  "package_id",
  "session_type",
  "number_of_people",
  "university_or_agency",
  "start_at",
  "end_at",
  "location",
  "client_source",
  "client_source_other",
  "note",
];

// Pilihan "tahu dari mana". Yang dikirim ke API string biasa (backend tidak membatasi pilihan).
// Memilih OTHER_SOURCE membuka isian bebas; yang dikirim isi isian itu, bukan kata "Lainnya".
export const OTHER_SOURCE = "Lainnya";
export const CLIENT_SOURCE_OPTIONS = [
  "Instagram",
  "TikTok",
  "Teman / keluarga",
  "Google",
  OTHER_SOURCE,
  "Lupa / tidak ingat",
];

// `website` = kolom jebakan (honeypot): disembunyikan, harus kosong.
export const EMPTY_VALUES = {
  name: "",
  whatsapp: "",
  instagram: "",
  package_id: "",
  session_type: "",
  number_of_people: "",
  university_or_agency: "",
  start_at: "",
  end_at: "",
  location: "",
  client_source: "",
  client_source_other: "",
  note: "",
  website: "",
};

export const LIMITS = {
  name: 100,
  session_type: 100,
  university_or_agency: 150,
  location: 255,
  clientSource: 100,
  note: 2000,
  maxPeople: 100000,
  maxDaysAhead: 730,
};

const WA_PATTERN = /^[0-9+\s-]{8,20}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** values -> { [field]: pesan }. Objek kosong = valid. `now` bisa disuntik untuk tes. */
export function validate(values, { now = new Date(), tz } = {}) {
  const e = {};
  const t = (k) => String(values[k] ?? "").trim();

  if (!t("name")) e.name = "Nama wajib diisi.";
  else if (t("name").length > LIMITS.name)
    e.name = `Nama maksimal ${LIMITS.name} karakter.`;

  if (!t("whatsapp")) e.whatsapp = "Nomor WhatsApp wajib diisi.";
  else if (!WA_PATTERN.test(t("whatsapp"))) {
    e.whatsapp =
      "Nomor WhatsApp 8 sampai 20 karakter, hanya angka, +, spasi, atau -.";
  }

  if (!t("package_id")) e.package_id = "Pilih paket dulu.";

  if (!t("session_type"))
    e.session_type = "Jenis sesi wajib diisi (misalnya wisuda).";
  else if (t("session_type").length > LIMITS.session_type) {
    e.session_type = `Jenis sesi maksimal ${LIMITS.session_type} karakter.`;
  }

  const people = Number(t("number_of_people"));
  if (!t("number_of_people")) e.number_of_people = "Jumlah orang wajib diisi.";
  else if (
    !Number.isInteger(people) ||
    people < 1 ||
    people > LIMITS.maxPeople
  ) {
    e.number_of_people = "Jumlah orang harus bilangan bulat minimal 1.";
  }

  if (!t("university_or_agency")) {
    e.university_or_agency =
      "Isi kampus atau instansi. Kalau tidak ada, isi tanda -.";
  } else if (t("university_or_agency").length > LIMITS.university_or_agency) {
    e.university_or_agency = `Maksimal ${LIMITS.university_or_agency} karakter.`;
  }

  const startIso = toIso(t("start_at"), tz);
  const startMs = startIso ? Date.parse(startIso) : NaN;
  if (!t("start_at")) e.start_at = "Tanggal dan jam mulai wajib diisi.";
  else if (Number.isNaN(startMs))
    e.start_at = "Tanggal dan jam mulai tidak valid.";
  else if (startMs <= now.getTime()) e.start_at = "Jadwal harus di masa depan.";
  else if (startMs > now.getTime() + LIMITS.maxDaysAhead * DAY_MS) {
    e.start_at = "Jadwal terlalu jauh (maksimal 2 tahun ke depan).";
  }

  if (t("end_at")) {
    const endIso = toIso(t("end_at"), tz);
    const endMs = endIso ? Date.parse(endIso) : NaN;
    if (Number.isNaN(endMs)) e.end_at = "Jam selesai tidak valid.";
    else if (!Number.isNaN(startMs) && endMs <= startMs)
      e.end_at = "Jam selesai harus setelah jam mulai.";
  }

  if (!t("location")) e.location = "Lokasi wajib diisi.";
  else if (t("location").length > LIMITS.location)
    e.location = `Lokasi maksimal ${LIMITS.location} karakter.`;

  if (!t("client_source"))
    e.client_source = "Pilih tahu dari mana kamu mengenal studio ini.";
  else if (t("client_source") === OTHER_SOURCE) {
    if (!t("client_source_other"))
      e.client_source_other = "Tulis tahu dari mana.";
    else if (t("client_source_other").length > LIMITS.clientSource) {
      e.client_source_other = `Maksimal ${LIMITS.clientSource} karakter.`;
    }
  } else if (t("client_source").length > LIMITS.clientSource) {
    e.client_source = `Maksimal ${LIMITS.clientSource} karakter.`;
  }

  if (t("note").length > LIMITS.note)
    e.note = `Catatan maksimal ${LIMITS.note} karakter.`;

  return e;
}

/** Nilai `client_source` yang dikirim: pilihan biasa apa adanya, "Lainnya" diganti isian bebasnya. */
export function resolveClientSource(values) {
  const t = (k) => String(values[k] ?? "").trim();
  return t("client_source") === OTHER_SOURCE
    ? t("client_source_other")
    : t("client_source");
}

/** Nilai form + token Turnstile -> body POST. Kolom opsional yang kosong tidak dikirim. */
export function buildPayload(values, token, tz) {
  const t = (k) => String(values[k] ?? "").trim();
  return {
    name: t("name"),
    whatsapp: t("whatsapp"),
    ...(t("instagram") && { instagram: t("instagram") }),
    package_id: t("package_id"),
    session_type: t("session_type"),
    number_of_people: Number(t("number_of_people")),
    university_or_agency: t("university_or_agency"),
    start_at: toIso(t("start_at"), tz),
    ...(t("end_at") && { end_at: toIso(t("end_at"), tz) }),
    location: t("location"),
    client_source: resolveClientSource(values),
    ...(t("note") && { note: t("note") }),
    turnstile_token: token,
    // Jebakan: manusia tidak pernah mengisinya. Kalau terisi (bot), kirim apa adanya.
    ...(values.website && { website: values.website }),
  };
}

const MESSAGES = {
  CAPTCHA_FAILED: "Verifikasi keamanan gagal. Coba lagi.",
  CAPTCHA_UNAVAILABLE:
    "Verifikasi keamanan sedang tidak tersedia. Coba lagi sebentar lagi.",
  CAPTCHA_NOT_CONFIGURED:
    "Form ini belum siap menerima permintaan. Hubungi studio langsung.",
  BOOKING_FORM_NOT_FOUND: "Form booking ini sedang tidak tersedia.",
  PACKAGE_NOT_FOUND: "Paket ini sudah tidak tersedia. Pilih paket lain.",
  START_AT_IN_PAST: "Jadwal harus di masa depan.",
  START_AT_TOO_FAR: "Jadwal terlalu jauh (maksimal 2 tahun ke depan).",
  INVALID_INSTAGRAM:
    "Instagram tidak valid. Tulis @username atau link profilmu.",
  FORM_FULL:
    "Antrean permintaan studio ini sedang penuh. Coba lagi nanti atau hubungi studio langsung.",
  REQUEST_LIMIT_REACHED:
    "Nomor WhatsApp ini masih punya beberapa permintaan yang belum ditanggapi. Tunggu studio menanggapi dulu.",
};

const FIELD_OF_CODE = {
  START_AT_IN_PAST: "start_at",
  START_AT_TOO_FAR: "start_at",
  INVALID_INSTAGRAM: "instagram",
  PACKAGE_NOT_FOUND: "package_id",
};

/**
 * Error dari submit -> { message, fieldErrors, kind, retryAfter }.
 * kind: "captcha" | "closed" | "package" | "rate" | "network" | "other" (untuk keputusan UI).
 */
export function mapSubmitError(err) {
  if (!err?.response) {
    return {
      message:
        "Tidak bisa terhubung ke server. Periksa koneksi internetmu lalu coba lagi.",
      fieldErrors: {},
      kind: "network",
      retryAfter: null,
    };
  }

  const api = normalizeApiError(err);
  const code = api.code;
  const status = api.status ?? err.response.status;
  const retryAfter = err.retryAfter ?? null;

  let message = MESSAGES[code];
  if (!message && status === 429) {
    message = retryAfter
      ? `Terlalu banyak permintaan. Coba lagi sekitar ${Math.ceil(retryAfter / 60)} menit lagi.`
      : "Terlalu banyak permintaan. Coba lagi beberapa saat lagi.";
  }
  if (!message && status >= 500)
    message = "Terjadi gangguan di server. Coba lagi sebentar lagi.";
  message ||= api.message || "Permintaan gagal dikirim. Coba lagi.";

  const field = FIELD_OF_CODE[code];
  const kind =
    code === "CAPTCHA_FAILED" || code === "CAPTCHA_UNAVAILABLE"
      ? "captcha"
      : code === "BOOKING_FORM_NOT_FOUND"
        ? "closed"
        : code === "PACKAGE_NOT_FOUND"
          ? "package"
          : status === 429
            ? "rate"
            : "other";

  return {
    message,
    fieldErrors: field ? { [field]: message } : {},
    kind,
    retryAfter,
  };
}
