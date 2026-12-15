"use client";

import { useEffect, useState } from "react";
import Button from "../button.jsx";
import downloadSheetPdf from "./download-sheet-pdf.js";
import Link from "next/link";
import ResponsiveModal from "../responsive-modal.jsx";
import QueryState from "../query-state.jsx";
import DataTable from "../data-table.jsx";
import MetricCard from "../metric-card.jsx";
import UniversalTag from "../tag.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  formatDate,
  formatDateTime,
  formatRupiah,
  formatTimeRange,
  zoneLabel,
} from "../../lib/format.js";
import { useInvoice } from "../../features/user/invoice/hooks.js";
import {
  invoiceStatusLabel,
  amountDue,
  invoiceSummaryRows,
} from "../../features/user/invoice/utils.js";
import {
  splitRows,
  rowMoney,
  withBreakdown,
} from "../../features/user/invoice/received-rows.js";
import { useBankAccounts } from "../../features/user/bank-account/hooks.js"; // sesuaikan path

const STATUS_TAG = {
  PAID: { success: true },
  PARTIAL: { warning: true },
  UNPAID: { danger: true },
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

const itemColumns = [
  { header: "No", render: (_, i) => i + 1, className: "w-12" },
  {
    header: "Item",
    align: "left",
    primary: true,
    render: (row) => row.name ?? row.description ?? "-",
  },
  {
    header: "Harga",
    render: (row) => formatRupiah(row.price ?? row.amount ?? 0),
  },
];

// Isi modal. Baru dirender saat modal terbuka, jadi invoice dan rekening hanya
// diambil kalau memang dibuka.
function InvoiceContent({ bookingId }) {
  const { data, error, isLoading, isFetching, refetch } = useInvoice(bookingId);

  // Rekening tidak ada di respons invoice. Gagal memuatnya tidak boleh
  // menghalangi invoice, jadi cukup tidak ditampilkan.
  const { data: accounts } = useBankAccounts();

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
      message="Invoice tidak bisa dimuat."
    >
      {(invoice) => {
        const {
          invoice: meta,
          timezone,
          business,
          client,
          booking,
          items,
          summary,
        } = invoice;

        const due = amountDue(summary);
        const { summaryRows, receivedRows } = splitRows(
          withBreakdown(invoiceSummaryRows(invoice) ?? [], summary.total_price),
        );
        const showBank = meta.status !== "PAID" && accounts?.length > 0;
        const noBank = meta.status !== "PAID" && accounts?.length === 0;

        const issued = meta.issued_at ?? meta.generated_at;

        // Isi lembar cetak (desain sendiri, bukan salinan modal)
        const sheetProps = {
          kind: "Invoice",
          number: meta.number,
          issuedText: issued
            ? `${formatDateTime(issued, timezone)} ${zoneLabel(timezone)}`
            : "",
          partyLabel: "Ditagihkan kepada",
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
          infoTitle: showBank ? "Metode Pembayaran" : "Detail Invoice",
          infoRows: showBank
            ? accounts.map((a) => [
                a.bank_name,
                `${a.account_number} a.n. ${a.account_name}`,
              ])
            : [["Status", invoiceStatusLabel(meta.status)]],
          totals: [
            ...summaryRows.map((row) => ({
              label: row.label,
              value: rowMoney(row),
            })),
            ...receivedRows.map((row) => ({
              label: `${row.title} · ${row.date}`,
              value: rowMoney(row),
              tone: "paid",
            })),
          ],
          highlight: due
            ? { label: due.label, value: formatRupiah(due.amount) }
            : {
                label: "Total tagihan",
                value: formatRupiah(summary.total_price),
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
                onClick={() => handleExport(sheetProps, meta.number)}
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
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-medium">
                      {meta.number}
                    </h2>
                    <p className="mt-1 text-xs text-secondary/60">
                      Dibuat{" "}
                      {formatDateTime(
                        meta.issued_at ?? meta.generated_at,
                        timezone,
                      )}{" "}
                      {zoneLabel(timezone)}
                    </p>
                  </div>

                  <UniversalTag {...(STATUS_TAG[meta.status] ?? {})}>
                    {invoiceStatusLabel(meta.status)}
                  </UniversalTag>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem label="Dari">{business?.name}</InfoItem>
                  <InfoItem label="Ditagihkan kepada">{client?.name}</InfoItem>
                  <InfoItem label="WhatsApp">{client?.whatsapp}</InfoItem>
                  <InfoItem label="Jenis Sesi">
                    {booking?.session_type}
                  </InfoItem>
                  <InfoItem label="Tanggal">
                    {booking?.start_at
                      ? formatDate(booking.start_at, timezone)
                      : null}
                  </InfoItem>
                  <InfoItem label="Jam">
                    {booking?.start_at
                      ? formatTimeRange(
                          booking.start_at,
                          booking.end_at,
                          timezone,
                        )
                      : null}
                  </InfoItem>
                  <InfoItem label="Lokasi" className="sm:col-span-2">
                    {booking?.location}
                  </InfoItem>
                </div>
              </div>

              {/* Ringkasan tagihan */}
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {due && (
                  <MetricCard
                    primary
                    name={due.label}
                    value={formatRupiah(due.amount)}
                  />
                )}
                <MetricCard
                  primary={!due}
                  name="Total Tagihan"
                  value={formatRupiah(summary.total_price)}
                />
                {summary.paid != null && (
                  <MetricCard
                    name="Sudah Dibayar"
                    value={formatRupiah(summary.paid)}
                  />
                )}
              </div>

              {/* Rincian tagihan */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <SectionTitle>Rincian Tagihan</SectionTitle>
                  <span className="text-xs text-secondary/60">
                    {items?.length ?? 0} item
                  </span>
                </div>

                {!items?.length ? (
                  <p className="py-8 text-center text-secondary/70">
                    Invoice ini belum punya item.
                  </p>
                ) : (
                  <DataTable
                    accentHeader
                    columns={itemColumns}
                    data={items}
                    rowKey={(row, i) => row.id ?? i}
                  />
                )}
              </div>

              {/* Ringkasan tagihan: total, DP yang diminta, sisa */}
              {summaryRows.length > 0 && (
                <div className="flex flex-col gap-2">
                  <SectionTitle>Ringkasan Tagihan</SectionTitle>

                  <dl className="divide-y divide-secondary/10 rounded-xl border border-secondary/15 bg-surface px-3 text-sm">
                    {summaryRows.map((row, i) => (
                      <div
                        key={row.key ?? i}
                        className="flex items-baseline justify-between gap-4 py-2"
                      >
                        <dt className="min-w-0 break-words text-secondary/70">
                          {row.label}
                        </dt>
                        <dd className="shrink-0 font-medium tabular-nums">
                          {rowMoney(row)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {/* Pembayaran yang sudah masuk: judul, tag, dan tanda minus
                supaya jelas ini uang yang sudah dibayar, bukan tagihan */}
              {receivedRows.length > 0 && (
                <div className="flex flex-col gap-2">
                  <SectionTitle>Sudah Dibayar</SectionTitle>

                  <ul className="divide-y divide-secondary/10 rounded-xl border border-secondary/15 bg-surface px-3 text-sm">
                    {receivedRows.map((row, i) => (
                      <li
                        key={row.key ?? i}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <div className="min-w-0">
                          <p className="break-words font-medium">{row.title}</p>
                          <p className="text-xs text-secondary/60">
                            Dibayar pada {row.date}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <UniversalTag success>Sudah dibayar</UniversalTag>
                          <span className="font-medium tabular-nums text-emerald-600">
                            − {rowMoney(row)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tujuan transfer */}
              {(showBank || noBank) && (
                <div className="flex flex-col gap-2">
                  <SectionTitle>Pembayaran ke</SectionTitle>

                  {showBank ? (
                    <ul className="flex flex-col gap-2">
                      {accounts.map((account) => (
                        <li
                          key={account.id}
                          className="rounded-xl border border-secondary/15 bg-surface p-3 text-sm"
                        >
                          <p className="break-words font-medium">
                            {account.bank_name} {account.account_number}
                          </p>
                          <p className="text-secondary/60">
                            a.n. {account.account_name}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-secondary/70">
                      Belum ada rekening, jadi tujuan transfer tidak tercantum.{" "}
                      <Link href="/payments" className="text-accent underline">
                        Tambah rekening
                      </Link>
                    </p>
                  )}
                </div>
              )}

              <p className="text-center text-xs text-secondary/50">
                Isi invoice dihitung ulang setiap dibuka. Kalau total booking
                atau pembayaran berubah, invoice yang pernah dicetak tidak ikut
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
  <BookingInvoiceModal open={invoicing} onClose={...} bookingId={booking?.id} />
*/
export default function BookingInvoiceModal({ open, onClose, bookingId }) {
  return (
    <ResponsiveModal open={open} onClose={onClose} title="Invoice" size="lg">
      {open && bookingId ? <InvoiceContent bookingId={bookingId} /> : null}
    </ResponsiveModal>
  );
}
