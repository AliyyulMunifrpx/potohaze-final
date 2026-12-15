import { maxLen, trim, validateEmail, validateWhatsapp } from "./validate.js";
import { timezoneOptions, validateAccountNumber } from "./settings-utils.js";
import { cleanSlug } from "./slug.js";

/*
  Field untuk komponen Form (components/form.jsx) di halaman pengaturan.

  Aturan Form yang perlu diingat:
  - validate(value, values) hanya dipanggil kalau field TIDAK kosong, jadi
    "wajib" selalu lewat `required`, bukan lewat validate.
  - Form tidak meneruskan maxLength ke input, makanya batas panjang memakai
    maxLen() dari validators.
  - initialValues hanya dibaca sekali. Supaya form ikut berubah saat data server
    berubah (mis. nilai yang sudah dirapikan server), pasang `key` pada <Form>.
*/

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

export const NO_CHANGES = "Tidak ada perubahan yang perlu disimpan.";

// "" jadi lolos supaya cocok dengan kontrak validate milik Form
const asMessage = (message) => message || "";

/* --------------------------------- Profil --------------------------------- */

export const profileFields = (currentZone) => [
  {
    name: "name",
    label: "Nama",
    required: "Nama tidak boleh kosong",
    validate: maxLen(100),
    autoComplete: "name",
  },
  {
    name: "timezone",
    label: "Zona waktu",
    type: "select",
    options: timezoneOptions(currentZone),
    required: true,
    hint: 'Dipakai untuk menampilkan jam, dan untuk menentukan "hari ini" di dashboard.',
  },
];

export const profileValues = (user) => ({
  name: user?.name ?? "",
  timezone: user?.timezone ?? DEFAULT_TIMEZONE,
});

// Hanya field yang berubah
export function diffProfile(user, values) {
  const current = profileValues(user);
  const payload = {};

  const name = trim(values.name);
  if (name !== current.name) payload.name = name;
  if (values.timezone !== current.timezone) payload.timezone = values.timezone;

  return payload;
}

/* ---------------------------------- Akun ---------------------------------- */

export const emailFields = () => [
  {
    name: "email",
    label: "Email baru",
    type: "email",
    required: "Isi email baru",
    validate: validateEmail,
    autoComplete: "email",
  },
];

// Pesan error, atau "" kalau email baru memang berbeda
export function checkNewEmail(currentEmail, nextEmail) {
  return trim(nextEmail).toLowerCase() === trim(currentEmail).toLowerCase()
    ? "Email baru sama dengan email sekarang."
    : "";
}

export const passwordFields = () => [
  {
    name: "current_password",
    label: "Kata sandi lama",
    type: "password",
    required: "Isi kata sandi lama",
    autoComplete: "current-password",
  },
  {
    name: "new_password",
    label: "Kata sandi baru",
    type: "password",
    required: "Isi kata sandi baru",
    autoComplete: "new-password",
    validate: (value, values) =>
      value === values.current_password
        ? "Kata sandi baru harus berbeda dari yang lama."
        : "",
  },
  {
    name: "confirm_password",
    label: "Ulangi kata sandi baru",
    type: "password",
    required: "Ulangi kata sandi baru",
    autoComplete: "new-password",
    validate: (value, values) =>
      value === values.new_password ? "" : "Kata sandi tidak sama.",
  },
];

/* --------------------------------- Bisnis --------------------------------- */

const BUSINESS_KEYS = [
  "business_name",
  "slug",
  "whatsapp",
  "instagram",
  "tiktok",
  "facebook",
  "google_link",
  "address",
];

// Server merapikan nilai yang diketik (mis. "@Hann.Photo" jadi "hann.photo"),
// jadi hint hanya menjelaskan bentuk yang diterima.
export const businessFields = () => [
  {
    name: "business_name",
    label: "Nama usaha",
    span: 2,
    validate: maxLen(100),
    hint: "Juga dipakai di akun Anda.",
  },
  {
    name: "slug",
    label: "Alamat publik (slug)",
    placeholder: "studio-hann",
    hint: "Dipakai untuk alamat website dan form booking, misalnya domainmu.com/studio-hann",
    format: cleanSlug,
  },
  {
    name: "whatsapp",
    label: "WhatsApp",
    type: "tel",
    inputMode: "tel",
    placeholder: "0812-3456-7890",
    validate: (value) => asMessage(validateWhatsapp(value)),
    hint: "Format +62 dan 62 otomatis jadi 08. Nomor luar negeri boleh diawali +.",
  },
  {
    name: "instagram",
    label: "Instagram",
    placeholder: "@namausaha atau link profil",
  },
  {
    name: "tiktok",
    label: "TikTok",
    placeholder: "@namausaha atau link profil",
    hint: "Link pendek (vm.tiktok.com/...) tidak diterima. Pakai @handle atau link profil.",
  },
  {
    name: "facebook",
    label: "Facebook",
    placeholder: "facebook.com/namausaha",
    hint: "Link halaman Facebook (facebook.com, fb.com, atau fb.me).",
  },
  {
    name: "google_link",
    label: "Link Google",
    placeholder: "https://maps.app.goo.gl/...",
    hint: "Google Maps atau Google Business, disimpan seperti yang diketik.",
  },
  {
    name: "address",
    label: "Alamat",
    type: "textarea",
    rows: 3,
    span: 2,
    validate: maxLen(500),
  },
];

export const businessValues = (business) =>
  Object.fromEntries(BUSINESS_KEYS.map((key) => [key, business?.[key] ?? ""]));

// Key untuk <Form>: berubah saat nilai tersimpan berubah, TAPI tidak saat hanya
// logo yang berganti (supaya unggah logo tidak menghapus ketikan yang belum disimpan).
export const businessKey = (business) =>
  BUSINESS_KEYS.map((key) => business?.[key] ?? "").join("\u0001");

// Hanya field yang berubah. Kosong = null (mengosongkan field di server).
export function diffBusiness(business, values) {
  const payload = {};

  for (const key of BUSINESS_KEYS) {
    const value = trim(values[key]);
    if (value !== (business?.[key] ?? "")) {
      payload[key] = value === "" ? null : value;
    }
  }

  return payload;
}

/* -------------------------------- Rekening -------------------------------- */

// Batas dari dokumen create-bank-account:
// bank_name 1-50, account_number 3-34 (huruf, angka, spasi, titik, strip),
// account_name 1-100, sort_order bilangan bulat 0-9999 (default 0).
export const bankAccountFields = () => [
  {
    name: "bank_name",
    label: "Bank / e-wallet",
    required: "Nama bank atau e-wallet wajib diisi",
    placeholder: "Contoh: BCA, DANA",
    validate: maxLen(50),
  },
  {
    name: "account_number",
    label: "Nomor rekening",
    required: "Nomor rekening wajib diisi",
    inputMode: "numeric",
    placeholder: "1234567890",
    validate: (value) => asMessage(validateAccountNumber(value)),
    hint: "Nomor e-wallet (DANA, OVO, dst) juga diisi di sini.",
  },
  {
    name: "account_name",
    label: "Atas nama",
    required: "Nama pemilik rekening wajib diisi",
    validate: maxLen(100),
  },
  {
    name: "sort_order",
    label: "Urutan",
    type: "number",
    inputMode: "numeric",
    defaultValue: "0",
    validate: (value) => {
      const number = Number(value);
      return Number.isInteger(number) && number >= 0 && number <= 9999
        ? ""
        : "Urutan harus angka bulat 0 sampai 9999.";
    },
    hint: "Makin kecil makin atas. Mengatur urutan baris {rekening} di pesan chat.",
  },
];

export const bankValues = (account) => ({
  bank_name: account?.bank_name ?? "",
  account_number: account?.account_number ?? "",
  account_name: account?.account_name ?? "",
  sort_order: String(account?.sort_order ?? 0),
});

// account = null -> semua field (tambah). account terisi -> hanya yang berubah (ubah).
export function diffBank(account, values) {
  const next = {
    bank_name: trim(values.bank_name),
    account_number: trim(values.account_number),
    account_name: trim(values.account_name),
    sort_order: Number(values.sort_order === "" ? 0 : values.sort_order),
  };

  if (!account) return next;

  const payload = {};
  for (const key of Object.keys(next)) {
    if (next[key] !== account[key]) payload[key] = next[key];
  }
  return payload;
}
