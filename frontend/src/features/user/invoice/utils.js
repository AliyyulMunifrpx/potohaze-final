import { formatDate, formatRupiah } from "../../../lib/format.js";
import { paymentLabel } from "../../../lib/paper-utils.js";
import { receiptPath } from "../receipt/utils.js";

export const invoicePath = (bookingId) => `/booking/${bookingId}/invoice`;

const STATUS_LABELS = {
  PAID: "Lunas",
  PARTIAL: "Belum lunas",
  UNPAID: "Belum dibayar",
};

// status dari server: PAID dicek pertama (booking Rp 0 langsung PAID), lalu UNPAID
// (belum ada uang masuk), selain itu PARTIAL.
export const invoiceStatusLabel = (status) =>
  Object.hasOwn(STATUS_LABELS, status)
    ? STATUS_LABELS[status]
    : (status ?? "-");

/*
  Berapa yang ditagih SEKARANG, atau null kalau tidak ada yang perlu dibayar.
  DP didahulukan: pembayaran selain tipe DP tidak bisa menutup DP yang belum dibayar,
  jadi selama masih ada sisa DP, itulah yang ditagih.
*/
export function amountDue(summary) {
  if (!summary || summary.remaining <= 0) return null;

  if (summary.remaining_dp > 0) {
    return {
      kind: "DP",
      label: "Mohon dibayar (DP)",
      // jaga-jaga kalau data lama membuat sisa DP lebih besar dari sisa total
      amount: Math.min(summary.remaining_dp, summary.remaining),
    };
  }

  return {
    kind: "REMAINING",
    label: "Sisa pembayaran",
    amount: summary.remaining,
  };
}

/*
  Baris tabel ringkasan: DP yang diminta, tiap pembayaran (dengan tautan ke
  kuitansinya), total dibayar, sisa. tone: "normal" | "total" | "muted".
  Angka diambil dari summary server, tidak dihitung ulang di sini.
*/
export function invoiceSummaryRows(invoice) {
  const { summary, timezone, booking } = invoice;
  const payments = invoice.payments ?? [];
  const rows = [];

  if (summary.dp_amount !== null && summary.dp_amount !== undefined) {
    rows.push({
      key: "dp-requested",
      label: "DP yang diminta",
      value: formatRupiah(summary.dp_amount),
      tone: "normal",
    });
  }

  if (payments.length === 0) {
    rows.push({
      key: "no-payments",
      label: "Belum ada pembayaran",
      value: "",
      tone: "muted",
    });
  }

  payments.forEach((payment, index) => {
    rows.push({
      key: `payment-${payment.id ?? payment.payment_no}`,
      label: `${paymentLabel(payment, payments.slice(0, index))} (${formatDate(payment.payment_at, timezone)})`,
      value: formatRupiah(payment.paid),
      tone: "normal",
      href: payment.id ? receiptPath(booking.id, payment.id) : undefined,
    });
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

  if (summary.remaining > 0) {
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
