"use client";

import { useEffect, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import QueryState from "../query-state.jsx";
import MetricCard from "../metric-card.jsx";
import UniversalTag from "../tag.jsx";
import Button from "../button.jsx";
import downloadSheetPdf from "./download-sheet-pdf.js";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  formatDate,
  formatDateTime,
  formatRupiah,
  zoneLabel,
} from "../../lib/format.js";
import { useReceipt } from "../../features/user/receipt/hooks.js"; // sesuaikan path

const PAYMENT_TYPE = {
  DP: "DP",
  INSTALLMENT: "Cicilan",
  FULL: "Pelunasan",
};

function InfoItem({ label, children, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-xs text-secondary/60">{label}</span>
      <span className="break-words">{children || "-"}</span>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h3 className="font-medium">{children}</h3>;
}

// Satu baris di ringkasan. paid = uang yang sudah masuk (hijau, bertanda minus),
// strong = baris hasil akhir.
function SummaryRow({ label, sub, value, paid = false, strong = false, tag }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <p
          className={`break-words ${
            strong
              ? "font-semibold"
              : paid
                ? "font-medium"
                : "text-secondary/70"
          }`}
        >
          {label}
        </p>
        {sub && <p className="text-xs text-secondary/60">{sub}</p>}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {tag}
        <span
          className={`tabular-nums ${
            strong ? "text-base font-semibold" : "font-medium"
          } ${paid ? "text-emerald-600" : ""}`}
        >
          {paid ? "− " : ""}
          {value}
        </span>
      </div>
    </div>
  );
}

// Isi modal. Baru dirender saat modal terbuka, jadi kuitansi hanya diambil
// kalau memang dibuka.
function ReceiptContent({ bookingId, paymentId }) {
  const { data, error, isLoading, isFetching, refetch } = useReceipt(
    bookingId,
    paymentId,
  );
  const [exporting, setExporting] = useState(false);

  const handleExport = async (sheetProps, filename) => {
    if (exporting) return;

    setExporting(true);
    try {
      await downloadSheetPdf(sheetProps, filename);
    } catch (err) {
      notify.error("PDF gagal dibuat. Coba lagi.");
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  return (
    <QueryState
      isLoading={isLoading}
      data={data}
      onRetry={refetch}
      retrying={isFetching}
      message="Kuitansi tidak bisa dimuat."
    >
      {(receipt) => {
        const {
          invoice: meta,
          timezone,
          business,
          client,
          booking,
          items,
          payment,
          summary,
        } = receipt;
        const previous = receipt.previous_payments ?? [];
        const remainingBefore = summary.total_price - summary.paid_before;
        const typeLabel = PAYMENT_TYPE[payment.type] ?? payment.type;
        const paidAt = `${formatDateTime(payment.payment_at, timezone)} ${zoneLabel(timezone)}`;

        // Isi lembar cetak (desain sendiri, bukan salinan modal)
        const sheetProps = {
          kind: "Kuitansi",
          number: meta?.number,
          issuedText: meta?.issued_at
            ? `${formatDateTime(meta.issued_at, timezone)} ${zoneLabel(timezone)}`
            : "",
          partyLabel: "Diterima dari",
          business,
          client,
          subtitle: [
            booking?.session_type,
            booking?.start_at ? formatDate(booking.start_at, timezone) : null,
            booking?.location,
          ]
            .filter(Boolean)
            .join(" · "),
          items: items ?? [],
          infoTitle: "Detail Pembayaran",
          infoRows: [
            ["No. bayar", payment.payment_no],
            ["Tipe", typeLabel],
            ["Dibayar pada", paidAt],
            ...(payment.note ? [["Catatan", payment.note]] : []),
          ],
          totals: [
            {
              label: "Total tagihan",
              value: formatRupiah(summary.total_price),
            },
            ...previous.map((p) => ({
              label: `Pembayaran ${p.payment_no} · ${PAYMENT_TYPE[p.type] ?? p.type}`,
              value: formatRupiah(p.paid),
              tone: "paid",
            })),
            ...(previous.length > 0
              ? [
                  {
                    label: "Sisa sebelum pembayaran ini",
                    value: formatRupiah(remainingBefore),
                  },
                ]
              : []),
            {
              label: `Pembayaran ${payment.payment_no} (ini) · ${typeLabel}`,
              value: formatRupiah(payment.paid),
              tone: "paid",
            },
            {
              label: summary.remaining < 0 ? "Kelebihan bayar" : "Sisa tagihan",
              value: formatRupiah(Math.abs(summary.remaining)),
              strong: true,
            },
          ],
          highlight: {
            label: "Jumlah Dibayar",
            value: formatRupiah(payment.paid),
          },
          footer: `Terima kasih telah mempercayakan sesi Anda kepada ${business?.name ?? "kami"}`,
        };

        return (
          <div className="flex flex-col gap-3">
            <div className="flex justify-end">
              <Button
                type="button"
                secondary
                className="py-2"
                label={exporting ? "Membuat PDF..." : "Unduh PDF"}
                disabled={exporting}
                onClick={() =>
                  handleExport(sheetProps, meta?.number ?? "kuitansi")
                }
              />
            </div>

            <div
              className={
                "flex flex-col gap-4 " +
                (isFetching ? "opacity-60 transition-opacity" : "")
              }
            >
              {/* Informasi utama */}
              <div className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-medium">
                    {meta?.number ?? "Kuitansi"}
                  </h2>
                  {meta?.issued_at && (
                    <p className="mt-1 text-xs text-secondary/60">
                      Diterbitkan {formatDateTime(meta.issued_at, timezone)}{" "}
                      {zoneLabel(timezone)}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem label="Dari">{business?.name}</InfoItem>
                  <InfoItem label="Diterima dari">{client?.name}</InfoItem>
                  <InfoItem label="WhatsApp">{client?.whatsapp}</InfoItem>
                  <InfoItem label="Jenis Sesi">
                    {booking?.session_type}
                  </InfoItem>
                  <InfoItem label="Tanggal Sesi">
                    {booking?.start_at
                      ? formatDate(booking.start_at, timezone)
                      : null}
                  </InfoItem>
                  <InfoItem label="Lokasi">{booking?.location}</InfoItem>
                </div>
              </div>

              {/* Pembayaran ini */}
              <div className="flex flex-col gap-2">
                <SectionTitle>Pembayaran {payment.payment_no}</SectionTitle>

                <MetricCard
                  primary
                  name="Jumlah Dibayar"
                  value={formatRupiah(payment.paid)}
                />

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-secondary/15 bg-surface p-3 sm:grid-cols-3">
                  <InfoItem label="Tipe">{typeLabel}</InfoItem>
                  <InfoItem label="Dibayar pada">{paidAt}</InfoItem>
                  <InfoItem label="Catatan">{payment.note}</InfoItem>
                </div>
              </div>

              {/* Tagihan dikurangi pembayaran sebelumnya dan pembayaran ini */}
              <div className="flex flex-col gap-2">
                <SectionTitle>Ringkasan Tagihan</SectionTitle>

                <div className="divide-y divide-secondary/10 rounded-xl border border-secondary/15 bg-surface px-3 text-sm">
                  <SummaryRow
                    label="Total tagihan"
                    value={formatRupiah(summary.total_price)}
                  />

                  {previous.map((p) => (
                    <SummaryRow
                      key={p.payment_no}
                      paid
                      label={`Pembayaran ${p.payment_no} · ${PAYMENT_TYPE[p.type] ?? p.type}`}
                      sub={`Dibayar pada ${formatDate(p.payment_at, timezone)}`}
                      value={formatRupiah(p.paid)}
                    />
                  ))}

                  {previous.length > 0 && (
                    <SummaryRow
                      label="Sisa sebelum pembayaran ini"
                      value={formatRupiah(remainingBefore)}
                    />
                  )}

                  <SummaryRow
                    paid
                    label={`Pembayaran ${payment.payment_no} (kuitansi ini) · ${typeLabel}`}
                    sub={`Dibayar pada ${formatDate(payment.payment_at, timezone)}`}
                    value={formatRupiah(payment.paid)}
                  />

                  <SummaryRow
                    strong
                    label={
                      summary.remaining < 0 ? "Kelebihan bayar" : "Sisa tagihan"
                    }
                    value={formatRupiah(Math.abs(summary.remaining))}
                    tag={
                      summary.is_paid_off ? (
                        <UniversalTag success>Lunas</UniversalTag>
                      ) : null
                    }
                  />
                </div>
              </div>

              <p className="text-center text-xs text-secondary/50">
                Isi kuitansi dihitung ulang setiap dibuka. Kalau total booking
                atau pembayaran berubah, kuitansi yang pernah dicetak tidak ikut
                berubah.
              </p>
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}

/*
  <ReceiptModal open={receipt.open} onClose={...} bookingId={...} paymentId={...} />
*/
export default function ReceiptModal({ open, onClose, bookingId, paymentId }) {
  return (
    <ResponsiveModal open={open} onClose={onClose} title="Kuitansi" size="lg">
      {open && bookingId && paymentId ? (
        <ReceiptContent bookingId={bookingId} paymentId={paymentId} />
      ) : null}
    </ResponsiveModal>
  );
}
