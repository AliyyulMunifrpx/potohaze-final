// Taruh di components/compro/templates/kinetik-profile.jsx
// Template PRO dengan key "kinetik". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Gaya poster: judul raksasa, blok warna utama, pita teks berjalan, lencana berputar, foto yang meluruskan diri saat discroll.
// Semua animasi CSS murni (transform dan opacity saja), otomatis mati kalau perangkat user meminta "kurangi gerakan".
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FIELD =
  "rounded-xl border-2 border-[var(--ink)] bg-transparent px-4 py-3 text-[var(--ink)] focus:border-[var(--brand)]";

const BOOKING_CLASSES = {
  section: "gap-12",
  title: "text-3xl font-black uppercase tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-3xl border-2 border-[var(--ink)] bg-[var(--paper)] p-7 gap-3",
  packageItemActive: "bg-[var(--brand)] text-[var(--on-brand)]",
  packageTag:
    "rounded-full bg-[var(--ink)] text-[var(--paper)] uppercase tracking-widest",
  packageName: "text-2xl font-black uppercase tracking-tight",
  packagePrice: "text-4xl font-black tracking-tight",
  packageItems: "list-disc pl-5 text-sm",
  selectButton:
    "w-full cursor-pointer rounded-full bg-[var(--ink)] py-3 font-semibold text-[var(--paper)] transition-transform hover:-translate-y-0.5",
  label: "text-sm font-medium",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-700",
  hint: "text-[var(--ink)]/60",
  packageCard: "rounded-2xl border-2 border-[var(--ink)]",
  alert: "rounded-2xl bg-red-100 text-red-800",
  button:
    "cursor-pointer rounded-full bg-[var(--brand)] px-8 font-semibold text-[var(--on-brand)]",
  success:
    "rounded-3xl border-2 border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#ef5b2e";
const INK = "#151412";
const PAPER = "#f5f1e8";

// kemiringan foto galeri sebelum "meluruskan diri" saat discroll
const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg", "2deg"];

// Semua animasi di sini hanya transform dan opacity (ringan, dikerjakan GPU).
// Animasi scroll memakai CSS view(); browser yang belum mendukung menampilkan konten diam.
const MOTION_CSS = `
@keyframes kn-masuk { from { opacity: 0; transform: translateY(36px); } }
@keyframes kn-marquee { to { transform: translateX(-50%); } }
@keyframes kn-putar { to { transform: rotate(360deg); } }
@keyframes kn-muncul { from { opacity: 0; transform: translateY(40px); } }
@keyframes kn-luruskan { from { opacity: 0; transform: rotate(var(--r)) translateY(56px) scale(.94); } to { opacity: 1; transform: rotate(0deg); } }
@media (prefers-reduced-motion: no-preference) {
  .kn-masuk { animation: kn-masuk .9s cubic-bezier(.2,.7,.2,1) both; animation-delay: var(--d, 0s); }
  .kn-marquee { animation: kn-marquee 38s linear infinite; }
  .kn-ticker:hover .kn-marquee { animation-play-state: paused; }
  .kn-putar { animation: kn-putar 18s linear infinite; }
  @supports (animation-timeline: view()) {
    .kn-muncul { animation: kn-muncul linear both; animation-timeline: view(); animation-range: entry 0% entry 35%; }
    .kn-kartu { animation: kn-luruskan linear both; animation-timeline: view(); animation-range: entry 0% cover 35%; }
  }
}
@supports not (animation-timeline: view()) { .kn-kartu { transform: rotate(var(--r)); } }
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

// luminansi 0-255
function lightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000;
}

// Peta: user boleh menempel seluruh kode <iframe ...> dari Google Maps atau cuma link src-nya.
// Hanya alamat embed Google Maps yang diterima (iframe adalah pintu masuk konten luar).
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

function Heading({ kicker, children, onDark = false }) {
  return (
    <div className="kn-muncul mb-10 flex flex-col gap-3 md:mb-14">
      <p
        className={`w-fit rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] ${
          onDark
            ? "bg-[var(--paper)] text-[var(--ink)]"
            : "bg-[var(--ink)] text-[var(--paper)]"
        }`}
      >
        {kicker}
      </p>
      <h2 className="max-w-3xl text-4xl font-black uppercase leading-[.95] tracking-tighter md:text-7xl">
        {children}
      </h2>
    </div>
  );
}

const WRAP = "mx-auto w-full max-w-6xl px-5 py-16 md:px-8 md:py-28";

export default function KinetikProfile({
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
  const onBrand = lightness(color) > 150 ? INK : "#ffffff";

  const logo = theme.logo ? assets[theme.logo] : null;
  const title = text(hero.title);
  const marqueeWord = title || "Studio foto";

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
  // tautan utama di bagian kontak: yang paling cepat dipakai klien
  const mainContact = wa
    ? { href: `https://wa.me/${wa}`, external: true }
    : email
      ? { href: `mailto:${email}` }
      : instagram
        ? { href: instagram, external: true }
        : null;

  const nav = [
    gallery.length > 0 && ["#karya", "Karya"],
    steps.length > 0 && ["#proses", "Cara kerja"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  const badgeText =
    `${bookingForm ? "BOOKING SEKARANG" : "LIHAT PAKET"} • `.repeat(2);
  const pill =
    "rounded-full px-7 py-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5";

  return (
    <main
      className="min-h-screen overflow-x-clip bg-[var(--paper)] text-[var(--ink)]"
      style={{
        "--brand": color,
        "--on-brand": onBrand,
        "--ink": INK,
        "--paper": PAPER,
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* HERO: blok warna utama */}
      <header className="relative bg-[var(--brand)] pb-24 text-[var(--on-brand)] md:pb-32">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8 md:py-7">
          <div className="flex items-center gap-3">
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo (PNG transparan)"
              className="h-10 w-auto object-contain"
              emptyClassName="h-10 w-24"
            />
            {!logo && (
              <p className="text-lg font-black uppercase tracking-tight">
                {title}
              </p>
            )}
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold uppercase tracking-wider">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="underline-offset-8 hover:underline"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-6 md:grid-cols-[1.5fr_1fr] md:gap-8 md:px-8 md:pt-10">
          <div className="flex min-w-0 flex-col gap-8">
            <EText
              as="h1"
              path="hero.title"
              value={hero.title}
              label="Judul"
              placeholder="Nama studio kamu, mis. Studio Senja Foto"
              className="kn-masuk text-[clamp(3rem,10.5vw,8.5rem)] font-black uppercase leading-[.88] tracking-tighter break-words"
            />
            <EText
              as="p"
              path="hero.subtitle"
              value={hero.subtitle}
              label="Subjudul"
              placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
              className="kn-masuk max-w-md whitespace-pre-line text-lg font-medium md:text-xl"
              style={{ "--d": ".15s" }}
            />
            <div
              className="kn-masuk flex flex-wrap gap-3"
              style={{ "--d": ".3s" }}
            >
              {bookingForm && (
                <a
                  href="#paket"
                  className={`${pill} bg-[var(--ink)] text-[var(--paper)]`}
                >
                  Booking sekarang
                </a>
              )}
              {wa && (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${pill} border-2 border-current`}
                >
                  Chat WhatsApp
                </a>
              )}
            </div>
          </div>

          {/* foto dalam bingkai miring + lencana berputar */}
          <div
            className="kn-masuk relative mx-auto w-full max-w-sm rotate-2 md:max-w-none"
            style={{ "--d": ".2s" }}
          >
            <div className="rounded-2xl bg-[var(--paper)] p-2.5 shadow-2xl shadow-black/30">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title}
                label="Foto sampul (tegak 4:5 paling pas)"
                className="aspect-[4/5] w-full rounded-xl object-cover"
                emptyClassName="aspect-[4/5]"
              />
            </div>
            {hasBooking && (
              <a
                href="#paket"
                aria-label={bookingForm ? "Booking sekarang" : "Lihat paket"}
                className="absolute -left-2 -top-6 size-24 rounded-full bg-[var(--ink)] text-[var(--paper)] md:-left-12 md:-top-8 md:size-36"
              >
                <svg
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  className="kn-putar size-full"
                >
                  <defs>
                    <path
                      id="kn-lingkar"
                      d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"
                    />
                  </defs>
                  <text
                    fill="currentColor"
                    fontSize="7.4"
                    fontWeight="700"
                    textLength="226"
                    lengthAdjust="spacing"
                  >
                    <textPath href="#kn-lingkar">{badgeText}</textPath>
                  </text>
                </svg>
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center text-3xl"
                >
                  ↗
                </span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* PITA TEKS BERJALAN, sedikit miring menimpa hero */}
      <div
        aria-hidden="true"
        className="kn-ticker relative z-10 -mx-[5%] -mt-9 w-[110%] -rotate-[1.5deg] overflow-hidden bg-[var(--ink)] py-4 text-[var(--paper)] md:-mt-12 md:py-5"
      >
        <div className="kn-marquee flex w-max">
          {[0, 1].map((g) => (
            <div key={g} className="flex shrink-0 items-center gap-8 pr-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  key={i}
                  className="flex items-center gap-8 whitespace-nowrap text-2xl font-black uppercase tracking-tight md:text-4xl"
                >
                  {marqueeWord}
                  <span className="text-[var(--brand)]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* TENTANG + ANGKA */}
      <ESection show={Boolean(text(about.body)) || highlights.length > 0}>
        <section className={WRAP}>
          <div className="kn-muncul flex flex-col gap-12">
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
                  className="grid grid-cols-2 gap-x-6 gap-y-10 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                  style={{ "--n": Math.min(highlights.length, 3) }}
                >
                  {highlights.map((item, i) => (
                    <div
                      key={i}
                      className="border-t-4 border-[var(--ink)] pt-4"
                    >
                      <dt className="text-5xl font-black tracking-tighter md:text-7xl">
                        {text(item.value)}
                      </dt>
                      <dd className="mt-1 text-sm font-medium uppercase tracking-wider">
                        {text(item.label)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* KARYA: foto miring yang meluruskan diri saat discroll */}
      <ESection show={gallery.length > 0}>
        <section
          id="karya"
          className="scroll-mt-4 border-y-2 border-[var(--ink)] bg-[var(--brand)]/10"
        >
          <div className={WRAP}>
            <Heading kicker="Karya">Hasil sesi terbaru</Heading>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-10">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className="kn-kartu group"
                    style={{ "--r": TILTS[i % TILTS.length] }}
                  >
                    <figure className="rounded-xl bg-white p-2 shadow-xl shadow-black/10 md:p-3">
                      <div className="overflow-hidden rounded-lg">
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                        />
                      </div>
                      {text(item.caption) && (
                        <figcaption className="px-1 pb-1 pt-3 text-sm font-semibold">
                          {text(item.caption)}
                        </figcaption>
                      )}
                    </figure>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* CARA KERJA */}
      <ESection show={steps.length > 0}>
        <section id="proses" className={`${WRAP} scroll-mt-4`}>
          <Heading kicker="Cara kerja">Dari booking sampai foto jadi</Heading>
          <EBlock
            path="process.items"
            label="Cara kerja"
            empty={steps.length === 0}
            emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
          >
            <ol className="flex flex-col">
              {steps.map((item, i) => (
                <li
                  key={i}
                  className="kn-muncul grid grid-cols-[4.5rem_1fr] items-baseline gap-4 border-t-2 border-[var(--ink)] py-7 md:grid-cols-[10rem_1fr] md:gap-8 md:py-10"
                >
                  <span className="text-6xl font-black leading-none tracking-tighter text-transparent [-webkit-text-stroke:2px_var(--ink)] md:text-9xl">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight md:text-4xl">
                      {text(item.title)}
                    </h3>
                    {text(item.text) && (
                      <p className="mt-2 max-w-xl whitespace-pre-line text-base font-medium md:text-lg">
                        {text(item.text)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </EBlock>
        </section>
      </ESection>

      {/* TESTIMONI */}
      <ESection show={testimonials.length > 0}>
        <section className="bg-[var(--ink)] text-[var(--paper)]">
          <div className={WRAP}>
            <Heading kicker="Testimoni" onDark>
              Kata mereka
            </Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul
                className="grid gap-6 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(testimonials.length, 3) }}
              >
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className={`kn-muncul flex flex-col justify-between gap-10 rounded-3xl p-7 ${i === 0 ? "bg-[var(--brand)] text-[var(--on-brand)]" : "border-2 border-[var(--paper)]/30"}`}
                  >
                    <blockquote className="whitespace-pre-line text-xl font-bold leading-snug">
                      “{text(item.quote)}”
                    </blockquote>
                    <p className="text-sm font-semibold uppercase tracking-wider opacity-80">
                      {text(item.name)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form, bukan diisi di sini */}
      <ESection show={hasBooking}>
        <section id="paket" className={`${WRAP} scroll-mt-4`}>
          <Heading kicker={bookingForm ? "Paket & booking" : "Paket"}>
            Pilih paketmu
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
              <p className="font-medium">Belum ada paket publik.</p>
            )}
          </ELocked>
        </section>
      </ESection>

      {/* KONTAK */}
      <ESection show={hasContact}>
        <section
          id="kontak"
          className="scroll-mt-4 bg-[var(--brand)] text-[var(--on-brand)]"
        >
          <div className={`${WRAP} flex flex-col gap-12`}>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              {mainContact && (
                <a
                  href={mainContact.href}
                  {...(mainContact.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="kn-muncul group block text-[clamp(3rem,11vw,9rem)] font-black uppercase leading-[.9] tracking-tighter"
                >
                  Ayo ngobrol{" "}
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-3 group-hover:-translate-y-3">
                    ↗
                  </span>
                </a>
              )}
              <div
                className={`grid gap-8 ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex flex-col gap-6 text-lg font-semibold">
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${pill} bg-[var(--ink)] text-[var(--paper)]`}
                      >
                        WhatsApp
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${pill} border-2 border-current`}
                      >
                        Instagram
                      </a>
                    )}
                  </div>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all underline underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line">{address}</p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-fit text-base underline underline-offset-4"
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
                    className="aspect-[4/3] w-full rounded-3xl border-2 border-[var(--ink)] bg-[var(--paper)]"
                  />
                )}
              </div>
            </EBlock>
          </div>
        </section>
      </ESection>

      <footer className="bg-[var(--ink)] px-5 py-8 text-center text-sm font-semibold uppercase tracking-widest text-[var(--paper)]">
        {title}
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
KinetikProfile.inlineEditable = true;
