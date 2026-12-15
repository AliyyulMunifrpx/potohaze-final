import { formatDate, formatRupiah, zoneLabel } from "../../../lib/format.js";

/* ----------------------------- Tanggal dan rentang ----------------------------- */

// Kunci tanggal "YYYY-MM-DD" dihitung murni sebagai tanggal kalender (UTC), tanpa
// zona waktu, jadi tidak ada pergeseran sehari. "Hari ini" di zona user datang
// dari todayKey(timezone) milik lib/format.js.

const DAY_MS = 86_400_000;
const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateKey(key) {
  const match = DATE_KEY.exec(key ?? "");
  if (!match) return false;

  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  const date = new Date(Date.UTC(year, month - 1, day));

  // 2026-02-30 meluap jadi 2 Maret, jadi dianggap tidak valid
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const toDate = (key) => new Date(`${key}T00:00:00.000Z`);
const toKey = (date) => date.toISOString().slice(0, 10);

export const addDays = (key, days) =>
  toKey(new Date(toDate(key).getTime() + days * DAY_MS));

// from dan to sama-sama ikut dihitung: dari = ke -> 1 hari
export const daysInclusive = (from, to) =>
  Math.round((toDate(to) - toDate(from)) / DAY_MS) + 1;

const monthStart = (key) => `${key.slice(0, 7)}-01`;

function monthEnd(key) {
  const date = toDate(monthStart(key));
  date.setUTCMonth(date.getUTCMonth() + 1, 0); // hari ke-0 bulan depan = hari terakhir bulan ini
  return toKey(date);
}

export const MAX_RANGE_DAYS = 366;

// Pilihan di filter. "Bulan ini" jadi placeholder (value kosong) di TableSection.
export const PRESET_OPTIONS = [
  { value: "last_month", label: "Bulan lalu" },
  { value: "last_30_days", label: "30 hari terakhir" },
  { value: "this_year", label: "Tahun ini" },
  { value: "custom", label: "Pilih tanggal" },
];

// today = tanggal hari ini di zona user ("YYYY-MM-DD"). Selalu mengembalikan from dan to.
export function presetRange(preset, today) {
  switch (preset) {
    case "last_month": {
      const lastDayOfPrevious = addDays(monthStart(today), -1);
      return { from: monthStart(lastDayOfPrevious), to: lastDayOfPrevious };
    }
    case "last_30_days":
      return { from: addDays(today, -29), to: today }; // 30 hari termasuk hari ini
    case "this_year":
      return {
        from: `${today.slice(0, 4)}-01-01`,
        to: `${today.slice(0, 4)}-12-31`,
      };
    case "this_month":
    default:
      return { from: monthStart(today), to: monthEnd(today) };
  }
}

// Pesan error, atau "" kalau rentang boleh dikirim. Aturan sama dengan server
// supaya tidak menunggu 400 untuk hal yang sudah bisa diketahui di form.
export function validateRange(from, to) {
  if (!from || !to) return "Isi tanggal mulai dan tanggal akhir.";
  if (!isValidDateKey(from) || !isValidDateKey(to))
    return "Tanggal tidak valid.";
  if (to < from) return "Tanggal akhir tidak boleh sebelum tanggal mulai.";
  if (daysInclusive(from, to) > MAX_RANGE_DAYS) {
    return `Rentang maksimal ${MAX_RANGE_DAYS} hari.`;
  }
  return "";
}

// "2026-12-01" -> "1 Desember 2026"
export const formatDateKey = (key) => formatDate(`${key}T00:00:00.000Z`, "UTC");

// "1 Desember 2026 sampai 31 Desember 2026 (31 hari, WIB)"
export function periodLabel(period) {
  const from = formatDateKey(period.from);
  const range =
    period.from === period.to
      ? from
      : `${from} sampai ${formatDateKey(period.to)}`;

  return `${range} (${period.days} hari, ${zoneLabel(period.timezone)})`;
}

/* --------------------------------- Persen --------------------------------- */

const percent = (value) =>
  value.toLocaleString("id-ID", { maximumFractionDigits: 1 });

// null -> "-" (mis. margin saat penjualan 0)
export const formatPercent = (value) =>
  value === null || value === undefined ? "-" : `${percent(value)}%`;

/*
  Label dan warna tag untuk satu baris perbandingan { current, previous, change_percent }.
  change_percent null kalau periode sebelumnya 0: "Baru" kalau sekarang ada isinya,
  selain itu "-". tone dipakai langsung sebagai props UniversalTag.
*/
export function changeInfo(item) {
  if (!item) return { label: "-", tone: {} };

  const { current, previous, change_percent: change } = item;

  if (change === null || change === undefined) {
    return previous === 0 && current > 0
      ? { label: "Baru", tone: { info: true } }
      : { label: "-", tone: {} };
  }

  if (change > 0)
    return { label: `+${percent(change)}%`, tone: { success: true } };
  if (change < 0)
    return { label: `-${percent(Math.abs(change))}%`, tone: { danger: true } };
  return { label: "0%", tone: {} };
}

/* ----------------------------- Baris untuk tabel ----------------------------- */

const dash = (value, format = String) =>
  value === null || value === undefined ? "-" : format(value);

const COMPARISON_ROWS = [
  ["cash", "Uang masuk", formatRupiah],
  ["revenue", "Penjualan", formatRupiah],
  ["profit", "Keuntungan", formatRupiah],
  ["bookings", "Booking", (value) => String(value ?? 0)],
];

export function comparisonRows(comparison) {
  return COMPARISON_ROWS.map(([key, label, format]) => {
    const item = comparison?.[key];

    return {
      key,
      label,
      current: format(item?.current),
      previous: format(item?.previous),
      change: changeInfo(item),
    };
  });
}

// Rincian penjualan: dari harga paket sampai yang belum terbayar
export function salesRows(sales) {
  return [
    {
      key: "package",
      label: "Harga paket",
      value: dash(sales.package_revenue, formatRupiah),
    },
    {
      key: "additional",
      label: "Biaya tambahan",
      value: dash(sales.additional_cost_revenue, formatRupiah),
    },
    {
      key: "revenue",
      label: "Total penjualan",
      value: dash(sales.revenue, formatRupiah),
      strong: true,
    },
    { key: "modal", label: "Modal", value: dash(sales.modal, formatRupiah) },
    {
      key: "profit",
      label: "Keuntungan",
      value: dash(sales.profit, formatRupiah),
      strong: true,
    },
    {
      key: "margin",
      label: "Margin",
      value: formatPercent(sales.margin_percent),
    },
    {
      key: "average",
      label: "Rata-rata per booking",
      value: dash(sales.avg_booking_value, formatRupiah),
    },
    {
      key: "paid",
      label: "Sudah dibayar (sampai sekarang)",
      value: dash(sales.paid_to_date, formatRupiah),
    },
    {
      key: "outstanding",
      label: "Belum terbayar (sampai sekarang)",
      value: dash(sales.outstanding, formatRupiah),
    },
  ];
}

const CASH_TYPES = [
  ["DP", "DP"],
  ["INSTALLMENT", "Cicilan"],
  ["FULL", "Pelunasan"],
];

// by_type selalu memuat ketiganya (0 kalau kosong); jumlahnya sama dengan total
export function cashRows(cash) {
  const rows = CASH_TYPES.map(([type, label]) => ({
    key: type,
    label,
    count: cash.by_type?.[type]?.count ?? 0,
    amount: formatRupiah(cash.by_type?.[type]?.amount ?? 0),
  }));

  rows.push({
    key: "total",
    label: "Total",
    count: cash.payments_count ?? 0,
    amount: formatRupiah(cash.total ?? 0),
  });

  return rows;
}

const STATUS_ORDER = [
  "INQUIRY",
  "PENDING_DP",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

// Semua status booking yang jadwalnya di periode. INQUIRY dan CANCELLED tidak masuk penjualan.
export function statusRows(bookings) {
  return STATUS_ORDER.map((status) => ({
    key: status,
    status,
    count: bookings.by_status?.[status]?.count ?? 0,
    value: formatRupiah(bookings.by_status?.[status]?.total_price ?? 0),
  }));
}

// items (maks 10) + baris "Lainnya" untuk sisanya. Jumlah keduanya selalu sama dengan totalnya.
export function breakdownRows(group, noun) {
  const rows = (group?.items ?? []).map((item, index) => ({
    ...item,
    key: `${item.customer_id ?? item.name}-${index}`,
  }));

  if (group?.others) {
    rows.push({
      ...group.others,
      key: "others",
      name: `Lainnya (${group.others.groups} ${noun})`,
      isOthers: true,
    });
  }

  return rows;
}

// Periode tanpa pembayaran dan tanpa booking sama sekali
export const isEmptyReport = (report) =>
  (report.cash?.total ?? 0) === 0 &&
  (report.bookings?.total ?? 0) === 0 &&
  (report.sales?.bookings ?? 0) === 0;
