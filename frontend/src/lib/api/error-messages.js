import { formatRupiah } from "../format.js";

export const DEFAULT_ERROR_MESSAGE = "Terjadi kesalahan. Silakan coba lagi.";

const ERROR_MESSAGES = {
  // Auth & akun
  EMAIL_ALREADY_EXIST:
    "Email sudah terdaftar. Silakan gunakan email lain atau masuk.",
  EMAIL_NOT_VERIVIED:
    "Email belum diverifikasi. Silakan periksa kotak masuk email Anda.",
  INCORRECT_EMAIL_OR_PASSWORD: "Email atau kata sandi salah.",
  EMAIL_USES_GOOGLE:
    "Email ini terdaftar lewat Google. Silakan masuk dengan Google.",
  EMAIL_CHANGE_LINK_INVALID:
    "Link konfirmasi tidak berlaku. Mungkin sudah kedaluwarsa, sudah dipakai, atau digantikan permintaan baru. Ajukan ganti email lagi.",
  CAPTCHA_REQUIRED: "Selesaikan verifikasi captcha terlebih dahulu.",

  // Plan (endpoint tulis dicek plan, endpoint baca tidak)
  PLAN_NOT_SELECTED:
    "Anda belum memilih paket langganan. Pilih paket dulu untuk bisa mengubah data.",
  TRIAL_EXPIRED: "Masa trial sudah berakhir. Upgrade ke Pro untuk melanjutkan.",
  PLAN_EXPIRED:
    "Langganan Pro sudah berakhir. Perpanjang untuk bisa mengubah data.",
  PRO_REQUIRED: "Fitur ini hanya tersedia untuk akun Trial atau PRO.",

  // Booking
  BOOKING_NOT_FOUND: "Booking tidak ditemukan.",
  CUSTOMER_NOT_FOUND: "Klien tidak ditemukan.",
  CUSTOMER_INCOMPLETE:
    "Data klien belum lengkap. Lengkapi nomor WhatsApp dan asal klien dulu.",
  CUSTOMER_WHATSAPP_EXISTS:
    "Nomor WhatsApp ini sudah dipakai klien lain. Gunakan klien yang sudah ada.",
  CUSTOMER_LIMIT_REACHED:
    "Kuota klien akun gratis sudah habis. Pilih klien yang sudah ada, hapus klien, atau upgrade ke Pro.",
  NAME_REQUIRED: "Nama wajib diisi untuk klien baru.",
  PACKAGE_NOT_FOUND: "Paket tidak ditemukan.",
  PACKAGE_INACTIVE:
    "Paket ini nonaktif dan tidak bisa dipilih. Pilih paket lain.",
  PACKAGE_LIMIT_REACHED:
    "Jumlah paket sudah mencapai batas akun Anda. Hapus paket yang tidak dipakai, atau upgrade ke Pro.",
  ADDITIONAL_COST_NOT_FOUND: "Jenis biaya tambahan tidak ditemukan.",
  BOOKING_ADDITIONAL_COST_NOT_FOUND:
    "Biaya tambahan itu tidak ada di booking ini.",
  ADDITIONAL_COST_ALREADY_ADDED:
    "Jenis biaya ini sudah ada di booking. Ubah yang sudah ada.",
  DUPLICATE_ADDITIONAL_COST:
    "Ada jenis biaya tambahan yang dipilih dua kali. Gabungkan jadi satu.",
  INVALID_TIME_RANGE: "Jam selesai harus setelah jam mulai.",
  INVALID_DEADLINE: "Deadline harus setelah jam selesai.",
  TOTAL_PRICE_TOO_LARGE: "Total harga terlalu besar. Kurangi nominalnya.",
  BOOKING_HAS_PAYMENTS:
    "Booking ini sudah punya pembayaran sehingga tidak bisa dihapus. Hapus pembayarannya dulu atau ubah status menjadi Dibatalkan.",
  BOOKING_CANCELLED:
    "Booking ini sudah dibatalkan, jadi aksi ini tidak bisa dilakukan.",
  WORKFLOW_BOOKING_NOT_FOUND:
    "Tahap alur kerja tidak ditemukan di booking ini.",
  WORKFLOW_NOT_FOUND: "Tahap ini tidak ditemukan",
  STEP_NOT_IN_BOOKING: "Tahap ini tidak tersedia untuk booking tersebut",
  CALENDAR_RANGE_TOO_LARGE:
    "Rentang tanggal terlalu panjang. Pilih rentang yang lebih pendek.",

  // Template chat
  CHAT_TEMPLATE_NOT_FOUND: "Template chat tidak ditemukan.",
  CHAT_TEMPLATE_READONLY:
    "Template bawaan tidak bisa diubah atau dihapus. Salin jadi template baru.",
  CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER:
    "Template memakai placeholder yang tidak dikenal. Periksa penulisannya, atau pilih placeholder dari daftar di editor.",

  // Pembayaran & DP
  PAYMENT_NOT_FOUND:
    "Pembayaran tidak ditemukan. Datanya mungkin sudah berubah, muat ulang dulu.",
  DP_AMOUNT_NOT_SET:
    'Booking ini belum punya DP yang diminta. Isi "DP yang Diminta" di detail booking dulu, atau pilih tipe Cicilan / Pelunasan.',
  NO_RECEIVABLE:
    "Booking ini tidak memiliki sisa pembayaran yang perlu ditagihkan kepada klien.",

  // Rekening
  BANK_ACCOUNT_LIMIT_REACHED:
    "Jumlah rekening sudah mencapai batas maksimal. Hapus rekening yang tidak dipakai.",

  // Pengaturan bisnis & alamat publik
  PUBLIC_SLUG_REQUIRED:
    "Silakan mengatur alamat publik terlebih dahulu di pengaturan bisnis",
  SLUG_RESERVED:
    "Alamat ini dicadangkan sistem dan tidak bisa dipakai. Pilih alamat lain.",
  SLUG_TAKEN: "Alamat ini sudah dipakai. Pilih alamat lain.",
  LOGO_FILE_REQUIRED: "Pilih file logo terlebih dahulu.",
  LOGO_INVALID_TYPE:
    "Format logo tidak didukung. Gunakan file gambar yang sesuai.",
  LOGO_TOO_LARGE: "Ukuran logo terlalu besar. Kecilkan file lalu coba lagi.",

  // Website (company profile)
  COMPANY_PROFILE_NOT_FOUND: "Website tidak ditemukan.",
  COMPANY_PROFILE_EXISTS: "Akun Anda sudah punya website.",
  COMPANY_PROFILE_INVALID:
    "Isi website tidak valid. Periksa kolom yang ditandai.",
  COMPANY_PROFILE_INCOMPLETE:
    "Website belum lengkap. Lengkapi kolom yang wajib diisi sebelum publish.",
  CONTENT_TOO_LARGE:
    "Isi website terlalu besar. Kurangi teks atau jumlah item.",
  TEMPLATE_NOT_FOUND: "Template tidak ditemukan atau sudah tidak aktif.",
  ASSET_NOT_FOUND:
    "Foto yang dipakai tidak ditemukan. Unggah ulang atau pilih foto lain.",
  ASSET_FILE_REQUIRED: "Pilih file foto terlebih dahulu.",
  ASSET_INVALID_TYPE:
    "Format foto tidak didukung. Gunakan JPEG, PNG, atau WebP.",
  ASSET_TOO_LARGE: "Ukuran foto terlalu besar. Maksimal 5 MB.",
  ASSET_LIMIT_REACHED:
    "Jumlah foto sudah mencapai batas maksimal. Hapus foto yang tidak dipakai.",
  ASSET_IN_USE:
    "Foto ini masih dipakai di website. Lepaskan dulu dari website, lalu hapus.",
  UPLOAD_FAILED: "Unggahan gagal. Coba lagi.",
  STORAGE_ERROR: "Penyimpanan sedang bermasalah. Coba lagi sebentar lagi.",

  // Website, khusus admin
  TEMPLATE_SCHEMA_INVALID: "Schema template tidak valid.",
  TEMPLATE_KEY_TAKEN: "Key template sudah dipakai. Gunakan key lain.",
  TEMPLATE_IN_USE:
    "Template ini masih dipakai website user, jadi tidak bisa dihapus.",

  // Galeri
  DRIVE_LINK_NOT_PUBLIC:
    "Folder Google Drive tidak dapat diakses publik. Ubah akses folder menjadi siapa saja yang memiliki link.",

  // Keamanan & autentikasi
  ORIGIN_NOT_ALLOWED: "Akses dari alamat website ini tidak diizinkan.",

  ACCOUNT_DISABLED:
    "Akun Anda sedang dinonaktifkan. Hubungi administrator jika membutuhkan bantuan.",

  GOOGLE_LOGIN_NOT_ALLOWED:
    "Login dengan Google tidak tersedia untuk akun ini. Gunakan metode login lain.",

  GOOGLE_LOGIN_FAILED: "Login dengan Google gagal. Silakan coba lagi.",

  GOOGLE_NONCE_MISSING:
    "Sesi verifikasi login tidak valid atau sudah berakhir. Silakan ulangi login dengan Google.",

  AUTH_PROVIDER_ERROR:
    "Layanan autentikasi sedang bermasalah. Silakan coba lagi beberapa saat.",
};
/*|---|---|
| 400 | `LOGO_FILE_REQUIRED` | tidak ada file (atau bukan multipart) |
| 400 | `UPLOAD_FAILED` | field bukan `file`, lebih dari satu file, atau multipart rusak |
| 400 | `LOGO_INVALID_TYPE` | bukan JPG / PNG / WebP (`details.allowed` berisi daftar) |
| 413 | `LOGO_TOO_LARGE` | lebih dari 2 MB (`details.max_bytes`) |
| 401 | | belum login |
| 502 | `STORAGE_ERROR
  Pesan yang memuat angka dari `details` di respons error. Setiap fungsi harus
  tetap menghasilkan kalimat utuh walaupun details kosong.
*/
const rp = (value) => (typeof value === "number" ? formatRupiah(value) : null);

const withAmount = (text, label, value) =>
  rp(value) ? `${text} ${label} ${rp(value)}.` : text;

const DYNAMIC_MESSAGES = {
  PAYMENT_EXCEEDS_REMAINING: (d) =>
    withAmount("Nominal melebihi sisa tagihan.", "Maksimal", d?.remaining),

  DP_EXCEEDS_LIMIT: (d) =>
    withAmount(
      "Total DP melebihi DP yang diminta.",
      "Sisa DP yang boleh dibayar:",
      d?.remaining_dp,
    ),

  INSTALLMENT_EXCEEDS_LIMIT: (d) =>
    withAmount(
      "Melebihi jatah cicilan. DP yang belum dibayar harus dicatat sebagai tipe DP.",
      "Sisa jatah cicilan:",
      d?.remaining_installment,
    ),

  DP_EXCEEDS_TOTAL: (d) =>
    withAmount(
      "DP yang diminta tidak boleh melebihi total booking.",
      "Total booking:",
      d?.total_price,
    ),
  WORKFLOW_LIMIT_REACHED: (d) =>
    `Batas ${d?.limit ? `${d.limit} ` : ""}tahap workflow${
      d?.plan === "FREE" ? " akun gratis" : ""
    } sudah tercapai. Hapus tahap yang tidak dipakai${
      d?.plan === "FREE" ? ", atau upgrade ke Pro" : ""
    }.`,
  DP_BELOW_PAID: (d) =>
    withAmount(
      "DP yang diminta tidak boleh di bawah DP yang sudah dibayar.",
      "DP terbayar:",
      d?.dp_paid,
    ),

  DP_AMOUNT_TOO_HIGH: (d) =>
    withAmount(
      "DP terlalu besar karena jatah cicilan jadi lebih kecil dari cicilan yang sudah dibayar.",
      "DP maksimal:",
      d?.max_dp_amount,
    ),

  CHAT_TEMPLATE_LIMIT_REACHED: (d) =>
    d?.max
      ? `Batas ${d.max} template sudah tercapai. Hapus template yang tidak dipakai.`
      : "Batas jumlah template sudah tercapai. Hapus template yang tidak dipakai.",

  CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER: (d) =>
    Array.isArray(d?.unknown) && d.unknown.length > 0
      ? `Placeholder tidak dikenal: ${d.unknown
          .map((k) => `{${String(k).replace(/^\{|\}$/g, "")}}`)
          .join(", ")}.`
      : "Ada placeholder yang tidak dikenal di isi template.",

  BOOKING_LIMIT_REACHED: (d) =>
    `Kuota booking aktif akun gratis sudah habis${
      d?.limit ? ` (maksimal ${d.limit})` : ""
    }. Hapus atau batalkan booking, atau upgrade ke Pro.`,

  ADDITIONAL_COST_IN_USE: (d) =>
    typeof d?.used_in_bookings === "number"
      ? `Biaya ini masih dipakai di ${d.used_in_bookings} booking.`
      : "Biaya ini masih dipakai di booking lain.",

  BOOKING_NAME_FORBIDDEN: (d) =>
    d?.customer_name
      ? `Nomor WhatsApp ini sudah terdaftar atas nama ${d.customer_name}. Nama tidak perlu diisi.`
      : "Nomor WhatsApp ini sudah terdaftar sebagai klien. Nama tidak perlu diisi.",
  CHECKLIST_LIMIT_REACHED: (d) =>
    `Batas ${d?.limit ? `${d.limit} ` : ""}template checklist${
      d?.plan === "FREE" ? " akun gratis" : ""
    } sudah tercapai. Hapus template yang tidak dipakai${
      d?.plan === "FREE" ? ", atau upgrade ke Pro" : ""
    }.`,
  ADDITIONAL_COST_LIMIT_REACHED: (d) =>
    `Batas ${d?.limit ? `${d.limit} ` : ""}jenis biaya tambahan${
      d?.plan === "FREE" ? " akun gratis" : ""
    } sudah tercapai. Hapus jenis biaya yang tidak dipakai${
      d?.plan === "FREE" ? ", atau upgrade ke Pro" : ""
    }.`,
  MODAL_LIMIT_REACHED: (d) =>
    `Batas ${d?.limit ? `${d.limit} ` : ""}template modal${
      d?.plan === "FREE" ? " akun gratis" : ""
    } sudah tercapai. Hapus template modal yang tidak dipakai${
      d?.plan === "FREE" ? ", atau upgrade ke Pro" : ""
    }.`,
};

// details hanya dipakai oleh pesan dinamis di atas.
export function getErrorMessage(code, fallback, details) {
  if (code && Object.hasOwn(DYNAMIC_MESSAGES, code)) {
    return DYNAMIC_MESSAGES[code](details);
  }

  // hasOwn: kode seperti "constructor" tidak boleh mengambil properti bawaan objek
  if (code && Object.hasOwn(ERROR_MESSAGES, code)) return ERROR_MESSAGES[code];

  return fallback || DEFAULT_ERROR_MESSAGE;
}

export function getValidationMessage(message) {
  if (!message) return null;

  const patterns = [
    {
      regex: /^"email" must be a valid email$/,
      message: "Format email tidak valid.",
    },
    {
      regex: /^"email" is required$/,
      message: "Email wajib diisi.",
    },
    {
      regex: /^"password" is required$/,
      message: "Kata sandi wajib diisi.",
    },
    {
      regex: /^"password" length must be at least \d+ characters long$/,
      message: "Kata sandi terlalu pendek.",
    },
    {
      regex: /^"name" is required$/,
      message: "Nama wajib diisi.",
    },
    {
      regex: /^"id" must be a valid GUID$/,
      message: "ID tidak valid.",
    },
    {
      regex: /^"is_promo" must be a boolean$/,
      message: "Nilai Promo harus true atau false.",
    },
    {
      regex: /^"is_best_seller" must be a boolean$/,
      message: "Nilai Best Seller harus true atau false.",
    },
    {
      regex: /^".+" is not allowed$/,
      message: "Data yang dikirim mengandung field yang tidak dikenali.",
    },
    {
      regex: /^".+" contains an invalid value$/,
      message: "Data yang dikirim tidak valid",
    },
  ];

  const match = patterns.find((item) => item.regex.test(message));

  return match?.message || null;
}

export default ERROR_MESSAGES;
