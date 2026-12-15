import { formatDate, formatRupiah } from "../../../lib/format.js";
import { paymentLabel } from "../../../lib/paper-utils.js";

// Rute halaman kuitansi. /booking/[id]/invoice dicadangkan untuk invoice booking.
export const receiptPath = (bookingId, paymentId) =>
  `/booking/${bookingId}/payments/${paymentId}/receipt`;

const RECEIPT_TITLES = {
  DP: "Kuitansi DP",
  INSTALLMENT: "Kuitansi Cicilan",
  FULL: "Kuitansi Lunas",
};

// Ditentukan dari type pembayaran, bukan dari apakah booking sudah lunas
export const receiptTitle = (type) =>
  Object.hasOwn(RECEIPT_TITLES, type) ? RECEIPT_TITLES[type] : "Kuitansi";

/*
  Baris tabel ringkasan, urut: pembayaran sebelumnya, pembayaran ini, total
  dibayar, sisa. tone: "normal" | "highlight" | "total" | "muted".
  Angka diambil dari summary server, tidak dihitung ulang di sini.
*/
export function paymentSummaryRows(receipt) {
  const { payment, summary, timezone } = receipt;
  const previous = receipt.previous_payments ?? [];
  const when = (iso) => formatDate(iso, timezone);

  const rows = previous.map((item, index) => ({
    key: `previous-${item.payment_no}`,
    label: `${paymentLabel(item, previous.slice(0, index))} (${when(item.payment_at)})`,
    value: formatRupiah(item.paid),
    tone: "normal",
  }));

  rows.push({
    key: "current",
    label: `${paymentLabel(payment, previous)} (${when(payment.payment_at)})`,
    value: formatRupiah(payment.paid),
    tone: "highlight",
  });

  rows.push({
    key: "paid-total",
    label: "Total dibayar",
    value: formatRupiah(summary.paid_total),
    tone: "total",
  });

  // remaining negatif = kelebihan bayar
  rows.push(
    summary.remaining < 0
      ? {
          key: "overpaid",
          label: "Kelebihan bayar",
          value: formatRupiah(-summary.remaining),
          tone: "total",
        }
      : {
          key: "remaining",
          label: "Sisa tagihan",
          value: formatRupiah(summary.remaining),
          tone: "total",
        },
  );

  if (!summary.is_paid_off) {
    if (summary.remaining_dp > 0) {
      rows.push({
        key: "remaining-dp",
        label: "Sisa DP",
        value: formatRupiah(summary.remaining_dp),
        tone: "muted",
      });
    }
    if (summary.remaining_installment > 0) {
      rows.push({
        key: "remaining-installment",
        label: "Sisa cicilan",
        value: formatRupiah(summary.remaining_installment),
        tone: "muted",
      });
    }
  }

  return rows;
}
