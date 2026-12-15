import {
  formatDate,
  formatMonthYear,
  formatRupiah,
} from "../../../lib/format.js";

// Tiga deret yang bisa ditampilkan di grafik tren. Semuanya uang, jadi sumbu Y rupiah.
export const TREND_SERIES = [
  { key: "revenue", label: "Penjualan" },
  { key: "cash_in", label: "Uang masuk" },
  { key: "profit", label: "Keuntungan" },
];

// Langkah sumbu yang "bulat": 1, 2, 2,5, 5 x 10^n (2,5 menjaga garisnya tidak terlalu jarang)
function niceStep(range, count) {
  const raw = range / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice =
    fraction <= 1
      ? 1
      : fraction <= 2
        ? 2
        : fraction <= 2.5
          ? 2.5
          : fraction <= 5
            ? 5
            : 10;

  return nice * power;
}

/*
  Skala sumbu Y. Selalu memuat 0 (grafik batang harus bertumpu pada nol), dan nilai
  negatif (keuntungan rugi) ikut dihitung. Tanpa data: hanya tanda 0.
  -> { min, max, marks }
*/
export function axisScale(values, count = 4) {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);

  if (low === 0 && high === 0) return { min: 0, max: 1, marks: [0] };

  const step = niceStep(high - low, count);
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;

  const marks = [];
  for (let value = min; value <= max + step / 2; value += step) {
    marks.push(Number(value.toFixed(6)));
  }

  return { min, max, marks };
}

// Posisi Y (piksel dari atas area gambar) untuk satu nilai
export const scaleY = (scale, height) => (value) =>
  height - ((value - scale.min) / (scale.max - scale.min)) * height;

/*
  Batang per nilai. Batang bertumpu pada garis nol: ke atas untuk positif, ke bawah
  untuk negatif. Nilai bukan nol minimal setinggi 1 piksel supaya tetap kelihatan.
*/
export function barGeometry(values, scale, { width, height }) {
  const yOf = scaleY(scale, height);
  const zeroY = yOf(0);
  const slot = width / Math.max(values.length, 1);
  const barWidth = Math.max(Math.min(slot * 0.7, 36), 2);

  return values.map((value, index) => {
    const y = yOf(value);
    const rawHeight = Math.abs(zeroY - y);

    return {
      index,
      value,
      negative: value < 0,
      x: index * slot + (slot - barWidth) / 2,
      width: barWidth,
      y: Math.min(y, zeroY),
      height: value !== 0 ? Math.max(rawHeight, 1) : 0,
    };
  });
}

const shortMonth = (label) => {
  const [year, month] = label.split("-").map(Number);
  const name = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    "id-ID",
    {
      month: "short",
      timeZone: "UTC",
    },
  );

  return `${name} ${String(year).slice(2)}`;
};

// Label sumbu X. Harian: tanggalnya saja, dijarangkan supaya tidak bertumpuk.
// Bulanan: semua titik ("Des 26").
export function xLabels(points, granularity, maxLabels = 8) {
  if (granularity === "month") {
    return points.map((point, index) => ({
      index,
      text: shortMonth(point.label),
    }));
  }

  const every = Math.max(1, Math.ceil(points.length / maxLabels));

  return points
    .map((point, index) => ({
      index,
      text: String(Number(point.label.slice(8, 10))),
    }))
    .filter((_, index) => index % every === 0);
}

// Label lengkap untuk tooltip: "1 Desember 2026" atau "Desember 2026"
export function pointLabel(point, granularity) {
  if (granularity === "month") {
    const [year, month] = point.label.split("-").map(Number);
    return formatMonthYear(year, month - 1);
  }

  return formatDate(`${point.label}T00:00:00.000Z`, "UTC");
}

export const tooltipText = (point, key, granularity) =>
  `${pointLabel(point, granularity)}: ${formatRupiah(point[key] ?? 0)}`;

// Jumlah satu deret di seluruh periode. Sama dengan total di cash / sales.
export const seriesTotal = (points, key) =>
  points.reduce((sum, point) => sum + (point[key] ?? 0), 0);
