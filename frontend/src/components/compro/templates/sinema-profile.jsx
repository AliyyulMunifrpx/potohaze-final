// Taruh di components/compro/templates/sinema-profile.jsx
// Template PRO dengan key "sinema". Komponen server biasa (tanpa hook dan tanpa JS tambahan):
// lightbox pakai atribut popover, animasi scroll pakai CSS (browser yang belum mendukung tampil diam).
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FIELD =
  "rounded-lg border border-[var(--line)] bg-transparent px-3 py-2 text-[var(--fg)] focus:border-[var(--accent-sn)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title: "text-3xl tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-2xl border border-[var(--line)] bg-[var(--card)] p-7 gap-3",
  packageItemActive: "border-[var(--accent-sn)] ring-1 ring-[var(--accent-sn)]",
  packageTag:
    "rounded-full border border-[var(--accent-sn)] text-[var(--accent-sn)] uppercase tracking-widest",
  packageName: "text-2xl font-normal",
  packagePrice: "text-3xl font-normal text-[var(--accent-sn)]",
  packageItems: "list-disc pl-5 text-sm text-[var(--muted)]",
  selectButton:
    "w-full cursor-pointer rounded-full border border-[var(--line)] py-3 transition-colors hover:border-[var(--accent-sn)] hover:text-[var(--accent-sn)]",
  label: "text-sm text-[var(--muted)]",
  input: FIELD,
  select: `${FIELD} bg-[var(--bg)]`,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--muted)]",
  packageCard: "rounded-xl bg-[var(--card)] text-[var(--muted)]",
  alert: "rounded-xl bg-red-500/10 text-red-500",
  button:
    "cursor-pointer rounded-full bg-[var(--primary)] px-8 text-[var(--on-primary)]",
  success:
    "rounded-2xl border border-[var(--line)] bg-[var(--card)] text-[var(--fg)]",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#c8a165";

const TONES = {
  dark: { "--bg": "#0c0b0a", "--fg": "#f4f1ea", colorScheme: "dark" },
  light: { "--bg": "#faf8f4", "--fg": "#171512", colorScheme: "light" },
};

// animasi mengikuti scroll, murni CSS
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .sn-muncul { animation: sn-muncul linear both; animation-timeline: view(); animation-range: entry 0% entry 40%; }
    .sn-sampul { animation: sn-sampul linear both; animation-timeline: scroll(); animation-range: 0 100vh; }
  }
}
@keyframes sn-muncul { from { opacity: 0; transform: translateY(32px); } }
@keyframes sn-sampul { to { transform: scale(1.12); } }
`;

const text = (v) => (typeof v === "string" ? v.trim() : "");
const list = (v) => (Array.isArray(v) ? v : []);

// "+62 812-3456-7890" / "0812 3456 7890" -> "628123456789" untuk wa.me
function whatsappDigits(phone) {
  const digits = text(phone).replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

// cuma izinkan link http/https, biar isian aneh (mis. "javascript:") tidak jadi link
const safeUrl = (v) => (/^https?:\/\//i.test(text(v)) ? text(v) : "");

// warna teks di atas warna utama: hitam kalau warnanya terang, putih kalau gelap
function onColor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
}

// kalau warna pilihan user terlalu gelap/terang untuk latarnya, digeser supaya tetap terbaca
function readableAccent(hex, tone) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (r * 299 + g * 587 + b * 114) / 1000;
  if (tone === "dark" && light < 110)
    return `color-mix(in srgb, ${hex} 45%, white)`;
  if (tone === "light" && light > 150)
    return `color-mix(in srgb, ${hex} 55%, black)`;
  return hex;
}

function Heading({ kecil, children }) {
  return (
    <div className="sn-muncul mb-12 flex flex-col gap-3">
      <p className="text-xs uppercase tracking-[0.3em] text-[var(--accent-sn)]">
        {kecil}
      </p>
      <h2 className="max-w-2xl text-4xl leading-tight tracking-tight md:text-6xl">
        {children}
      </h2>
    </div>
  );
}

const WRAP = "mx-auto w-full max-w-6xl px-6 py-20 md:py-32";

export default function SinemaProfile({
  content,
  assets = {},
  publicPackages = [],
  bookingForm = null,
}) {
  const theme = content?.theme ?? {};
  const s = content?.sections ?? {};
  const hero = s.hero ?? {};
  const about = s.about ?? {};
  const contact = s.contact ?? {};

  const color = /^#[0-9a-fA-F]{6}$/.test(theme.primary_color ?? "")
    ? theme.primary_color
    : DEFAULT_COLOR;
  const tone = theme.tone === "light" ? "light" : "dark";
  const logo = theme.logo ? assets[theme.logo] : null;
  const cover = hero.cover ? assets[hero.cover] : null;
  const photo = about.photo ? assets[about.photo] : null;

  const title = text(hero.title);
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const testimonials = list(s.testimonials?.items).filter((i) =>
    text(i?.quote),
  );
  const faq = list(s.faq?.items).filter(
    (i) => text(i?.question) && text(i?.answer),
  );
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const hasContact = Boolean(wa || email || instagram || address);

  const nav = [
    gallery.length > 0 && ["#karya", "Karya"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  const button =
    "rounded-full px-7 py-3 text-sm tracking-wide transition-opacity hover:opacity-85";

  return (
    <main
      className="min-h-screen bg-[var(--bg)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--primary": color,
        "--on-primary": onColor(color),
        "--accent-sn": readableAccent(color, tone),
        "--muted": "color-mix(in srgb, var(--fg) 65%, transparent)",
        "--line": "color-mix(in srgb, var(--fg) 16%, transparent)",
        "--card": "color-mix(in srgb, var(--fg) 4%, transparent)",
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.serif,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* HERO selayar penuh */}
      <header className="relative isolate flex min-h-[100svh] flex-col overflow-clip text-white">
        <div className="sn-sampul absolute inset-0 -z-20 bg-neutral-900">
          <EImage
            path="hero.cover"
            value={hero.cover}
            assets={assets}
            alt={title}
            label="Foto sampul"
            className="h-full w-full object-cover"
            wrapperClassName="h-full w-full"
            emptyClassName="h-full w-full"
          />
        </div>
        {/* gelapkan atas dan bawah biar tulisan terbaca di foto apa pun */}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/10 to-black/85" />

        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <div className="flex items-center gap-3">
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo"
              className="h-10 w-auto object-contain"
              emptyClassName="h-10 w-24"
            />
            {!logo && <p className="text-lg tracking-wide">{title}</p>}
          </div>
          <nav className="flex gap-6 text-xs uppercase tracking-[0.25em]">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="hover:opacity-70">
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-6xl flex-col items-start gap-6 px-6 pb-16 md:pb-24">
          <EText
            as="h1"
            path="hero.title"
            value={hero.title}
            label="Judul"
            placeholder="Nama studio atau judul"
            className="max-w-4xl text-5xl leading-[1.02] tracking-tight break-words md:text-8xl"
          />
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Kalimat singkat tentang studiomu"
            className="max-w-xl whitespace-pre-line text-base text-white/80 md:text-lg"
          />
          <div className="flex flex-wrap gap-3">
            {bookingForm && (
              <a
                href="#paket"
                className={`${button} bg-[var(--primary)] text-[var(--on-primary)]`}
              >
                Booking sekarang
              </a>
            )}
            {gallery.length > 0 && (
              <a href="#karya" className={`${button} border border-white/50`}>
                Lihat karya
              </a>
            )}
          </div>
        </div>
      </header>

      {/* TENTANG */}
      <ESection show={Boolean(text(about.body) || photo)}>
        <section
          className={`${WRAP} grid grid-cols-1 items-center gap-12 ${photo ? "md:grid-cols-[2fr_3fr]" : ""}`}
        >
          <EImage
            path="about.photo"
            value={about.photo}
            assets={assets}
            alt="Foto tentang kami"
            label="Foto kamu / tim"
            className="sn-muncul aspect-[3/4] w-full rounded-t-full object-cover"
            emptyClassName="aspect-[3/4]"
          />
          <div className="sn-muncul flex flex-col gap-6">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--accent-sn)]">
              Tentang kami
            </p>
            <EText
              as="p"
              path="about.body"
              value={about.body}
              label="Tentang kami"
              placeholder="Ceritakan tentang studiomu"
              className="whitespace-pre-line text-2xl leading-relaxed md:text-3xl"
            />
          </div>
        </section>
      </ESection>

      {/* KARYA: rasio foto asli dipertahankan, klik untuk memperbesar */}
      <ESection show={gallery.length > 0}>
        <section id="karya" className={WRAP}>
          <Heading kecil="Karya">Momen yang kami abadikan</Heading>
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri."
          >
            <ul className="columns-2 gap-3 md:columns-3 md:gap-5">
              {gallery.map((item, i) => {
                const id = `sn-foto-${i}`;
                const caption = text(item.caption);
                return (
                  <li
                    key={`${item.image}-${i}`}
                    className="sn-muncul mb-3 break-inside-avoid md:mb-5"
                  >
                    <button
                      type="button"
                      popoverTarget={id}
                      aria-label={`Perbesar foto ${caption || i + 1}`}
                      className="group block w-full cursor-zoom-in overflow-hidden rounded-lg"
                    >
                      <img
                        src={assets[item.image]}
                        alt={caption}
                        loading="lazy"
                        className="w-full transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </button>
                    {caption && (
                      <p className="pt-2 text-sm text-[var(--muted)]">
                        {caption}
                      </p>
                    )}
                    <div
                      id={id}
                      popover="auto"
                      className="m-auto bg-transparent backdrop:bg-black/90"
                    >
                      <button
                        type="button"
                        popoverTarget={id}
                        popoverTargetAction="hide"
                        aria-label="Tutup"
                        className="block cursor-zoom-out"
                      >
                        <img
                          src={assets[item.image]}
                          alt={caption}
                          loading="lazy"
                          className="max-h-[90vh] max-w-[92vw] object-contain"
                        />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </EBlock>
        </section>
      </ESection>

      {/* TESTIMONI */}
      <ESection show={testimonials.length > 0}>
        <section className="border-y border-[var(--line)] bg-[var(--card)]">
          <div className={WRAP}>
            <Heading kecil="Testimoni">Kata mereka</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="grid gap-10 md:grid-cols-3">
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className="sn-muncul border-t border-[var(--accent-sn)] pt-6"
                  >
                    <figure className="flex flex-col gap-4">
                      <blockquote className="whitespace-pre-line text-xl leading-relaxed">
                        “{text(item.quote)}”
                      </blockquote>
                      <figcaption className="text-sm text-[var(--muted)]">
                        {text(item.name)}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form, bukan diisi di sini */}
      <ESection show={hasBooking}>
        <section id="paket" className={WRAP}>
          <Heading kecil={bookingForm ? "Paket & booking" : "Paket"}>
            Pilih yang pas buat momenmu
          </Heading>
          <ELocked label="Paket diatur di halaman Paket, form booking di Pengaturan Form (Permintaan Booking).">
            {hasBooking ? (
              <BookingSection
                slug={bookingForm?.slug}
                packages={publicPackages}
                packagesTitle="Pilih paket"
                formTitle="Kirim permintaan booking"
                unstyled
                classNames={BOOKING_CLASSES}
              />
            ) : (
              <p className="text-[var(--muted)]">Belum ada paket publik.</p>
            )}
          </ELocked>
        </section>
      </ESection>

      {/* TANYA JAWAB */}
      <ESection show={faq.length > 0}>
        <section
          className={`${WRAP} grid grid-cols-1 gap-x-12 md:grid-cols-[2fr_3fr]`}
        >
          <Heading kecil="Tanya jawab">Sebelum booking</Heading>
          <EBlock
            path="faq.items"
            label="Tanya jawab"
            empty={faq.length === 0}
            emptyText="Belum ada pertanyaan. Klik untuk menambah."
          >
            <div className="border-t border-[var(--line)]">
              {faq.map((item, i) => (
                <details
                  key={i}
                  name="sn-faq"
                  className="group border-b border-[var(--line)]"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg [&::-webkit-details-marker]:hidden">
                    {text(item.question)}
                    <span
                      aria-hidden="true"
                      className="text-2xl text-[var(--accent-sn)] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="whitespace-pre-line pb-6 text-[var(--muted)]">
                    {text(item.answer)}
                  </p>
                </details>
              ))}
            </div>
          </EBlock>
        </section>
      </ESection>

      {/* KONTAK */}
      <ESection show={hasContact}>
        <section id="kontak" className="border-t border-[var(--line)]">
          <div
            className={`${WRAP} flex flex-col items-center gap-10 text-center`}
          >
            <h2 className="sn-muncul max-w-3xl text-5xl leading-tight tracking-tight md:text-7xl">
              Ceritakan momenmu ke kami.
            </h2>
            <EBlock
              path="contact"
              label="Kontak"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi."
            >
              <div className="flex flex-col items-center gap-8">
                <div className="flex flex-wrap justify-center gap-3">
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${button} bg-[var(--primary)] text-[var(--on-primary)]`}
                    >
                      Chat WhatsApp
                    </a>
                  )}
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className={`${button} break-all border border-[var(--line)]`}
                    >
                      {email}
                    </a>
                  )}
                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${button} border border-[var(--line)]`}
                    >
                      Instagram
                    </a>
                  )}
                </div>
                {address && (
                  <p className="max-w-md whitespace-pre-line text-[var(--muted)]">
                    {address}
                  </p>
                )}
              </div>
            </EBlock>
          </div>
        </section>
      </ESection>

      <footer className="border-t border-[var(--line)] px-6 pb-24 pt-10 text-center text-sm text-[var(--muted)]">
        {title}
      </footer>

      {/* tombol WhatsApp melayang: sticky (bukan fixed) supaya tidak menutupi tampilan editor */}
      {wa && (
        <div className="sticky bottom-5 z-30 h-0">
          <a
            href={`https://wa.me/${wa}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-0 right-5 rounded-full bg-[var(--primary)] px-5 py-3 text-sm text-[var(--on-primary)] shadow-xl"
          >
            WhatsApp
          </a>
        </div>
      )}
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
SinemaProfile.inlineEditable = true;
