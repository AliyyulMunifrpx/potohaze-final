// Taruh di components/compro/templates/brutal-profile.jsx
// Template PRO dengan key "brutal". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Neo-brutalism: garis tebal, bayangan kotak tanpa blur, warna blok rata, huruf raksasa.
// Field kontennya sama persis dengan template "glass".
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FONT_STACK = {
  sans: "'Archivo', 'Space Grotesk', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#ffd23f";
const INK = "#111111";

// hitam atau putih, mana yang lebih terbaca di atas warna utama (kontras WCAG)
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

const TONES = {
  light: {
    "--base": "#f4f0e6",
    "--surface": "#ffffff",
    "--fg": INK,
    "--line": INK,
    "--muted": "#4a4a46",
    colorScheme: "light",
  },
  dark: {
    "--base": "#121212",
    "--surface": "#1e1e1e",
    "--fg": "#f4f0e6",
    "--line": "#f4f0e6",
    "--muted": "#bfbbb1",
    colorScheme: "dark",
  },
};

/* ---------- GAYA DASAR ---------- */

const BOX =
  "border-3 border-[var(--line)] bg-[var(--surface)] shadow-[6px_6px_0_var(--line)] md:shadow-[10px_10px_0_var(--line)]";
const CARD =
  "border-3 border-[var(--line)] bg-[var(--surface)] shadow-[6px_6px_0_var(--line)]";
const BRAND = "bg-[var(--brand)] text-[var(--on-brand)]";

// tombol "amblas" ke bayangannya saat ditekan
const PRESS =
  "border-3 border-[var(--line)] font-black uppercase tracking-wide shadow-[4px_4px_0_var(--line)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--line)] active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[var(--fg)]";
const BTN_BRAND = `${PRESS} ${BRAND}`;
const BTN_PLAIN = `${PRESS} bg-[var(--surface)] text-[var(--fg)]`;

const FIELD =
  "rounded-none border-3 border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-[var(--fg)] focus:shadow-[4px_4px_0_var(--brand)] focus:outline-none";

const BOOKING_CLASSES = {
  section: "gap-12",
  title: "text-2xl font-black uppercase tracking-tight",
  packagesTitle: "sr-only",
  packageItem: `${CARD} rounded-none p-6 gap-4`,
  packageItemActive: "outline-4 outline-offset-4 outline-[var(--brand)]",
  packageTag: `${BRAND} border-2 border-[var(--line)] px-3 py-1 text-xs font-black uppercase tracking-widest`,
  packageName: "text-xl font-black uppercase",
  packagePrice:
    "border-b-3 border-[var(--line)] pb-4 text-4xl font-black tracking-tighter",
  packageItems: "list-[square] pl-5 text-sm leading-7",
  selectButton: `${BTN_BRAND} w-full cursor-pointer py-3 text-sm`,
  label: "text-xs font-black uppercase tracking-widest",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "font-bold text-red-500",
  hint: "text-[var(--muted)]",
  packageCard: `${BRAND} rounded-none border-3 border-[var(--line)]`,
  alert: "rounded-none border-3 border-red-500 font-bold text-red-500",
  button: `${BTN_BRAND} cursor-pointer rounded-none px-8 py-3.5`,
  success: `${CARD} rounded-none text-[var(--fg)]`,
};

// teks berjalan, murni CSS; diam kalau pengunjung mematikan animasi
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .br-jalan { animation: br-jalan 24s linear infinite; }
}
@keyframes br-jalan { to { transform: translateX(-50%); } }
`;

/* ---------- ISIAN ---------- */

const text = (v) => (typeof v === "string" ? v.trim() : "");
const list = (v) => (Array.isArray(v) ? v : []);

// "+62 812-3456-7890" / "0812 3456 7890" -> "628123456789" untuk wa.me
function whatsappDigits(phone) {
  const digits = text(phone).replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

// cuma izinkan link http/https
const safeUrl = (v) => (/^https?:\/\//i.test(text(v)) ? text(v) : "");

// Peta: boleh tempel seluruh kode <iframe ...> atau link src-nya. Hanya embed Google Maps yang diterima.
function mapEmbedSrc(raw) {
  const value = text(raw);
  if (!value) return "";
  const src = /src\s*=\s*["']([^"']+)["']/i.exec(value)?.[1] ?? value;
  try {
    const u = new URL(src.replace(/&amp;/g, "&"));
    const ok =
      u.protocol === "https:" &&
      u.hostname === "www.google.com" &&
      u.pathname.startsWith("/maps/embed");
    return ok ? u.toString() : "";
  } catch {
    return "";
  }
}

const mapFromAddress = (address) =>
  address
    ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`
    : "";

function Panel({ id, kicker, title, children }) {
  return (
    <section id={id} className="scroll-mt-44 md:scroll-mt-28">
      <div className="mb-8 flex flex-col items-start gap-4">
        <p
          className={`${BRAND} -rotate-2 border-3 border-[var(--line)] px-3 py-1 text-xs font-black uppercase tracking-[0.2em]`}
        >
          {kicker}
        </p>
        {title && (
          <h2 className="max-w-3xl text-4xl font-black uppercase leading-[0.95] tracking-tighter text-balance md:text-7xl">
            {title}
          </h2>
        )}
      </div>
      {children}
    </section>
  );
}

export default function BrutalProfile({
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
  const tone = theme.tone === "dark" ? "dark" : "light";

  const logo = theme.logo ? assets[theme.logo] : null;
  const title = text(hero.title);

  const highlights = list(about.highlights).filter((i) => text(i?.value));
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const steps = list(s.process?.items).filter((i) => text(i?.title));
  const testimonials = list(s.testimonials?.items).filter((i) =>
    text(i?.quote),
  );
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const mapSrc = mapEmbedSrc(contact.map_embed) || mapFromAddress(address);
  const mapLink = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : "";
  const hasContact = Boolean(wa || email || instagram || address || mapSrc);

  const nav = [
    gallery.length > 0 && ["#karya", "Karya"],
    steps.length > 0 && ["#proses", "Cara kerja"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  const navLinks = nav.map(([href, label]) => (
    <a
      key={href}
      href={href}
      className="shrink-0 px-3 py-1.5 hover:bg-[var(--fg)] hover:text-[var(--base)]"
    >
      {label}
    </a>
  ));

  // isi satu putaran teks berjalan; dirender dua kali supaya sambungannya mulus
  const ticker = Array.from({ length: 8 }, (_, i) => (
    <span key={i} className="flex items-center gap-8 pr-8">
      {title}
      <span className="size-3 rotate-45 bg-current" />
    </span>
  ));

  return (
    <main
      className="relative min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": inkOn(color),
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* BAR ATAS */}
      <header className="sticky top-0 z-30 border-b-3 border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-3 md:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <EImage
                path="theme.logo"
                value={theme.logo}
                assets={assets}
                alt="Logo"
                label="Logo (PNG transparan)"
                className="h-9 w-auto object-contain"
                emptyClassName="h-9 w-20"
              />
              {!logo && (
                <p className="truncate text-lg font-black uppercase tracking-tight">
                  {title}
                </p>
              )}
            </div>
            <nav className="hidden gap-1 text-sm font-black uppercase md:flex">
              {navLinks}
            </nav>
            {bookingForm && (
              <a
                href="#paket"
                className={`${BTN_BRAND} shrink-0 px-4 py-2 text-sm`}
              >
                Booking
              </a>
            )}
          </div>
          {nav.length > 0 && (
            <nav className="mt-2 flex gap-1 overflow-x-auto text-xs font-black uppercase md:hidden">
              {navLinks}
            </nav>
          )}
        </div>
      </header>

      {/* HERO */}
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.3fr_1fr] md:px-6 md:py-20">
        <div className="flex min-w-0 flex-col items-start gap-7">
          <EText
            as="h1"
            path="hero.title"
            value={hero.title}
            label="Judul"
            placeholder="Nama studio kamu, mis. Studio Senja Foto"
            className="max-w-full text-6xl font-black uppercase leading-[0.9] tracking-tighter break-words md:text-8xl"
          />
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
            className="max-w-md whitespace-pre-line border-l-8 border-[var(--brand)] pl-5 text-lg font-medium leading-relaxed"
          />
          <div className="flex flex-wrap gap-4">
            {bookingForm && (
              <a href="#paket" className={`${BTN_BRAND} px-7 py-4`}>
                Booking sekarang
              </a>
            )}
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${BTN_PLAIN} px-7 py-4`}
              >
                Chat WhatsApp
              </a>
            )}
          </div>
        </div>
        <div className="relative mr-1.5 md:mr-2.5">
          {/* kotak warna digeser di belakang foto */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -rotate-3 border-3 border-[var(--line)] bg-[var(--brand)]"
          />
          <div className={`${BOX} relative rotate-1 p-3`}>
            <EImage
              path="hero.cover"
              value={hero.cover}
              assets={assets}
              alt={title}
              label="Foto sampul (tegak 4:5 paling pas)"
              className="aspect-[4/5] w-full border-3 border-[var(--line)] object-cover"
              emptyClassName="aspect-[4/5]"
            />
          </div>
        </div>
      </div>

      {/* TEKS BERJALAN */}
      {title && (
        <div
          aria-hidden="true"
          className={`${BRAND} overflow-hidden border-y-3 border-[var(--line)] py-3`}
        >
          <div className="br-jalan flex w-max whitespace-nowrap text-2xl font-black uppercase">
            <div className="flex">{ticker}</div>
            <div className="flex">{ticker}</div>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-16 md:gap-32 md:px-6 md:py-24">
        {/* TENTANG + ANGKA */}
        <ESection show={Boolean(text(about.body)) || highlights.length > 0}>
          <Panel kicker="Tentang kami">
            <div className="flex flex-col gap-10">
              <EText
                as="p"
                path="about.body"
                value={about.body}
                label="Tentang kami"
                placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                className="max-w-4xl whitespace-pre-line text-2xl font-bold leading-snug tracking-tight md:text-4xl"
              />
              <EBlock
                path="about.highlights"
                label="Angka singkat"
                empty={highlights.length === 0}
                emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
              >
                {highlights.length > 0 && (
                  <dl
                    className="grid gap-5 sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                    style={{ "--n": Math.min(highlights.length, 3) }}
                  >
                    {highlights.map((item, i) => (
                      <div
                        key={i}
                        className={`${CARD} p-6 ${i === 0 ? "!bg-[var(--brand)] text-[var(--on-brand)]" : ""}`}
                      >
                        <dt className="text-5xl font-black tracking-tighter md:text-7xl">
                          {text(item.value)}
                        </dt>
                        <dd className="mt-2 text-sm font-black uppercase tracking-wide">
                          {text(item.label)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </EBlock>
            </div>
          </Panel>
        </ESection>

        {/* KARYA */}
        <ESection show={gallery.length > 0}>
          <Panel id="karya" kicker="Karya" title="Beberapa hasil sesi terbaru">
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-8">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className={`${CARD} group flex flex-col`}
                  >
                    <div className="overflow-hidden">
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover grayscale transition duration-300 group-hover:grayscale-0 [@media(hover:none)]:grayscale-0 motion-reduce:transition-none"
                      />
                    </div>
                    {text(item.caption) && (
                      <p className="grow border-t-3 border-[var(--line)] px-3 py-2 text-xs font-black uppercase md:text-sm">
                        {text(item.caption)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* CARA KERJA: daftar baris bernomor besar */}
        <ESection show={steps.length > 0}>
          <Panel
            id="proses"
            kicker="Cara kerja"
            title="Dari booking sampai foto jadi"
          >
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol className={BOX}>
                {steps.map((item, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[auto_1fr] border-t-3 border-[var(--line)] first:border-t-0 md:grid-cols-[9rem_1fr_1.3fr] md:items-stretch"
                  >
                    <span
                      className={`${BRAND} row-span-2 flex min-w-20 items-center justify-center border-r-3 border-[var(--line)] text-4xl font-black tabular-nums md:row-span-1 md:text-6xl`}
                    >
                      {i + 1}
                    </span>
                    <h3 className="self-center p-5 text-xl font-black uppercase leading-tight md:text-2xl">
                      {text(item.title)}
                    </h3>
                    {text(item.text) && (
                      <p className="self-center whitespace-pre-line px-5 pb-5 leading-relaxed text-[var(--muted)] md:py-5">
                        {text(item.text)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </EBlock>
          </Panel>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <Panel kicker="Testimoni" title="Kata mereka">
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul
                className="grid gap-6 md:gap-8 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(testimonials.length, 3) }}
              >
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className={`${CARD} flex flex-col justify-between ${i % 2 ? "md:rotate-1" : "md:-rotate-1"}`}
                  >
                    <blockquote className="whitespace-pre-line p-6 text-xl font-bold leading-snug">
                      “{text(item.quote)}”
                    </blockquote>
                    <p
                      className={`border-t-3 border-[var(--line)] px-6 py-3 text-sm font-black uppercase ${i === 0 ? BRAND : ""}`}
                    >
                      {text(item.name)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <Panel
            id="paket"
            kicker={bookingForm ? "Paket & booking" : "Paket"}
            title="Pilih paket yang sesuai"
          >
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
          </Panel>
        </ESection>

        {/* KONTAK + PETA */}
        <ESection show={hasContact}>
          <Panel id="kontak" kicker="Kontak" title="Datang atau hubungi kami">
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`${BOX} grid ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-6 p-6 md:p-8">
                  <div className="flex flex-wrap gap-4">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${BTN_BRAND} px-6 py-3`}
                      >
                        WhatsApp
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${BTN_PLAIN} px-6 py-3`}
                      >
                        Instagram
                      </a>
                    )}
                  </div>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-xl font-black underline decoration-[var(--brand)] decoration-4 underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line font-medium leading-relaxed">
                      {address}
                    </p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-black uppercase underline underline-offset-4"
                    >
                      Buka di Google Maps
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <iframe
                    src={mapSrc}
                    title={`Peta lokasi ${title}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    className="h-full min-h-80 w-full border-0 border-t-3 border-[var(--line)] lg:border-l-3 lg:border-t-0"
                  />
                )}
              </div>
            </EBlock>
          </Panel>
        </ESection>
      </div>

      <footer
        className={`${BRAND} overflow-hidden border-t-3 border-[var(--line)] px-4 py-10 text-center text-3xl font-black uppercase tracking-tighter break-words md:text-6xl`}
      >
        {title}
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
BrutalProfile.inlineEditable = true;
