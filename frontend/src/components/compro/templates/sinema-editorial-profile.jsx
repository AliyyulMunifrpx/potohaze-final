// Taruh di components/compro/templates/sinema-profile.jsx
// Template PRO dengan key "sinema". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Gaya sinematik editorial. Animasi gulir murni CSS; browser yang belum mendukung (atau pengunjung
// yang mematikan animasi) melihat versi diam, dan galeri jadi geser samping biasa.
// Header tidak menempel. Seluruh halaman dikurung di z-0 supaya navbar web induk (yang punya
// z-index) selalu di atas. Jangan pasang overflow-hidden di pembungkus template: galeri butuh sticky.
// Field kontennya sama persis dengan template "glass".

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif:
    "'Cormorant Garamond', 'Fraunces', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};
const BODY =
  "font-[ui-sans-serif,system-ui,-apple-system,'Segoe_UI',Roboto,sans-serif]";

const DEFAULT_COLOR = "#e4572e";

const TONES = {
  dark: {
    "--base": "#0b0b0a",
    "--fg": "#ede8df",
    "--muted": "#a39e95",
    "--line": "rgb(237 232 223 / 0.18)",
    colorScheme: "dark",
  },
  light: {
    "--base": "#eee9e0",
    "--fg": "#15130f",
    "--muted": "#615c54",
    "--line": "rgb(21 19 15 / 0.18)",
    colorScheme: "light",
  },
};

// hitam atau putih, mana yang lebih terbaca di atas warna utama (kontras WCAG)
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

/* ---------- GAYA DASAR ---------- */

const WRAP = "mx-auto w-full max-w-7xl px-5 md:px-10";
const KICKER = `${BODY} text-[11px] font-medium uppercase tracking-[0.3em] text-[var(--muted)]`;
const PILL = `${BODY} inline-flex items-center justify-center rounded-full border px-7 py-3.5 text-sm font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]`;
const PILL_BRAND = `${PILL} border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)] hover:border-[var(--fg)] hover:bg-[var(--fg)] hover:text-[var(--base)]`;
const PILL_LINE = `${PILL} border-[var(--line)] hover:border-[var(--fg)] hover:bg-[var(--fg)] hover:text-[var(--base)]`;
const FIELD = `${BODY} rounded-none border-0 border-b border-[var(--line)] bg-[var(--base)] px-0 py-3 text-lg text-[var(--fg)] focus:border-[var(--brand)] focus:outline-none`;

const BOOKING_CLASSES = {
  section: "gap-16",
  title: "text-4xl italic md:text-5xl",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-none border-t border-[var(--line)] py-8 pr-6 gap-4 transition-colors hover:border-[var(--fg)]",
  packageItemActive: "!border-t-4 !border-[var(--brand)]",
  packageTag: `${BODY} rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.25em] text-[var(--on-brand)]`,
  packageName: "text-3xl italic",
  packagePrice: "text-5xl tracking-tight",
  packageItems: `${BODY} space-y-2 text-sm text-[var(--muted)]`,
  selectButton: `${PILL_LINE} w-full cursor-pointer`,
  label: KICKER,
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-24`,
  error: `${BODY} text-red-500`,
  hint: `${BODY} text-[var(--muted)]`,
  packageCard: "rounded-none border-l-2 border-[var(--brand)] text-[var(--fg)]",
  alert: "rounded-none border border-red-500 text-red-500",
  button: `${PILL_BRAND} cursor-pointer`,
  success: "rounded-none border border-[var(--line)] text-[var(--fg)]",
};

// Hanya transform, opacity, dan clip-path.
const MOTION_CSS = `
@keyframes sn-naik { from { opacity: 0; transform: translateY(40px); } }
@keyframes sn-buka { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
@keyframes sn-zoom { from { transform: scale(1.18); } }
@keyframes sn-bingkai { to { clip-path: inset(6% 5% round 24px); } }
@keyframes sn-turun { to { transform: translateY(18%); } }
@keyframes sn-nyala { from { opacity: .14; } to { opacity: 1; } }
@keyframes sn-geser { to { transform: translateX(min(0px, 100cqw - 100%)); } }
@media (prefers-reduced-motion: no-preference) {
  .sn-masuk { animation: sn-naik 1s cubic-bezier(.2,.8,.2,1) both; }
  .sn-zoom { animation: sn-zoom 2.2s cubic-bezier(.2,.7,.2,1) both; }
  @supports (animation-timeline: view()) {
    .sn-bingkai { animation: sn-bingkai linear both; animation-timeline: view(); animation-range: exit 0% exit 70%; }
    .sn-turun { animation: sn-turun linear both; animation-timeline: view(); animation-range: exit 0% exit 100%; }
    .sn-muncul { animation: sn-naik linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .sn-buka { animation: sn-buka linear both; animation-timeline: view(); animation-range: entry 0% cover 30%; }
    .sn-cerita { view-timeline: --sn-cerita block; }
    .sn-kata { animation: sn-nyala linear both; animation-timeline: --sn-cerita;
      animation-range: cover calc(12% + var(--i) * 30%) cover calc(20% + var(--i) * 30%); }
    /* layar lebar: galeri ditahan di layar dan bergeser ke samping */
    @media (min-width: 768px) and (min-height: 560px) {
      .sn-rel { height: calc(100svh + var(--n) * 22rem); view-timeline: --sn-rel block; }
      .sn-tahan { position: sticky; top: 0; height: 100svh; overflow: clip; }
      .sn-jalur { overflow: visible; width: max-content; animation: sn-geser linear both;
        animation-timeline: --sn-rel; animation-range: contain 0% contain 100%; }
    }
  }
}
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

/* ---------- KOMPONEN KECIL ---------- */

function Heading({ kicker, children }) {
  return (
    <div className="mb-12 flex flex-col gap-5 md:mb-20">
      <p className={KICKER}>{kicker}</p>
      <h2 className="sn-muncul max-w-4xl text-5xl leading-[0.95] tracking-tight text-balance md:text-8xl">
        {children}
      </h2>
    </div>
  );
}

export default function SinemaEditorialProfile({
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

  const words = text(about.body).split(/\s+/).filter(Boolean);
  const nav = [
    gallery.length > 0 && ["#karya", "Karya"],
    steps.length > 0 && ["#proses", "Cara kerja"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": inkOn(color),
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.serif,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* BAR ATAS */}
      <header
        className={`${WRAP} ${BODY} flex items-center justify-between gap-4 py-5`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <EImage
            path="theme.logo"
            value={theme.logo}
            assets={assets}
            alt="Logo"
            label="Logo (PNG transparan)"
            className="h-8 w-auto object-contain"
            emptyClassName="h-8 w-20"
          />
          {!logo && (
            <p className="truncate text-sm font-semibold uppercase tracking-[0.2em]">
              {title}
            </p>
          )}
        </div>
        <nav className="hidden gap-8 text-sm md:flex">
          {nav.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="border-b border-transparent py-1 hover:border-[var(--fg)]"
            >
              {label}
            </a>
          ))}
        </nav>
        {bookingForm && (
          <a href="#paket" className={`${PILL_LINE} shrink-0 !px-5 !py-2`}>
            Booking
          </a>
        )}
      </header>

      {nav.length > 0 && (
        <nav
          className={`${BODY} flex gap-6 overflow-x-auto px-5 pb-3 text-sm md:hidden`}
        >
          {nav.map(([href, label]) => (
            <a key={href} href={href} className="shrink-0 py-1">
              {label}
            </a>
          ))}
        </nav>
      )}

      {/* HERO: foto layar penuh yang menyusut jadi bingkai saat digulir */}
      <div className="@container relative px-3 md:px-5">
        <div className="sn-bingkai relative h-[86svh] min-h-[34rem] overflow-clip rounded-2xl bg-[#1a1917]">
          <div className="sn-turun absolute inset-0">
            <div className="sn-zoom h-full w-full">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title}
                label="Foto sampul (juga tampil layar penuh, pilih yang resolusinya besar)"
                className="h-full w-full object-cover"
                emptyClassName="h-full"
              />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-black/20"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-6 p-6 pb-16 text-white md:px-[7%] md:pb-20">
            <div className="sn-masuk pointer-events-auto">
              <EText
                as="h1"
                path="hero.title"
                value={hero.title}
                label="Judul"
                placeholder="Nama studio kamu, mis. Studio Senja Foto"
                className="text-[clamp(3.2rem,11cqw,11rem)] leading-[0.86] tracking-tight break-words"
              />
            </div>
            <div className="sn-masuk pointer-events-auto flex flex-col justify-between gap-6 border-t border-white/30 pt-6 [animation-delay:.15s] md:flex-row md:items-end">
              <EText
                as="p"
                path="hero.subtitle"
                value={hero.subtitle}
                label="Subjudul"
                placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
                className={`${BODY} max-w-md whitespace-pre-line leading-relaxed text-white/85`}
              />
              <div className="flex flex-wrap gap-3">
                {bookingForm && (
                  <a href="#paket" className={PILL_BRAND}>
                    Booking sekarang
                  </a>
                )}
                {wa && (
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${PILL} border-white/50 text-white hover:bg-white hover:text-black`}
                  >
                    Chat WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CERITA: kata menyala satu per satu */}
      <ESection show={words.length > 0 || highlights.length > 0}>
        <div className={`${WRAP} py-28 md:py-48`}>
          <p className={`${KICKER} mb-8`}>Tentang kami</p>
          <EBlock
            path="about.body"
            label="Tentang kami"
            empty={words.length === 0}
            emptyText="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu."
          >
            <p className="sn-cerita max-w-5xl text-3xl leading-[1.18] tracking-tight md:text-6xl">
              {words.map((word, i) => (
                <span key={i}>
                  <span
                    className="sn-kata"
                    style={{ "--i": (i / words.length).toFixed(3) }}
                  >
                    {word}
                  </span>{" "}
                </span>
              ))}
            </p>
          </EBlock>
          <EBlock
            path="about.highlights"
            label="Angka singkat"
            empty={highlights.length === 0}
            emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
          >
            {highlights.length > 0 && (
              <dl
                className="mt-20 grid sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(highlights.length, 3) }}
              >
                {highlights.map((item, i) => (
                  <div
                    key={i}
                    className="sn-muncul border-t border-[var(--line)] py-6 pr-6"
                  >
                    <dt className="text-7xl italic leading-none tracking-tight md:text-9xl">
                      {text(item.value)}
                    </dt>
                    <dd className={`${KICKER} mt-4`}>{text(item.label)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </EBlock>
        </div>
      </ESection>

      {/* KARYA */}
      <ESection show={gallery.length > 0}>
        <div
          id="karya"
          className="@container sn-rel"
          style={{ "--n": gallery.length }}
        >
          <div className="sn-tahan flex flex-col justify-center gap-8 py-10">
            <div className={`${WRAP} flex items-end justify-between gap-4`}>
              <h2 className="text-5xl italic tracking-tight md:text-7xl">
                Karya pilihan
              </h2>
              <p className={KICKER}>
                {String(gallery.length).padStart(2, "0")} foto
              </p>
            </div>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="sn-jalur flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:gap-8 md:px-10">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className={`group w-[76cqw] shrink-0 snap-center sm:w-[22rem] ${i % 2 ? "md:pt-10" : "md:pb-10"}`}
                  >
                    <div className="overflow-clip">
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="aspect-[4/5] max-h-[60svh] w-full object-cover transition-transform duration-1000 group-hover:scale-110 motion-reduce:transition-none"
                      />
                    </div>
                    <p className={`${KICKER} mt-4 flex gap-4`}>
                      <span className="text-[var(--brand)]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {text(item.caption)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </div>
      </ESection>

      {/* CARA KERJA: baris besar yang terisi warna saat disorot */}
      <ESection show={steps.length > 0}>
        <div id="proses" className={`${WRAP} scroll-mt-24 py-24 md:py-40`}>
          <Heading kicker="Cara kerja">Dari booking sampai foto jadi</Heading>
          <EBlock
            path="process.items"
            label="Cara kerja"
            empty={steps.length === 0}
            emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
          >
            <ol className="border-b border-[var(--line)]">
              {steps.map((item, i) => (
                <li
                  key={i}
                  className="sn-muncul group relative isolate border-t border-[var(--line)]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-[var(--brand)] transition-transform duration-500 group-hover:scale-y-100 motion-reduce:transition-none"
                  />
                  <div className="grid gap-3 py-8 transition-[color,padding] duration-500 group-hover:px-4 group-hover:text-[var(--on-brand)] md:grid-cols-[6rem_1fr_1fr] md:items-baseline md:py-12">
                    <span className={`${BODY} text-sm tabular-nums`}>
                      0{i + 1}
                    </span>
                    <h3 className="text-3xl tracking-tight md:text-5xl">
                      {text(item.title)}
                    </h3>
                    {text(item.text) && (
                      <p
                        className={`${BODY} max-w-md whitespace-pre-line leading-relaxed opacity-75`}
                      >
                        {text(item.text)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </EBlock>
        </div>
      </ESection>

      {/* TESTIMONI: satu kutipan besar per baris, berselang kiri dan kanan */}
      <ESection show={testimonials.length > 0}>
        <div className={`${WRAP} py-16 md:py-24`}>
          <p className={`${KICKER} mb-14`}>Kata mereka</p>
          <EBlock
            path="testimonials.items"
            label="Testimoni"
            empty={testimonials.length === 0}
            emptyText="Belum ada testimoni. Klik untuk menambah."
          >
            <ul className="flex flex-col gap-20 md:gap-32">
              {testimonials.map((item, i) => (
                <li
                  key={i}
                  className={`sn-muncul max-w-4xl ${i % 2 ? "self-end text-right" : ""}`}
                >
                  <blockquote className="whitespace-pre-line text-3xl italic leading-tight md:text-6xl">
                    “{text(item.quote)}”
                  </blockquote>
                  <p className={`${KICKER} mt-6`}>{text(item.name)}</p>
                </li>
              ))}
            </ul>
          </EBlock>
        </div>
      </ESection>

      {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
      <ESection show={hasBooking}>
        <div id="paket" className={`${WRAP} scroll-mt-24 py-24 md:py-40`}>
          <Heading kicker={bookingForm ? "Paket & booking" : "Paket"}>
            Pilih paket yang sesuai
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
        </div>
      </ESection>

      {/* KONTAK + PETA */}
      <ESection show={hasContact}>
        <div
          id="kontak"
          className={`${WRAP} scroll-mt-24 border-t border-[var(--line)] py-24 md:py-32`}
        >
          <Heading kicker="Kontak">Mari bikin sesuatu yang dikenang</Heading>
          <EBlock
            path="contact"
            label="Kontak dan peta"
            empty={!hasContact}
            emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
          >
            <div
              className={`grid gap-12 ${mapSrc ? "lg:grid-cols-[1fr_1.3fr]" : ""}`}
            >
              <div className="flex min-w-0 flex-col items-start gap-7">
                <div className="flex flex-wrap gap-3">
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={PILL_BRAND}
                    >
                      WhatsApp
                    </a>
                  )}
                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={PILL_LINE}
                    >
                      Instagram
                    </a>
                  )}
                </div>
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="break-all text-3xl italic underline decoration-[var(--brand)] decoration-1 underline-offset-8"
                  >
                    {email}
                  </a>
                )}
                {address && (
                  <p
                    className={`${BODY} max-w-xs whitespace-pre-line leading-relaxed text-[var(--muted)]`}
                  >
                    {address}
                  </p>
                )}
                {mapLink && (
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${KICKER} underline underline-offset-4`}
                  >
                    Buka di Google Maps
                  </a>
                )}
              </div>
              {mapSrc && (
                <div className="sn-buka">
                  <iframe
                    src={mapSrc}
                    title={`Peta lokasi ${title}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    className="aspect-[4/3] w-full rounded-2xl border-0"
                  />
                </div>
              )}
            </div>
          </EBlock>
        </div>
      </ESection>

      <footer className="@container border-t border-[var(--line)] px-5 py-10">
        <p className="sn-muncul text-center text-[11cqw] italic leading-none tracking-tight break-words">
          {title}
        </p>
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
SinemaEditorialProfile.inlineEditable = true;
