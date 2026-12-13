import Link from "next/link";
import { formatRupiah } from "../lib/format.js";
import {
  businessLines,
  clientLines,
  bookingLines,
  ITEM_KIND_LABELS,
} from "../lib/paper-utils.js";

/*
  Blok bersama dokumen cetak (kuitansi pembayaran dan invoice booking).
  Warnanya SENGAJA eksplisit (neutral-*), bukan token tema: dicetak di kertas
  putih, jadi harus tetap terbaca walau aplikasi sedang mode gelap.
*/

const ROW_TONE = {
  normal: "text-neutral-700",
  highlight: "bg-neutral-50 font-semibold text-neutral-900",
  total: "bg-neutral-100 font-semibold text-neutral-900",
  muted: "text-xs text-neutral-500",
};

export function SectionTitle({ children }) {
  return (
    <h2 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
      <span aria-hidden className="h-3 w-1 rounded-full bg-accent" />
      {children}
    </h2>
  );
}

// Kepala: bisnis di kiri; judul, nomor, tanggal, dan children (cap status) di kanan
export function PaperHeader({ business, title, number, dateText, children }) {
  const contact = businessLines(business);

  return (
    <header className="flex flex-wrap items-start justify-between gap-6 border-b border-dashed border-neutral-300 pb-6">
      <div className="flex min-w-0 items-start gap-4">
        {business.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element -- URL dari storage eksternal
          <img
            src={business.logo_url}
            alt=""
            className="size-16 shrink-0 rounded-lg object-contain"
          />
        )}

        <div className="min-w-0">
          {business.name && (
            <p className="text-xl font-bold tracking-tight">{business.name}</p>
          )}

          {contact.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 text-xs text-neutral-600">
              {contact.map((line) => (
                <li
                  key={line.label}
                  className="whitespace-pre-line break-words"
                >
                  <span className="text-neutral-400">{line.label}: </span>
                  {line.value}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="ml-auto flex flex-col items-end gap-1 text-right">
        <h1 className="text-2xl font-black uppercase tracking-[0.18em] text-accent">
          {title}
        </h1>
        <p className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs font-medium text-neutral-800">
          {number}
        </p>
        <p className="text-xs text-neutral-500">{dateText}</p>
        {children}
      </div>
    </header>
  );
}

// Klien (kiri) dan detail sesi (kanan)
export function PaperParties({ partyTitle, client, booking, timezone }) {
  const clientInfo = clientLines(client);
  const sessionInfo = bookingLines(booking, timezone);

  return (
    <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2">
      <div>
        <SectionTitle>{partyTitle}</SectionTitle>
        <p className="text-base font-semibold">{client.name}</p>

        {clientInfo.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-neutral-600">
            {clientInfo.map((line) => (
              <li key={line.label} className="whitespace-pre-line break-words">
                {line.value}
              </li>
            ))}
          </ul>
        )}
      </div>

      {sessionInfo.length > 0 && (
        <div className="rounded-lg bg-neutral-50 p-4 ring-1 ring-neutral-200">
          <SectionTitle>Detail sesi</SectionTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {sessionInfo.map((line) => (
              <div key={line.label} className="contents">
                <dt className="text-neutral-500">{line.label}</dt>
                <dd className="break-words font-medium text-neutral-800">
                  {line.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}

// Paket lalu biaya tambahan, dengan total tagihan
export function PaperItems({ items, totalPrice }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-neutral-300 text-left text-[11px] uppercase tracking-[0.14em] text-neutral-500">
          <th scope="col" className="py-2 font-semibold">
            Deskripsi
          </th>
          <th scope="col" className="py-2 text-right font-semibold">
            Harga
          </th>
        </tr>
      </thead>

      <tbody>
        {items.map((item, index) => (
          <tr
            key={index}
            className="border-b border-dotted border-neutral-300 align-top"
          >
            <td className="py-2.5 pr-4">
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-neutral-500">
                {ITEM_KIND_LABELS[item.kind] ?? item.kind}
                {item.note ? ` - ${item.note}` : ""}
              </p>
            </td>
            <td className="py-2.5 text-right tabular-nums">
              {formatRupiah(item.price)}
            </td>
          </tr>
        ))}
      </tbody>

      <tfoot>
        <tr className="bg-neutral-900 text-white">
          <td className="rounded-l-md px-3 py-3 text-xs font-semibold uppercase tracking-[0.14em]">
            Total tagihan
          </td>
          <td className="rounded-r-md px-3 py-3 text-right text-base font-bold tabular-nums">
            {formatRupiah(totalPrice)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

/*
  Tabel ringkasan pembayaran. rows: [{ key, label, value, tone, href?, onClick? }].
  Baris yang punya href (tautan) atau onClick (mis. membuka modal kuitansi)
  mendapat tombol "Kuitansi" (hanya di layar, tidak tercetak).
*/
export function PaperSummaryTable({ rows }) {
  const hasActions = rows.some((row) => row.href || row.onClick);

  return (
    <div className="overflow-hidden rounded-lg ring-1 ring-neutral-200">
      <table className="w-full border-collapse">
        <tbody className="divide-y divide-neutral-100">
          {rows.map((row) => (
            <tr key={row.key} className={ROW_TONE[row.tone] ?? ROW_TONE.normal}>
              <td className="px-3 py-2">{row.label}</td>
              <td className="px-3 py-2 text-right tabular-nums">{row.value}</td>

              {hasActions && (
                <td className="px-3 py-2 text-right print:hidden">
                  {row.onClick ? (
                    <button
                      type="button"
                      onClick={row.onClick}
                      className="cursor-pointer text-xs font-medium text-accent hover:underline"
                    >
                      Kuitansi
                    </button>
                  ) : row.href ? (
                    <Link
                      href={row.href}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Kuitansi
                    </Link>
                  ) : null}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
