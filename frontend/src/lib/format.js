// "0812-3456-789" atau "+62 812..." -> "https://wa.me/62812..."
export function whatsappUrl(phone, text) {
  if (!phone) return null;

  let digits = String(phone).replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;

  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}
// ("...T13:00Z", "...T15:00Z") -> "20.00–22.00"
// Kunci hari di zona tertentu: "2026-11-29"
const dayKey = (iso, timeZone) =>
  new Date(iso).toLocaleDateString("en-CA", { timeZone });

// "2026-11-29T..." -> "29 Nov"
const shortDate = (iso, timeZone) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone,
  });

/*
  Satu hari : "20.00–22.00"
  Beda hari : "29 Nov 23.00 – 30 Nov 02.00"
*/

// Nilai <input type="datetime-local"> adalah jam dinding tanpa zona
// ("2026-12-10T09:00"). Fungsi ini menempelkan offset zona akun lalu
// mengubahnya ke ISO UTC, sesuai aturan API (request wajib bawa offset).
// Tidak valid -> null.
export function zonedInputToUtcIso(value, timeZone = "Asia/Jakarta") {
  if (!value) return null;
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  const offset = ZONE_OFFSETS[timeZone] ?? ZONE_OFFSETS["Asia/Jakarta"];
  const date = new Date(`${withSeconds}${offset}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

const compactFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// 1000 -> "Rp 1.000"
export const formatRupiah = (value) => rupiahFormatter.format(value ?? 0);

// 1250 -> "1.250"
export const formatNumber = (value) => numberFormatter.format(value ?? 0);

// 1500000 -> "1,5 jt" (buat sumbu grafik atau ruang sempit)
export const formatCompact = (value) => compactFormatter.format(value ?? 0);

// ---------- Input uang ----------

// Dipakai sebagai `format` di field uang. Hanya angka yang diambil:
// "200000" / "rp 200.000" / "2a00000" -> "Rp 200.000". Kosong -> "".
export const formatRupiahInput = (value) => {
  const digits = String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, 15);
  if (!digits) return "";
  return `Rp ${numberFormatter.format(Number(digits))}`;
};

// "Rp 200.000" -> 200000. Kosong -> null (untuk field opsional).
export const parseRupiahInput = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : null;
};

// "2026-11-29T13:00:00.000Z" + "Asia/Jakarta" -> "20.00"
export const formatTime = (iso, timeZone = "Asia/Jakarta") =>
  new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });

// "2026-11-30T03:00:00.000Z" -> "30 November 2026"
export const formatDate = (iso, timeZone = "Asia/Jakarta") =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  });

// "0812-3456-789" atau "+62 812..." -> "https://wa.me/62812..."

// ("...T13:00Z", "...T15:00Z") -> "20.00–22.00"
export const formatTimeRange = (startIso, endIso, timeZone = "Asia/Jakarta") =>
  endIso
    ? `${formatTime(startIso, timeZone)}–${formatTime(endIso, timeZone)}`
    : formatTime(startIso, timeZone);

// ---------- Input form -> API ----------

// Zona waktu Indonesia tidak punya DST, jadi offset-nya tetap.
const ZONE_OFFSETS = {
  "Asia/Jakarta": "+07:00",
  "Asia/Makassar": "+08:00",
  "Asia/Jayapura": "+09:00",
};

const ZONE_LABELS = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

// "Asia/Jakarta" -> "WIB"
export const zoneLabel = (timeZone) => ZONE_LABELS[timeZone] ?? timeZone;

// Nilai <input type="datetime-local"> adalah jam dinding tanpa zona
// ("2026-12-10T09:00"). Fungsi ini menempelkan offset zona akun lalu
// mengubahnya ke ISO UTC, sesuai aturan API (request wajib bawa offset).
// Tidak valid -> null.
// ---------- Booking ----------

const BOOKING_STATUS_LABELS = {
  INQUIRY: "Inquiry",
  PENDING_DP: "Menunggu DP",
  CONFIRMED: "Terkonfirmasi",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

// Untuk <select> filter status: [{ value: "INQUIRY", label: "Inquiry" }, ...]
export const BOOKING_STATUS_OPTIONS = Object.entries(BOOKING_STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
);

// "PENDING_DP" -> "Menunggu DP"
export const formatBookingStatus = (status) =>
  BOOKING_STATUS_LABELS[status] ?? status;

// "PAID" -> "Lunas", "UNPAID" -> "Belum lunas"
export const formatPaymentStatus = (status) =>
  status === "PAID" ? "Lunas" : "Belum lunas";

// "2026-12-01" + "Asia/Jakarta" -> ISO UTC awal hari di zona itu
export const dayStartIso = (date, timeZone) =>
  zonedInputToUtcIso(`${date}T00:00:00`, timeZone);

// "2026-12-31" + "Asia/Jakarta" -> ISO UTC akhir hari di zona itu
export const dayEndIso = (date, timeZone) =>
  zonedInputToUtcIso(`${date}T23:59:59`, timeZone);
// "siti.foto" -> "@siti.foto", kosong -> "-"
export const formatInstagram = (handle) => (handle ? `@${handle}` : "-");
// ---------- Kalender ----------

const CALENDAR_TYPE_LABELS = {
  SESSION: "Sesi foto",
  BOOKING_DEADLINE: "Deadline booking",
  WORKFLOW_DEADLINE: "Deadline tahap",
};

// Untuk <select> filter jenis: [{ value: "SESSION", label: "Sesi foto" }, ...]
export const CALENDAR_TYPE_OPTIONS = Object.entries(CALENDAR_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

// "SESSION" -> "Sesi foto"
export const formatCalendarType = (type) => CALENDAR_TYPE_LABELS[type] ?? type;

// "2026-12-13T02:00:00.000Z" + "Asia/Jakarta" -> "2026-12-13"
// (tanggal di zona itu, dipakai sebagai kunci pengelompokan per hari)
export function dateKey(iso, timeZone = "Asia/Jakarta") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Tanggal hari ini di zona itu, mis. "2026-12-02"
export const todayKey = (timeZone = "Asia/Jakarta") =>
  dateKey(new Date().toISOString(), timeZone);

// (2026, 11) -> "Desember 2026"  (bulan 0-11, seperti Date)
export const formatMonthYear = (year, month) =>
  new Date(Date.UTC(year, month, 1)).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

// "2026-12-13" -> "Minggu, 13 Desember 2026"
export const formatDayLabel = (key) =>
  new Date(`${key}T00:00:00Z`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
// "+62 812-3456-7890" / "6281234567890" / "0812-3456-7890" -> "081234567890"
// (sama dengan normalisasi di backend, dipakai untuk mencocokkan klien)
export function normalizeWhatsapp(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
}
// "2026-11-29T..." + "Asia/Jakarta" -> "29 Nov"
export const formatShortDate = (iso, timeZone = "Asia/Jakarta") =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone,
  });

// Card pipeline -> "Terlambat 3 hari", "Deadline hari ini", dll.
export const formatDeadlineLabel = (card) => {
  if (!card.deadline) return "Belum ada deadline";
  if (card.is_overdue) {
    return `Terlambat ${Math.abs(card.days_left)} hari`;
  }
  if (card.days_left === 0) return "Deadline hari ini";

  return `${card.days_left} hari lagi`;
};
// ---------- Pipeline ----------

// 2 -> "2 hari lagi", 0 -> "Hari ini", -3 -> "Terlambat 3 hari",
// null -> "Belum ada deadline"
export function formatDaysLeft(daysLeft) {
  if (daysLeft === null || daysLeft === undefined) return "Belum ada deadline";
  if (daysLeft === 0) return "Hari ini";
  return daysLeft > 0
    ? `${daysLeft} hari lagi`
    : `Terlambat ${Math.abs(daysLeft)} hari`;
}

// "2026-11-30T03:00:00.000Z" -> "30 November 2026, 10.00"
export const formatDateTime = (iso, timeZone = "Asia/Jakarta") =>
  `${formatDate(iso, timeZone)}, ${formatTime(iso, timeZone)}`;
// "20 Desember 2026, 10.00–12.00"; beda hari: "29 November 2026, 23.00 – 30 November 2026, 02.00"
export const formatSchedule = (startIso, endIso, timeZone = "Asia/Jakarta") => {
  if (!startIso) return "-";
  if (!endIso) return formatDateTime(startIso, timeZone);
  return dateKey(startIso, timeZone) === dateKey(endIso, timeZone)
    ? `${formatDate(startIso, timeZone)}, ${formatTimeRange(startIso, endIso, timeZone)}`
    : `${formatDateTime(startIso, timeZone)} – ${formatDateTime(endIso, timeZone)}`;
};
