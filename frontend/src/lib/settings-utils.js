/* ------------------------------- Zona waktu ------------------------------- */

export const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB (Asia/Jakarta, UTC+7)" },
  { value: "Asia/Makassar", label: "WITA (Asia/Makassar, UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT (Asia/Jayapura, UTC+9)" },
];

// Zona yang tersimpan di akun tapi di luar tiga di atas tetap ditampilkan,
// supaya tidak hilang diam-diam saat form disimpan.
export function timezoneOptions(current) {
  if (!current || TIMEZONES.some((tz) => tz.value === current))
    return TIMEZONES;
  return [...TIMEZONES, { value: current, label: current }];
}

/* --------------------------------- Gambar --------------------------------- */

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Mengembalikan pesan error, atau null kalau file boleh diunggah.
// Batas ini dari dokumen foto profil; server tetap yang memutuskan.
export function validateImageFile(
  file,
  { maxBytes = MAX_IMAGE_BYTES, types = IMAGE_TYPES } = {},
) {
  if (!file) return "Pilih file gambar dulu.";
  if (!types.includes(file.type)) {
    return "Format gambar harus JPEG, PNG, atau WebP.";
  }
  if (file.size > maxBytes) {
    return `Ukuran gambar maksimal ${Math.round(maxBytes / 1024 / 1024)} MB.`;
  }
  return null;
}

export function initials(name = "") {
  return String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/* ------------------------------- Kata sandi ------------------------------- */

// Akun yang hanya masuk lewat Google tidak punya kata sandi. Endpoint /users/me
// belum diketahui memberi penandanya. Kalau backend menambahkan `has_password`
// (boolean), tampilan langsung benar tanpa menunggu error. Selama belum ada,
// hasilnya "unknown" dan server yang memutuskan lewat PASSWORD_NOT_SET.
// -> "set" | "not_set" | "unknown"
export function passwordState(user) {
  if (typeof user?.has_password === "boolean") {
    return user.has_password ? "set" : "not_set";
  }
  return "unknown";
}

/* -------------------------------- Rekening -------------------------------- */

// 3-34 karakter: huruf, angka, spasi, titik, strip (nomor e-wallet juga lewat sini)
const ACCOUNT_NUMBER = /^[A-Za-z0-9 .-]{3,34}$/;

export function validateAccountNumber(value) {
  const text = String(value ?? "").trim();
  if (!text) return "Nomor rekening wajib diisi.";
  if (!ACCOUNT_NUMBER.test(text)) {
    return "Nomor rekening 3-34 karakter: huruf, angka, spasi, titik, atau strip.";
  }
  return null;
}

/* ------------------------------- Langganan ------------------------------- */

// Nilai tone dipakai langsung sebagai props UniversalTag
export const SUBSCRIPTION_STATUS = {
  NONE: { label: "Belum berlangganan", tone: {} },
  TRIAL: { label: "Trial", tone: { info: true } },
  ACTIVE: { label: "PRO aktif", tone: { success: true } },
  EXPIRED: { label: "Berakhir", tone: { danger: true } },
};

export function subscriptionStatus(status) {
  return Object.hasOwn(SUBSCRIPTION_STATUS, status)
    ? SUBSCRIPTION_STATUS[status]
    : { label: status ?? "-", tone: {} };
}

// PRO permanen (peninggalan token lama): tidak ada tanggal habis, dan checkout ditolak
export const isPermanentPro = (sub) =>
  sub?.plan === "PRO" && sub?.status === "ACTIVE" && sub?.ends_at == null;

// Trial dan PRO aktif memakai kuota PRO; selain itu kuota gratis
export const usesProQuota = (sub) =>
  sub?.status === "TRIAL" || sub?.status === "ACTIVE";

export const LIMIT_LABELS = {
  booking: "Booking aktif",
  customer: "Klien",
  checklist_template: "Template ceklis",
  booking_checklist_item: "Item ceklis per booking",
  package: "Paket",
  modal_template: "Template modal",
  booking_modal_item: "Item modal per booking",
  additional_cost: "Jenis biaya tambahan",
  workflow: "Tahap workflow",
};

// null = tanpa batas, 0 = tidak tersedia
export function formatLimit(value) {
  if (value === null || value === undefined) return "Tanpa batas";
  if (value === 0) return "Tidak tersedia";
  return String(value);
}

export function limitRows(limits) {
  if (!limits) return [];

  return Object.entries(LIMIT_LABELS)
    .filter(([key]) => Object.hasOwn(limits, key))
    .map(([key, label]) => ({ key, label, value: formatLimit(limits[key]) }));
}

// Bentuk data langganan (isi GET /subscription). Respons order yang sudah PAID
// membawa `subscription` terbaru; dipasang langsung ke cache hanya kalau bentuknya
// memang seperti ini, kalau tidak cukup diambil ulang.
export const isSubscription = (value) =>
  Boolean(value) &&
  typeof value.plan === "string" &&
  typeof value.status === "string" &&
  typeof value.limits === "object" &&
  value.limits !== null;

export const ORDER_STATUS = {
  PENDING: { label: "Menunggu bayar", tone: { warning: true } },
  PAID: { label: "Lunas", tone: { success: true } },
  FAILED: { label: "Gagal", tone: { danger: true } },
  EXPIRED: { label: "Kedaluwarsa", tone: { danger: true } },
  CANCELLED: { label: "Dibatalkan", tone: {} },
  NEEDS_REVIEW: { label: "Perlu dicek", tone: { warning: true } },
};

export function orderStatus(status) {
  return Object.hasOwn(ORDER_STATUS, status)
    ? ORDER_STATUS[status]
    : { label: status ?? "-", tone: {} };
}

// Pesan di banner pembayaran. timedOut = batas polling sudah lewat tapi order masih PENDING.
export function orderBanner(status, timedOut = false) {
  switch (status) {
    case undefined:
    case null:
      return { tone: "info", text: "Memeriksa status pembayaran..." };

    case "PENDING":
      return timedOut
        ? {
            tone: "warning",
            text: "Pembayaran belum terkonfirmasi. Kalau Anda sudah membayar (mis. transfer virtual account), status diperbarui otomatis begitu pembayaran diterima. Order ini juga ada di riwayat di bawah.",
          }
        : {
            tone: "info",
            text: "Menunggu konfirmasi pembayaran. Kalau Anda menutup halaman pembayaran, order tetap bisa dilanjutkan dari riwayat di bawah.",
          };

    case "PAID":
      return {
        tone: "success",
        text: "Pembayaran berhasil. Langganan PRO sudah aktif.",
      };

    case "FAILED":
      return {
        tone: "danger",
        text: "Pembayaran gagal. Coba lagi dari tombol Beli.",
      };

    case "EXPIRED":
      return {
        tone: "danger",
        text: "Pembayaran kedaluwarsa. Buat pembelian baru.",
      };

    case "CANCELLED":
      return { tone: "warning", text: "Pembayaran dibatalkan." };

    case "NEEDS_REVIEW":
      return {
        tone: "warning",
        text: "Pembayaran ini perlu dicek manual. Hubungi admin kalau Anda sudah membayar.",
      };

    default:
      return { tone: "info", text: `Status pembayaran: ${status}.` };
  }
}
