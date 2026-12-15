import { formatDateTime, formatRupiah, zoneLabel } from "../../lib/format.js";
import {
  PaperHeader,
  PaperParties,
  PaperItems,
  PaperSummaryTable,
  SectionTitle,
} from "../paper-sections.jsx";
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

// Warna cap status. Eksplisit (bukan token tema) karena dicetak di kertas putih.
const STATUS_STAMP = {
  PAID: "border-emerald-600 text-emerald-700",
  PARTIAL: "border-amber-600 text-amber-700",
  UNPAID: "border-red-600 text-red-700",
};

/*
  invoice      = respons GET /bookings/:id/invoice
  bankAccounts = daftar rekening (GET /bank-accounts), opsional. Respons invoice
                 tidak membawa rekening, jadi diambil terpisah supaya klien tahu
                 ke mana harus transfer. Tidak ditampilkan kalau sudah lunas.
*/
export default function InvoiceDocument({ invoice, bankAccounts }) {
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
  const showBank = meta.status !== "PAID" && bankAccounts?.length > 0;

  return (
    <article
      aria-label={`Invoice ${meta.number}`}
      className="paper-sheet mx-auto w-full max-w-[820px] bg-white p-6 text-sm text-neutral-900 shadow-sm sm:p-10 print:p-0 print:shadow-none"
    >
      <PaperHeader
        business={business}
        title="Invoice"
        number={meta.number}
        dateText={`${formatDateTime(meta.generated_at, timezone)} ${zoneLabel(timezone)}`}
      >
        <p
          className={`mt-2 inline-block rounded border-2 px-3 py-0.5 text-sm font-bold uppercase tracking-widest ${
            STATUS_STAMP[meta.status] ?? "border-neutral-400 text-neutral-600"
          }`}
        >
          {invoiceStatusLabel(meta.status)}
        </p>
      </PaperHeader>

      <PaperParties
        partyTitle="Ditagihkan kepada"
        client={client}
        booking={booking}
        timezone={timezone}
      />

      <PaperItems items={items} totalPrice={summary.total_price} />

      {/* Yang harus dibayar sekarang: baris sendiri supaya tidak tercampur
          dengan riwayat pembayaran di bawahnya */}
      {due && (
        <section
          aria-label="Jumlah yang harus dibayar"
          className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded border-2 border-accent px-5 py-4 print:break-inside-avoid"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            {due.label}
          </p>
          <p className="text-2xl font-bold tabular-nums sm:text-3xl">
            {formatRupiah(due.amount)}
          </p>
        </section>
      )}

      <section className="mt-8 grid grid-cols-1 items-start gap-8 sm:grid-cols-2 print:grid-cols-2 print:break-inside-avoid">
        {/* Tujuan transfer */}
        {showBank && (
          <div>
            <SectionTitle>Pembayaran ke</SectionTitle>
            <ul className="divide-y divide-neutral-200">
              {bankAccounts.map((account) => (
                <li key={account.id} className="break-words py-2 first:pt-0">
                  <p className="font-medium">
                    {account.bank_name} {account.account_number}
                  </p>
                  <p className="text-neutral-500">
                    a.n. {account.account_name}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rincian: total, yang sudah dibayar, sisa. Tetap di kolom kanan
            walau rekening tidak ditampilkan */}
        <div className="space-y-5 sm:col-start-2 print:col-start-2">
          {summaryRows.length > 0 && (
            <div>
              <SectionTitle>Rincian tagihan</SectionTitle>
              <PaperSummaryTable rows={summaryRows} />
            </div>
          )}

          {/* Uang yang sudah masuk: judul sendiri, cap "Sudah dibayar", dan
              tanda minus, supaya tidak terbaca sebagai tagihan */}
          {receivedRows.length > 0 && (
            <div className="print:break-inside-avoid">
              <SectionTitle>Sudah dibayar</SectionTitle>
              <ul className="divide-y divide-neutral-200">
                {receivedRows.map((row, i) => (
                  <li
                    key={row.key ?? i}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-medium">{row.title}</p>
                      <p className="text-xs text-neutral-500">
                        Dibayar pada {row.date}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded border border-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        Sudah dibayar
                      </span>
                      <span className="font-medium tabular-nums text-emerald-700">
                        − {rowMoney(row)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <footer className="mt-10 border-t border-neutral-200 pt-4 text-center text-xs text-neutral-400">
        Terima kasih.
      </footer>
    </article>
  );
}
