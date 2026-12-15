import { formatDateTime, zoneLabel } from "../../lib/format.js";
import {
  PaperHeader,
  PaperParties,
  PaperItems,
  PaperSummaryTable,
  SectionTitle,
} from "../paper-sections.jsx";
import {
  receiptTitle,
  paymentSummaryRows,
} from "../../features/user/receipt/utils.js";

// receipt = respons GET /bookings/:id/payments/:paymentId/invoice
export default function ReceiptDocument({ receipt }) {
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

  return (
    <article
      aria-label={`${receiptTitle(meta.type)} ${meta.number}`}
      className="paper-sheet mx-auto w-full max-w-[820px] bg-white p-6 text-sm text-neutral-900 shadow-sm sm:p-10 print:p-0 print:shadow-none"
    >
      <PaperHeader
        business={business}
        title={receiptTitle(meta.type)}
        number={meta.number}
        dateText={`${formatDateTime(meta.issued_at, timezone)} ${zoneLabel(timezone)}`}
      >
        {/* Pembayaran bertipe DP yang kebetulan melunasi tetap kuitansi DP, tapi ditandai lunas */}
        {summary.is_paid_off && (
          <p className="mt-2 inline-block rounded border-2 border-emerald-600 px-3 py-0.5 text-sm font-bold uppercase tracking-widest text-emerald-700">
            Lunas
          </p>
        )}
      </PaperHeader>

      <PaperParties
        partyTitle="Diterima dari"
        client={client}
        booking={booking}
        timezone={timezone}
      />

      <PaperItems items={items} totalPrice={summary.total_price} />

      <section className="mt-8 flex flex-col items-end">
        <div className="w-full max-w-sm">
          <SectionTitle>Pembayaran</SectionTitle>
          <PaperSummaryTable rows={paymentSummaryRows(receipt)} />

          {payment.note && (
            <p className="mt-2 px-2 text-xs text-neutral-500">
              Catatan: {payment.note}
            </p>
          )}
        </div>
      </section>

      <footer className="mt-10 border-t border-neutral-200 pt-4 text-center text-xs text-neutral-400">
        Terima kasih.
      </footer>
    </article>
  );
}
