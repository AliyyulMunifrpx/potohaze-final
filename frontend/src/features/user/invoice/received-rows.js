import { formatRupiah } from "../../../lib/format.js";

// Baris pembayaran yang sudah masuk berlabel "DP (6 Desember 2026)", yaitu
// teks diikuti tanggal dalam kurung. Dipisah dari baris tagihan supaya
// nominalnya tidak terbaca sebagai jumlah yang harus dibayar.
const RECEIVED_ROW = /^(.*?)\s*\((.+)\)\s*$/;

export function splitRows(rows) {
  const summaryRows = [];
  const receivedRows = [];

  for (const row of rows) {
    // Baris yang kita tambahkan sendiri (derived) selalu masuk ringkasan
    // tagihan, walaupun labelnya memakai kurung.
    const match =
      !row.derived && typeof row.label === "string"
        ? row.label.match(RECEIVED_ROW)
        : null;

    if (match) receivedRows.push({ ...row, title: match[1], date: match[2] });
    else summaryRows.push(row);
  }

  return { summaryRows, receivedRows };
}

// Nilai baris bisa berupa angka atau teks yang sudah diformat ("Rp 200.000").
// Keduanya dibaca sebagai angka rupiah bulat.
const numeric = (row) => {
  const value = row?.value ?? row?.amount;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const digits = value.replace(/\D/g, "");
    return digits ? Number(digits) : NaN;
  }
  return NaN;
};

// Lengkapi rincian supaya angkanya nyambung:
//   Total tagihan = DP yang diminta + Cicilan
// Tanpa baris cicilan, "DP diminta 200.000, dibayar 300.000, sisa 0" terlihat
// janggal. Baris yang sudah ada tidak diubah, dan tidak ada yang ditambah kalau
// nilainya tidak bisa dihitung.
export function withBreakdown(rows, totalPrice) {
  const out = [...rows];

  const totalRow = out.find((row) => /^total (tagihan|harga)/i.test(row.label));
  const total =
    totalPrice != null &&
    totalPrice !== "" &&
    Number.isFinite(Number(totalPrice))
      ? Number(totalPrice)
      : numeric(totalRow);

  const dpIndex = out.findIndex((row) => /^dp yang diminta/i.test(row.label));
  const dp = dpIndex >= 0 ? numeric(out[dpIndex]) : NaN;

  if (Number.isFinite(dp) && Number.isFinite(total) && total > dp) {
    out.splice(dpIndex + 1, 0, {
      key: "installment",
      derived: true,
      label: "Cicilan (di luar DP)",
      value: total - dp,
    });
  }

  if (!totalRow && Number.isFinite(total)) {
    out.unshift({
      key: "total",
      derived: true,
      label: "Total tagihan",
      value: total,
    });
  }

  return out;
}

export function rowMoney(row) {
  const value = row.value ?? row.amount;
  return typeof value === "number" ? formatRupiah(value) : (value ?? "-");
}
