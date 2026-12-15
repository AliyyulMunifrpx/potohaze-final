"use client";

// Taruh sebagai components/public/booking-form/booking-request-form.jsx
//
// SATU komponen untuk semua tampilan form booking publik: validasi, Turnstile, kolom jebakan anti-spam,
// kirim ke API, pesan error, dan layar sukses sudah beres di sini. Kamu cukup mengatur tampilannya.
//
//   <BookingRequestForm slug="studio-hann" packages={packages} />
//
// Props:
//   slug              slug form (dari compro: booking_form.slug; standalone: dari URL)
//   packages          paket publik [{ id, name, price, tag, items }] (dari compro atau GET form publik)
//   selectedPackageId pilih paket dari luar (mis. tombol "Pilih paket"); opsional
//   selectSignal      angka yang dinaikkan tiap pemilihan dari luar, supaya memilih paket yang sama lagi tetap berlaku
//   onSuccess         dipanggil setelah terkirim; opsional
//   title             judul di atas form (bawaan tidak ada)
//   submitLabel       teks tombol (bawaan "Kirim Permintaan")
//   successTitle / successMessage   teks layar sukses
//   labels            ganti teks label/placeholder: { name: "Nama lengkap", ... } (kunci = nama field)
//   classNames        ganti kelas per bagian (lihat SLOTS di bawah)
//   unstyled          true = tanpa warna/border bawaan, hanya tata letak. Cocok untuk template compro
//                     yang mau didesain penuh lewat classNames.
//   sourceOptions     daftar pilihan "tahu dari mana" (bawaan: Instagram, TikTok, Teman / keluarga, Google, Lainnya,
//                     Lupa / tidak ingat). "Lainnya" membuka isian bebas.
//   siteKey           override site key Turnstile (bawaan env NEXT_PUBLIC_TURNSTILE_SITE_KEY)
//
// Tanpa <form>, dan tombol kirim bukan submit: menekan Enter tidak mengirim apa pun.

import { twMerge } from "tailwind-merge";
import TurnstileWidget from "./turnstile-widget.jsx";
import { useBookingRequest } from "./use-booking-request.js";
import { formatRupiah } from "../../../lib/format.js";

// Slot kelas. LAYOUT selalu dipakai; SKIN (warna, border) dibuang kalau `unstyled`.
const LAYOUT = {
  root: "relative flex w-full flex-col gap-4",
  title: "text-xl font-semibold",
  grid: "grid gap-4 md:grid-cols-2",
  field: "flex flex-col gap-1",
  label: "",
  input: "w-full outline-none",
  select: "w-full outline-none",
  textarea: "w-full outline-none",
  error: "text-sm",
  hint: "text-sm",
  packageCard: "flex flex-col gap-1 p-3 text-sm",
  alert: "p-3",
  button:
    "inline-flex w-fit items-center justify-center px-5 py-3 disabled:cursor-not-allowed disabled:opacity-50",
  success: "flex flex-col items-start gap-3 p-6",
  captcha: "min-h-[65px]",
};
const SKIN = {
  root: "text-secondary",
  label: "text-secondary",
  input:
    "rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary focus:border-secondary disabled:opacity-50",
  select:
    "rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary focus:border-secondary disabled:opacity-50",
  textarea:
    "min-h-24 rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary focus:border-secondary disabled:opacity-50",
  error: "text-destructive",
  hint: "text-secondary/60",
  packageCard: "rounded-xl bg-secondary/5 text-secondary",
  alert: "rounded-xl bg-destructive/10 text-destructive",
  button: "rounded-full bg-accent text-primary",
  success: "rounded-2xl bg-secondary/5 text-secondary",
};

export const DEFAULT_LABELS = {
  name: "Nama",
  whatsapp: "Nomor WhatsApp",
  instagram: "Instagram (opsional)",
  package_id: "Paket",
  session_type: "Jenis sesi",
  number_of_people: "Jumlah orang",
  university_or_agency: "Kampus / instansi",
  start_at: "Mulai",
  end_at: "Selesai (opsional)",
  location: "Lokasi",
  client_source: "Tahu dari mana?",
  client_source_other: "Tulis tahu dari mana",
  note: "Catatan (opsional)",
  placeholder_package: "Pilih paket",
  placeholder_name: "Nama lengkap",
  placeholder_whatsapp: "0812 3456 7890",
  placeholder_instagram: "@username",
  placeholder_session_type: "Wisuda, prewedding, ...",
  placeholder_university_or_agency:
    "Nama kampus atau instansi (isi - kalau tidak ada)",
  placeholder_location: "Tempat sesi foto",
  placeholder_client_source: "Pilih salah satu",
  placeholder_client_source_other: "Misalnya Pinterest, brosur, dll.",
  placeholder_note: "Permintaan khusus, referensi, dll.",
};

export default function BookingRequestForm({
  slug,
  packages = [],
  selectedPackageId,
  selectSignal,
  onSuccess,
  title,
  submitLabel = "Kirim Permintaan",
  successTitle = "Permintaan terkirim",
  successMessage = "Terima kasih! Studio akan menghubungi kamu lewat WhatsApp setelah memeriksa permintaanmu.",
  labels,
  classNames,
  unstyled = false,
  siteKey,
  sourceOptions,
  className,
}) {
  const f = useBookingRequest({
    slug,
    packages,
    selectedPackageId,
    selectSignal,
    siteKey,
    onSuccess,
    sourceOptions,
  });
  const L = { ...DEFAULT_LABELS, ...labels };
  const cx = (slot, extra) =>
    twMerge(
      LAYOUT[slot],
      !unstyled && SKIN[slot],
      slot === "root" && className,
      classNames?.[slot],
      extra,
    );

  // Fungsi biasa, BUKAN komponen: komponen yang didefinisikan di dalam render akan di-mount ulang
  // setiap ketikan dan membuat kolom kehilangan fokus.
  const wrap = (name, children, hint) => (
    <div key={name} className={cx("field")}>
      <label htmlFor={`booking-request-${name}`} className={cx("label")}>
        {L[name]}
      </label>
      {children}
      {hint && !f.errors[name] && <p className={cx("hint")}>{hint}</p>}
      {f.errors[name] && (
        <p role="alert" className={cx("error")}>
          {f.errors[name]}
        </p>
      )}
    </div>
  );

  const text = (name, extra = {}) => (
    <input
      {...f.field(name)}
      type="text"
      placeholder={L[`placeholder_${name}`]}
      disabled={f.isSubmitting}
      className={cx("input")}
      {...extra}
    />
  );

  if (f.isSuccess) {
    return (
      <div className={cx("root")}>
        <div role="status" className={cx("success")}>
          <p className={cx("title")}>{successTitle}</p>
          <p>{successMessage}</p>
          <button type="button" className={cx("button")} onClick={f.reset}>
            Kirim permintaan lain
          </button>
        </div>
      </div>
    );
  }

  if (f.isClosed) {
    return (
      <div className={cx("root")}>
        <div role="alert" className={cx("alert")}>
          {f.formError}
        </div>
      </div>
    );
  }

  return (
    <div className={cx("root")}>
      {title && <h3 className={cx("title")}>{title}</h3>}

      <div className={cx("grid")}>
        {wrap("name", text("name", { maxLength: 100, autoComplete: "name" }))}
        {wrap(
          "whatsapp",
          text("whatsapp", { type: "tel", inputMode: "tel", maxLength: 20 }),
        )}
      </div>

      {wrap("instagram", text("instagram", { autoCapitalize: "none" }))}

      {wrap(
        "package_id",
        <select
          {...f.field("package_id")}
          disabled={f.isSubmitting}
          className={cx("select")}
        >
          <option value="">{L.placeholder_package}</option>
          {f.packageOptions.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label} - {formatRupiah(p.price)}
            </option>
          ))}
        </select>,
      )}

      {f.selectedPackage && f.selectedPackage.items.length > 0 && (
        <div className={cx("packageCard")}>
          <p className="font-medium">
            {f.selectedPackage.label} - {formatRupiah(f.selectedPackage.price)}
          </p>
          <ul className="list-disc pl-5">
            {f.selectedPackage.items.map((item, i) => (
              <li key={i}>
                {item.name}
                {item.note ? ` (${item.note})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={cx("grid")}>
        {wrap("session_type", text("session_type", { maxLength: 100 }))}
        {wrap(
          "number_of_people",
          <input
            {...f.field("number_of_people")}
            type="number"
            inputMode="numeric"
            min={1}
            disabled={f.isSubmitting}
            className={cx("input")}
          />,
        )}
      </div>

      {wrap(
        "university_or_agency",
        text("university_or_agency", { maxLength: 150 }),
      )}

      <div className={cx("grid")}>
        {wrap(
          "start_at",
          <input
            {...f.field("start_at")}
            type="datetime-local"
            disabled={f.isSubmitting}
            className={cx("input")}
          />,
          "Jam mengikuti zona waktu perangkatmu.",
        )}
        {wrap(
          "end_at",
          <input
            {...f.field("end_at")}
            type="datetime-local"
            disabled={f.isSubmitting}
            className={cx("input")}
          />,
        )}
      </div>

      {wrap("location", text("location", { maxLength: 255 }))}

      {wrap(
        "client_source",
        <select
          {...f.field("client_source")}
          disabled={f.isSubmitting}
          className={cx("select")}
        >
          <option value="">{L.placeholder_client_source}</option>
          {f.sourceOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>,
      )}
      {f.showSourceOther &&
        wrap(
          "client_source_other",
          text("client_source_other", { maxLength: 100 }),
        )}

      {wrap(
        "note",
        <textarea
          {...f.field("note")}
          placeholder={L.placeholder_note}
          maxLength={2000}
          disabled={f.isSubmitting}
          className={cx("textarea")}
        />,
      )}

      {/* kolom jebakan: tersembunyi, harus kosong */}
      <input {...f.honeypot} />

      <TurnstileWidget {...f.captcha} className={cx("captcha")} />

      {f.formError && (
        <div role="alert" className={cx("alert")}>
          {f.formError}
        </div>
      )}

      <button
        type="button"
        disabled={f.isSubmitting}
        onClick={f.submit}
        className={cx("button")}
      >
        {f.isSubmitting ? "Mengirim..." : submitLabel}
      </button>
    </div>
  );
}
