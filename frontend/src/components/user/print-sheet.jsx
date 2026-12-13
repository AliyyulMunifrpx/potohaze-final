import { formatRupiah } from "../../lib/format.js";

// Warna utama kertas. Eksplisit (bukan token tema) karena dicetak di kertas
// putih. Ganti di sini kalau mau warna lain.
export const PRINT_ACCENT = "#ff8a00";

const bg = { backgroundColor: PRINT_ACCENT };

function TotalRow({ label, value, tone, strong }) {
  return (
    <div
      className={`flex items-center justify-between gap-6 py-1.5 text-[11px] ${
        strong ? "border-t border-neutral-300 pt-2.5 font-bold" : ""
      }`}
    >
      <span className={strong ? "text-neutral-800" : "text-neutral-500"}>
        {label}
      </span>
      <span
        className={`font-medium tabular-nums ${
          tone === "paid" ? "text-emerald-700" : "text-neutral-800"
        } ${strong ? "text-[13px] font-bold" : ""}`}
      >
        {tone === "paid" ? "− " : ""}
        {value}
      </span>
    </div>
  );
}

/*
  Lembar A4 untuk invoice dan kuitansi. Tidak ditampilkan di layar: dirender
  di luar layar lalu dicetak lewat printElement(..., { sheet: true }).

  business   : { name, logo_url, whatsapp, instagram, address }
  client     : { name, university_or_agency, whatsapp }
  items      : [{ name, price, note }]
  infoRows   : [[label, nilai]]  kotak kiri bawah
  totals     : [{ label, value, tone?: "paid", strong?: true }]
  highlight  : { label, value }  pil berwarna di bawah totals
*/
export default function PrintSheet({
  sheetRef,
  kind,
  number,
  issuedText,
  partyLabel,
  business,
  client,
  subtitle,
  items = [],
  infoTitle,
  infoRows = [],
  totals = [],
  highlight,
  footer,
}) {
  const contacts = [
    business?.whatsapp && `WhatsApp ${business.whatsapp}`,
    business?.instagram && `Instagram ${business.instagram}`,
    business?.address,
  ].filter(Boolean);

  return (
    <div
      ref={sheetRef}
      className="relative flex min-h-[296mm] w-[210mm] flex-col bg-white text-neutral-800"
    >
      {/* Pita atas */}
      <div
        className="rounded-br-[56px] px-12 pb-24 pt-10 text-white"
        style={bg}
      >
        <div className="flex items-start justify-between gap-8">
          <div className="flex items-center gap-3">
            {business?.logo_url && (
              <img
                src={business.logo_url}
                alt=""
                className="h-12 w-12 rounded-full bg-white object-contain"
              />
            )}
            <p className="text-2xl font-bold tracking-tight">
              {business?.name}
            </p>
          </div>

          {contacts.length > 0 && (
            <div className="text-right text-[11px] leading-relaxed">
              <p className="text-xs font-bold uppercase tracking-widest">
                Kontak
              </p>
              {contacts.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>

        <div className="mt-10 flex items-end justify-between gap-8">
          <div className="min-w-0">
            <p className="text-[11px] opacity-80">{partyLabel}</p>
            <p className="text-lg font-semibold">{client?.name}</p>
            {client?.university_or_agency && (
              <p className="text-[11px] opacity-90">
                {client.university_or_agency}
              </p>
            )}
            {client?.whatsapp && (
              <p className="text-[11px] opacity-90">{client.whatsapp}</p>
            )}
            {subtitle && (
              <p className="mt-2 text-[11px] opacity-90">{subtitle}</p>
            )}
          </div>

          <div className="shrink-0 text-right">
            <p className="text-3xl font-extrabold uppercase tracking-wider">
              {kind}
            </p>
            <p className="text-[11px] opacity-90">No. {number}</p>
            {issuedText && (
              <p className="text-[11px] opacity-90">{issuedText}</p>
            )}
          </div>
        </div>
      </div>

      {/* Tabel item, menumpuk di atas pita */}
      <div className="-mt-14 px-10">
        <div className="rounded-2xl bg-neutral-100 px-6 py-4 shadow-sm">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="uppercase tracking-wide text-neutral-600">
                <th className="w-10 text-left font-bold">No</th>
                <th className="text-left font-bold">Deskripsi</th>
                <th className="w-40 text-right font-bold">Harga</th>
              </tr>
            </thead>
          </table>
        </div>

        <table className="mt-1 w-full text-[11px]">
          <tbody>
            {items.map((item, i) => (
              <tr key={item.id ?? i} className="border-b border-neutral-200">
                <td className="w-10 px-6 py-3 align-top text-neutral-500">
                  {i + 1}
                </td>
                <td className="py-3 align-top">
                  <p className="font-medium">{item.name}</p>
                  {item.note && <p className="text-neutral-500">{item.note}</p>}
                </td>
                <td className="w-40 px-6 py-3 text-right align-top tabular-nums">
                  {formatRupiah(item.price ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Info dan totals */}
      <div className="mt-8 grid grid-cols-2 items-start gap-8 px-10">
        <div className="rounded-2xl border border-neutral-300 p-5 text-[11px]">
          <p className="font-bold uppercase tracking-wide text-neutral-700">
            {infoTitle}
          </p>
          <dl className="mt-3 space-y-1.5">
            {infoRows.map(([label, value]) => (
              <div key={label} className="flex gap-2">
                <dt className="w-24 shrink-0 text-neutral-500">{label}</dt>
                <dd className="min-w-0 break-words">: {value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          {totals.map((row, i) => (
            <TotalRow key={`${row.label}-${i}`} {...row} />
          ))}

          {highlight && (
            <div
              className="mt-3 flex items-center justify-between gap-4 rounded-xl px-4 py-3 text-white"
              style={bg}
            >
              <span className="text-xs font-bold">{highlight.label}</span>
              <span className="text-sm font-bold tabular-nums">
                {highlight.value}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-auto px-10 pb-8 pt-10">
        <div
          className="rounded-full px-6 py-2.5 text-center text-[11px] text-white"
          style={bg}
        >
          {footer}
        </div>
      </div>
    </div>
  );
}
