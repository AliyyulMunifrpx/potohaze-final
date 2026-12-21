// Taruh di components/compro/templates/jejak-profile.jsx (bersama jejak-fx.jsx di folder yang sama)
// Template PRO dengan key "jejak". Komponen server; efek mouse dan tombol panah ada di komponen klien kecil JejakFx.
// Gaya petualangan putih-oranye: judul lebar tebal, foto hero berbentuk "gumpalan" dengan sudut cekung, jalur putus-putus
// dengan pin yang mengalir di atas foto, bintang berkelap-kelip, tombol oranye berkilau, nampan kartu perjalanan yang bisa digeser,
// langkah proses sebagai rute bertanda pin yang tergambar saat digulir.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import JejakFx from "./components/jejak-fx.jsx";

const FONT_STACK = {
  lebar:
    "'Syne', 'Unbounded', 'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  sans: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};
const BODY =
  "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#e8591a";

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

const WRAP = "mx-auto w-full  px-5 md:px-10";
const BTN =
  "jk-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl py-2 pl-6 pr-2 text-sm font-bold uppercase tracking-wide transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)] shadow-[0_18px_34px_-14px_var(--brand)]`;
const BTN_LINE = `${BTN} border border-[var(--line)] bg-white text-[var(--ink)]`;
const FIELD =
  "rounded-2xl border border-[var(--line)] bg-white px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_22%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-extrabold tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-3xl border border-[var(--line)] bg-white p-7 gap-4 shadow-[0_20px_44px_-30px_rgb(60_30_10/0.4)] transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-bold",
  packagePrice:
    "font-[family-name:var(--display)] text-4xl font-extrabold tracking-tight text-[var(--brand)]",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN_LINE} !pr-6 w-full justify-center cursor-pointer`,
  label: "text-sm font-bold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-600",
  hint: "text-[var(--soft)]",
  packageCard: "rounded-2xl border border-[var(--brand)] text-[var(--ink)]",
  alert: "rounded-2xl bg-red-500/15 text-red-600",
  button: `${BTN_BRAND} !pr-6 justify-center cursor-pointer`,
  success: "rounded-2xl border border-[var(--line)] bg-white text-[var(--ink)]",
};

const MOTION_CSS = `
.jk-foto:popover-open { display: grid; }
.jk-foto::backdrop { background: rgb(30 14 6 / .92); backdrop-filter: blur(10px); }
.jk-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .4) 50%, transparent 65%); translate: -120% 0; }
.jk-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.jk-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.jk-smear { background: radial-gradient(60% 120% at 6% 40%, rgb(255 255 255 / .55), transparent 60%); mix-blend-mode: soft-light; }
.jk-blob { clip-path: url(#jk-blob); }
.jk-blob-balik { clip-path: url(#jk-blob-b); }
.jk-track { scroll-snap-type: x mandatory; scrollbar-width: none; }
.jk-track::-webkit-scrollbar { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .jk-baris { overflow: clip; padding-bottom: .12em; margin-bottom: -.12em; }
  .jk-baris > span { display: block; animation: jk-naik 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .jk-masuk { animation: jk-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .jk-foto-hero { animation: jk-foto 1.4s cubic-bezier(.2,.8,.2,1) .2s both; }
  .jk-foto-in { transform: translate3d(calc(var(--mx, 0) * -16px), calc(var(--my, 0) * -10px), 0) scale(1.06); transition: transform .8s cubic-bezier(.2,.8,.2,1); }
  .jk-rute { stroke-dasharray: 2 9; animation: jk-alir 1.4s linear infinite; }
  .jk-gambar { stroke-dasharray: 1; stroke-dashoffset: 1; animation: jk-tarik 2.2s cubic-bezier(.5,0,.2,1) .9s forwards; }
  .jk-pin { animation: jk-pin 2.6s ease-in-out infinite; transform-origin: center bottom; transform-box: fill-box; }
  .jk-kelip { animation: jk-kelip 3.2s ease-in-out infinite; animation-delay: var(--d, 0s); transform-origin: center; transform-box: fill-box; }
  .jk-pop { animation: jk-pop .8s cubic-bezier(.3,1.5,.5,1) both; animation-delay: var(--d, 0s); }
  .jk-apung { animation: jk-apung 6s ease-in-out infinite alternate; animation-delay: var(--d, 0s); }
  .jk-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  @supports (animation-timeline: view()) {
    .jk-muncul { animation: jk-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .jk-buka { animation: jk-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 75%; }
    .jk-geser { animation: jk-geser linear both; animation-timeline: view(); }
    .jk-jalur { animation: jk-jalur linear both; animation-timeline: view(); animation-range: entry 25% cover 70%; }
    .jk-bar { animation: jk-bar linear both; animation-timeline: scroll(root); }
    .jk-hitung { --n: var(--to); animation: jk-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: jk var(--n); }
    .jk-hitung > b { display: none; }
    .jk-hitung::before { content: counter(jk); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes jk-naik { from { translate: 0 110%; } }
@keyframes jk-masuk { from { opacity: 0; translate: 0 34px; } }
@keyframes jk-foto { from { opacity: 0; scale: .94; translate: 40px 0; } }
@keyframes jk-alir { to { stroke-dashoffset: -11; } }
@keyframes jk-tarik { to { stroke-dashoffset: 0; } }
@keyframes jk-pin { 0%, 100% { translate: 0 0; } 50% { translate: 0 -5px; } }
@keyframes jk-kelip { 0%, 100% { opacity: .25; scale: .7; } 50% { opacity: 1; scale: 1.15; rotate: 20deg; } }
@keyframes jk-pop { from { opacity: 0; scale: .6; } }
@keyframes jk-apung { to { translate: 0 -7px; } }
@keyframes jk-buka { from { clip-path: inset(14% 10% 14% 10% round 1.5rem); opacity: .5; } to { clip-path: inset(0 round 1.5rem); } }
@keyframes jk-geser { from { translate: 0 -6%; } to { translate: 0 6%; } }
@keyframes jk-jalur { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes jk-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes jk-hitung { from { --n: 0; } }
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

// "500+" -> { pre: "", num: 500, post: "+" }. Hanya bilangan bulat; selain itu tampil apa adanya.
function parseCount(value) {
  const m = /^(\D{0,3})(\d{1,4})(\D{0,8})$/.exec(text(value));
  return m ? { pre: m[1], num: Number(m[2]), post: m[3] } : null;
}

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

function Chevron({ className = "size-4", dir = "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={dir === "left" ? { rotate: "180deg" } : undefined}
    >
      <path d="M6 3.5L10.5 8 6 12.5" />
    </svg>
  );
}

function Stars({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`tracking-[0.12em] text-[var(--brand)] ${className}`}
    >
      ★★★★★
    </span>
  );
}

// bintang empat sudut yang berkelap-kelip
function Sparkle({ className = "", delay = "0s" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`jk-kelip ${className}`}
      style={{ "--d": delay }}
    >
      <path
        d="M12 0c.7 6.2 2.8 10.3 12 12-9.2 1.7-11.3 5.8-12 12-.7-6.2-2.8-10.3-12-12C9.200 10.300 11.300 6.200 12 0z"
        fill="currentColor"
      />
    </svg>
  );
}

// tombol oranye berkilau dengan lingkaran putih berisi panah
function Pill({ href, tone = "brand", children, external = false }) {
  const dot =
    tone === "brand"
      ? "bg-white text-[var(--brand)]"
      : "bg-[var(--brand)] text-[var(--on-brand)]";
  return (
    <a
      href={href}
      data-magnet
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${tone === "brand" ? BTN_BRAND : BTN_LINE} jk-magnet`}
    >
      {tone === "brand" && (
        <span
          aria-hidden="true"
          className="jk-smear pointer-events-none absolute inset-0"
        />
      )}
      <span className="relative">{children}</span>
      <span
        className={`relative flex size-11 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${dot}`}
      >
        <Chevron className="size-4" />
      </span>
    </a>
  );
}

function Heading({ kicker, children, aside }) {
  return (
    <div className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className="jk-muncul mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--brand)]">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[var(--brand)]"
          />
          {kicker}
        </p>
        <h2 className="jk-muncul font-[family-name:var(--display)] text-4xl font-extrabold leading-[1.02] tracking-tight text-balance md:text-6xl">
          {children}
        </h2>
      </div>
      {aside && (
        <div className="jk-muncul max-w-sm text-sm leading-relaxed text-[var(--soft)]">
          {aside}
        </div>
      )}
    </div>
  );
}

// angka yang berhitung naik saat terlihat (kalau browser mendukung); selain itu tampil biasa
function Count({ value }) {
  const c = parseCount(value);
  if (!c) return <>{text(value)}</>;
  return (
    <span aria-label={text(value)}>
      {c.pre}
      <span className="jk-hitung" aria-hidden="true" style={{ "--to": c.num }}>
        <b className="font-[inherit] font-normal">{c.num}</b>
      </span>
      <span aria-hidden="true">{c.post}</span>
    </span>
  );
}

function Lightbox({ id, src, caption }) {
  return (
    <div
      id={id}
      popover="auto"
      className="jk-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
    >
      <img
        src={src}
        alt={caption}
        loading="lazy"
        className="max-h-[78svh] w-auto max-w-full rounded-3xl"
      />
      <p className="text-center text-sm">{caption}</p>
      <button
        type="button"
        popoverTarget={id}
        popoverTargetAction="hide"
        className="cursor-pointer rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-black"
      >
        Tutup
      </button>
    </div>
  );
}

export default function JejakProfile({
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
  const display = FONT_STACK[theme.font] ?? FONT_STACK.lebar;

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);
  const [logoFirst, ...logoRest] = (studio || title).split(/\s+/);

  const cards = list(hero.cards).filter((i) => text(i?.title));
  const highlights = list(about.highlights).filter((i) => text(i?.value));
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const steps = list(s.process?.items).filter((i) => text(i?.title));
  const testimonials = list(s.testimonials?.items).filter((i) =>
    text(i?.quote),
  );
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);
  const faces = gallery.slice(0, 3);

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const mapSrc = mapEmbedSrc(contact.map_embed) || mapFromAddress(address);
  const mapLink = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : "";
  const hasContact = Boolean(wa || email || instagram || address || mapSrc);
  const hasAbout =
    Boolean(text(about.heading) || text(about.body)) || highlights.length > 0;
  const ctaHref = hasBooking
    ? "#paket"
    : wa
      ? `https://wa.me/${wa}`
      : hasContact
        ? "#kontak"
        : "#";
  const ctaExternal = ctaHref.startsWith("http");
  const chipTitle = text(hero.chip_title);
  const stat = text(hero.stat_value);

  const nav = [
    hasAbout ? ["#tentang", "Tentang"] : null,
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-white text-[var(--ink)]"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--ink": "#0d0d0d",
        "--soft": "#6e6a67",
        "--line": "rgb(30 20 10 / 0.1)",
        "--tray": "#f8f7f6",
        "--display": display,
        colorScheme: "light",
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <JejakFx />

      {/* bentuk gumpalan untuk foto (satuan relatif terhadap kotak, jadi ikut ukuran) */}
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <clipPath id="jk-blob" clipPathUnits="objectBoundingBox">
            <path d="M.345 .17 Q.345 0 .42 0 L.955 0 Q1 0 1 .06 L1 .72 Q1 .79 .94 .79 L.76 .79 Q.67 .79 .67 .87 L.67 .94 Q.67 1 .61 1 L.06 1 Q0 1 0 .94 L0 .66 Q0 .6 .06 .6 L.13 .6 Q.195 .6 .195 .54 L.195 .3 Q.195 .22 .27 .22 Q.345 .22 .345 .17 Z" />
          </clipPath>
          <clipPath id="jk-blob-b" clipPathUnits="objectBoundingBox">
            <path d="M.655 .17 Q.655 0 .58 0 L.045 0 Q0 0 0 .06 L0 .72 Q0 .79 .06 .79 L.24 .79 Q.33 .79 .33 .87 L.33 .94 Q.33 1 .39 1 L.94 1 Q1 1 1 .94 L1 .66 Q1 .6 .94 .6 L.87 .6 Q.805 .6 .805 .54 L.805 .3 Q.805 .22 .73 .22 Q.655 .22 .655 .17 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="jk-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-1 origin-left bg-[var(--brand)]"
      />

      {/* BAR ATAS */}
      <header className="border-b border-[var(--brand)]/15">
        <div className={`${WRAP} flex items-center justify-between gap-4 py-5`}>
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
              <p className="truncate font-[family-name:var(--display)] text-2xl font-extrabold tracking-tight">
                <span className="text-[var(--brand)]">{logoFirst}</span>
                {logoRest.length > 0 && <span> {logoRest.join(" ")}</span>}
              </p>
            )}
          </div>
          <nav className="hidden items-center gap-8 text-sm font-bold md:flex">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="transition-colors hover:text-[var(--brand)]"
              >
                {label}
              </a>
            ))}
          </nav>
          <a
            href={ctaHref}
            data-magnet
            {...(ctaExternal
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="jk-magnet shrink-0 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-sm font-bold text-[var(--on-brand)] shadow-[0_12px_24px_-12px_var(--brand)] transition-transform hover:-translate-y-0.5"
          >
            {hasBooking ? "Booking" : "Hubungi"}
          </a>
        </div>
        {nav.length > 0 && (
          <nav
            className={`${WRAP} flex gap-5 overflow-x-auto pb-4 text-sm font-bold md:hidden`}
          >
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="shrink-0 py-1">
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO */}
      <section data-stage className="relative">
        <Sparkle
          className="absolute left-[46%] top-6 hidden size-4 text-[var(--ink)] md:block"
          delay="0s"
        />
        <Sparkle
          className="absolute left-[3%] top-[55%] hidden size-3 text-[var(--brand)] md:block"
          delay="1s"
        />
        <Sparkle
          className="absolute bottom-10 left-[28%] hidden size-7 text-[var(--ink)] md:block"
          delay=".5s"
        />

        <div
          className={`${WRAP} relative grid items-start gap-6 pb-14 pt-10 md:grid-cols-12 md:pb-20 md:pt-14`}
        >
          {/* teks */}
          <div className="relative z-20 flex flex-col items-start gap-6 md:col-span-7 md:pt-2">
            <h1 className="font-[family-name:var(--display)] text-[2.9rem] font-extrabold leading-[1.02] tracking-[-0.03em] break-words md:text-[4.9rem] md:[width:112%]">
              <span className="jk-baris block">
                <span style={{ "--d": ".1s" }}>
                  <EText
                    as="span"
                    path="hero.title"
                    value={hero.title}
                    label="Judul"
                    placeholder="Mis. Foto & Petualangan"
                    className="block"
                  />
                </span>
              </span>
            </h1>
            <div
              className="jk-masuk max-w-xs md:mt-4 md:max-w-sm"
              style={{ "--d": ".4s" }}
            >
              <EText
                as="p"
                path="hero.subtitle"
                value={hero.subtitle}
                label="Subjudul"
                placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                className="whitespace-pre-line text-lg leading-relaxed md:text-xl"
              />
            </div>
            <div className="jk-masuk md:mt-6" style={{ "--d": ".55s" }}>
              <Pill href={ctaHref} external={ctaExternal}>
                {hasBooking ? "Booking sekarang" : "Hubungi kami"}
              </Pill>
            </div>
          </div>

          {/* foto gumpalan + jalur + chip + statistik */}
          <div className="relative z-10 md:absolute md:inset-y-14 md:right-10 md:left-[36%] md:w-auto">
            <div className="jk-foto-hero relative aspect-[3/2.4] w-full md:aspect-auto md:h-full">
              <div className="jk-blob relative size-full overflow-clip bg-[#f3d9cf]">
                <div className="jk-foto-in absolute inset-0">
                  <EImage
                    path="hero.cover"
                    value={hero.cover}
                    assets={assets}
                    alt={title || studio}
                    label="Foto sampul (lanskap atau foto petualangan)"
                    className="size-full object-cover"
                    emptyClassName="h-full w-full"
                  />
                </div>
                {/* jalur putus-putus yang mengalir + pin */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 size-full"
                >
                  <path
                    className="jk-rute"
                    d="M12 94 L36 62 Q42 58 44 50 L50 40 Q54 34 52 28 L58 14 L70 8"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute inset-0 size-full"
                >
                  <g className="jk-pin">
                    <path
                      d="M70 3.5c-2.400 0-4 1.600-4 3.800 0 2.800 4 6.200 4 6.200s4-3.400 4-6.200c0-2.200-1.600-3.800-4-3.800z"
                      fill="var(--brand)"
                    />
                    <circle cx="70" cy="7.200" r="1.300" fill="#fff" />
                  </g>
                </svg>
                <ESection show={Boolean(chipTitle)}>
                  <div
                    className="jk-pop absolute right-[7%] top-[22%] flex items-center gap-2.5 rounded-2xl bg-white/25 p-2.5 pr-4 text-white backdrop-blur-md"
                    style={{ "--d": "1.2s" }}
                  >
                    {faces[0] && (
                      <img
                        src={assets[faces[0].image]}
                        alt=""
                        loading="lazy"
                        className="size-10 rounded-full border-2 border-white/70 object-cover"
                      />
                    )}
                    <p className="text-xs font-bold leading-tight">
                      <EText
                        as="span"
                        path="hero.chip_title"
                        value={hero.chip_title}
                        label="Chip di foto: judul"
                        placeholder="Mis. Sesi Pantai"
                        className=""
                      />
                      <br />
                      <span className="text-[0.65rem] font-medium opacity-75">
                        <EText
                          as="span"
                          path="hero.chip_text"
                          value={hero.chip_text}
                          label="Chip di foto: keterangan"
                          placeholder="Mis. 2 jam"
                          className=""
                        />
                      </span>
                    </p>
                  </div>
                </ESection>
              </div>
              {/* statistik di lekukan kanan bawah */}
              <ESection show={Boolean(stat)}>
                <div
                  className="jk-pop absolute -bottom-3 right-0 flex items-center gap-3 md:bottom-[2%] md:right-[2%]"
                  style={{ "--d": "1.4s" }}
                >
                  {faces.length > 0 && (
                    <span className="flex -space-x-3" aria-hidden="true">
                      {faces.map((f, i) => (
                        <img
                          key={i}
                          src={assets[f.image]}
                          alt=""
                          loading="lazy"
                          className="size-11 rounded-full border-[3px] border-white object-cover shadow-md"
                        />
                      ))}
                    </span>
                  )}
                  <p className="font-[family-name:var(--display)] leading-none">
                    <span className="text-2xl font-extrabold">
                      <EText
                        as="span"
                        path="hero.stat_value"
                        value={hero.stat_value}
                        label="Angka statistik"
                        placeholder="Mis. 100k"
                        className=""
                      />
                    </span>
                    <span className="mt-1 block max-w-[6rem] font-[family-name:var(--body)] text-[0.65rem] font-medium leading-tight text-[var(--soft)]">
                      <EText
                        as="span"
                        path="hero.stat_label"
                        value={hero.stat_label}
                        label="Keterangan statistik"
                        placeholder="Mis. orang sudah berfoto"
                        className=""
                      />
                    </span>
                  </p>
                </div>
              </ESection>
            </div>
          </div>
        </div>

        {/* NAMPAN KARTU PERJALANAN */}
        <EBlock
          path="hero.cards"
          label="Kartu di bawah bagian atas"
          empty={cards.length === 0}
          emptyText="Tambah 3 sampai 6 kartu, mis. paket atau jenis sesi (foto kecil, judul, keterangan)."
        >
          {cards.length > 0 && (
            <div className="bg-[var(--tray)] py-8 md:py-10">
              <div
                data-slider
                className={`${WRAP} flex items-center gap-3 md:gap-4`}
              >
                <button
                  type="button"
                  data-slide="prev"
                  aria-label="Sebelumnya"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[var(--soft)] shadow-[0_8px_20px_-10px_rgb(60_30_10/0.4)] transition-transform hover:-translate-x-0.5 active:scale-95 max-md:hidden"
                >
                  <Chevron dir="left" className="size-4" />
                </button>
                <ul
                  data-track
                  className="jk-track flex min-w-0 flex-1 gap-4 overflow-x-auto py-3"
                >
                  {cards.map((item, i) => {
                    const img =
                      item.image && assets[item.image]
                        ? assets[item.image]
                        : null;
                    return (
                      <li
                        key={i}
                        className="jk-muncul w-[82%] shrink-0 snap-start md:w-[calc((100%-2rem)/3)]"
                      >
                        <div
                          data-tilt
                          className="jk-tilt flex h-full items-center gap-4 rounded-3xl bg-white p-3 pr-5 shadow-[0_20px_36px_-24px_rgb(60_30_10/0.5)] transition-shadow hover:shadow-[0_28px_44px_-22px_rgb(60_30_10/0.55)]"
                        >
                          <div className="size-20 shrink-0 overflow-clip rounded-2xl bg-[#f1e4dc]">
                            {img && (
                              <img
                                src={img}
                                alt=""
                                loading="lazy"
                                className="size-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-[family-name:var(--display)] text-lg font-extrabold leading-tight">
                              {text(item.title)}
                            </p>
                            {text(item.text) && (
                              <p className="mt-0.5 truncate text-xs text-[var(--soft)]">
                                {text(item.text)}
                              </p>
                            )}
                            <p className="mt-1.5 flex items-center gap-1.5 text-[0.65rem] text-[var(--soft)]">
                              <Stars className="text-[0.6rem]" />
                              {text(item.reviews) && (
                                <span>( {text(item.reviews)} )</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  data-slide="next"
                  aria-label="Berikutnya"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[var(--brand)] shadow-[0_8px_20px_-10px_rgb(60_30_10/0.4)] transition-transform hover:translate-x-0.5 active:scale-95 max-md:hidden"
                >
                  <Chevron className="size-4" />
                </button>
              </div>
            </div>
          )}
        </EBlock>
      </section>

      <div className="flex flex-col gap-28 py-24 md:gap-44 md:py-36">
        {/* TENTANG: foto gumpalan terbalik di kiri, teks dan angka di kanan */}
        <ESection show={hasAbout}>
          <div id="tentang" className={`${WRAP} scroll-mt-10`}>
            <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
              <div className="jk-muncul relative">
                <div className="jk-blob-balik aspect-[4/3.6] overflow-clip bg-[#f3d9cf]">
                  <EImage
                    path="about.photo"
                    value={about.photo}
                    assets={assets}
                    alt="Tentang kami"
                    label="Foto tentang"
                    className="jk-geser size-full scale-[1.12] object-cover"
                    emptyClassName="h-full w-full"
                  />
                </div>
                <Sparkle
                  className="absolute right-[4%] top-[8%] size-6 text-[var(--brand)]"
                  delay=".3s"
                />
              </div>
              <div className="flex flex-col items-start gap-5">
                <p className="jk-muncul flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--brand)]">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-[var(--brand)]"
                  />
                  Tentang kami
                </p>
                <h2 className="jk-muncul font-[family-name:var(--display)] text-4xl font-extrabold leading-[1.02] tracking-tight text-balance md:text-5xl">
                  <EText
                    as="span"
                    path="about.heading"
                    value={about.heading}
                    label="Judul tentang"
                    placeholder="Mis. Foto yang menemani setiap langkahmu"
                    className=""
                  />
                </h2>
                <div className="jk-muncul max-w-lg">
                  <EText
                    as="p"
                    path="about.body"
                    value={about.body}
                    label="Tentang kami"
                    placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                    className="whitespace-pre-line leading-relaxed text-[var(--soft)]"
                  />
                </div>
                <EBlock
                  path="about.highlights"
                  label="Angka singkat"
                  empty={highlights.length === 0}
                  emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
                >
                  {highlights.length > 0 && (
                    <dl className="jk-muncul mt-2 flex flex-wrap gap-x-10 gap-y-5">
                      {highlights.slice(0, 3).map((item, i) => (
                        <div key={i}>
                          <dt className="font-[family-name:var(--display)] text-4xl font-extrabold tabular-nums tracking-tight text-[var(--brand)] md:text-5xl">
                            <Count value={item.value} />
                          </dt>
                          <dd className="mt-1 text-xs font-medium text-[var(--soft)]">
                            {text(item.label)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </EBlock>
              </div>
            </div>
          </div>
        </ESection>

        {/* KARYA */}
        <ESection show={gallery.length > 0}>
          <div id="karya" className={`${WRAP} scroll-mt-10`}>
            <Heading
              kicker="Karya"
              aside={
                <EText
                  as="p"
                  path="gallery.intro"
                  value={s.gallery?.intro}
                  label="Keterangan galeri"
                  placeholder="Mis. Beberapa perjalanan yang paling kami kenang."
                  className="whitespace-pre-line"
                />
              }
            >
              <EText
                as="span"
                path="gallery.heading"
                value={s.gallery?.heading}
                label="Judul galeri"
                placeholder="Mis. Jejak yang sudah kami abadikan"
                className=""
              />
            </Heading>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {gallery.map((item, i) => {
                  const big = i % 5 === 0;
                  return (
                    <li
                      key={`${item.image}-${i}`}
                      className={`jk-buka ${big ? "col-span-2 row-span-2" : ""}`}
                    >
                      <button
                        type="button"
                        popoverTarget={`jejak-foto-${i}`}
                        aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                        className={`group relative block size-full cursor-zoom-in overflow-clip rounded-3xl bg-[#f1e4dc] text-left ${big ? "aspect-square" : "aspect-[4/5]"}`}
                      >
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="jk-geser size-full scale-[1.14] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        />
                        {text(item.caption) && (
                          <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-2xl bg-white/90 py-2 pl-4 pr-2 text-sm font-bold backdrop-blur-sm">
                            <span className="truncate">
                              {text(item.caption)}
                            </span>
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--on-brand)] transition-transform duration-300 group-hover:rotate-[-45deg]">
                              <Chevron className="size-3.5" />
                            </span>
                          </span>
                        )}
                      </button>
                      <Lightbox
                        id={`jejak-foto-${i}`}
                        src={assets[item.image]}
                        caption={text(item.caption)}
                      />
                    </li>
                  );
                })}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PROSES: rute bertanda pin, jalur putus-putus tergambar saat digulir */}
        <ESection show={steps.length > 0}>
          <div id="proses" className={`${WRAP} scroll-mt-10`}>
            <Heading kicker="Proses">
              Perjalanan dari booking sampai foto jadi
            </Heading>
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol className="relative mx-auto flex max-w-3xl flex-col gap-10">
                <span
                  aria-hidden="true"
                  className="absolute bottom-6 left-[1.35rem] top-6 border-l-2 border-dashed border-[var(--brand)]/25 md:left-[1.85rem]"
                />
                <span
                  aria-hidden="true"
                  className="jk-jalur absolute bottom-6 left-[1.35rem] top-6 border-l-2 border-dashed border-[var(--brand)] md:left-[1.85rem]"
                />
                {steps.map((item, i) => (
                  <li
                    key={i}
                    className="jk-muncul relative flex gap-5 md:gap-8"
                  >
                    <span className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] font-[family-name:var(--display)] text-base font-extrabold text-[var(--on-brand)] shadow-[0_12px_22px_-10px_var(--brand)] ring-8 ring-white md:size-[3.7rem] md:text-xl">
                      {i + 1}
                    </span>
                    <div
                      data-tilt
                      className="jk-tilt flex-1 rounded-3xl border border-[var(--line)] bg-white p-6 shadow-[0_20px_40px_-32px_rgb(60_30_10/0.5)] md:p-7"
                    >
                      <h3 className="font-[family-name:var(--display)] text-2xl font-extrabold tracking-tight">
                        {text(item.title)}
                      </h3>
                      {text(item.text) && (
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--soft)]">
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

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <div className={WRAP}>
            <Heading kicker="Testimoni">Kata para petualang</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="grid gap-4 md:grid-cols-3">
                {testimonials.map((item, i) => (
                  <li key={i} className="jk-muncul">
                    <figure
                      data-tilt
                      className={`jk-tilt relative flex h-full flex-col justify-between gap-8 overflow-clip rounded-3xl p-7 ${i === 0 ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-[var(--tray)]"}`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -right-1 -top-6 select-none font-[family-name:var(--display)] text-[8rem] font-extrabold leading-none opacity-15"
                      >
                        ”
                      </span>
                      <div className="relative">
                        <p
                          aria-hidden="true"
                          className={`mb-3 tracking-[0.15em] ${i === 0 ? "text-white" : "text-[var(--brand)]"}`}
                        >
                          ★★★★★
                        </p>
                        <blockquote className="whitespace-pre-line text-lg leading-relaxed">
                          {text(item.quote)}
                        </blockquote>
                      </div>
                      <figcaption className="relative flex items-center gap-3 text-sm font-bold">
                        <span
                          aria-hidden="true"
                          className="flex size-10 items-center justify-center rounded-full bg-current/15 text-sm"
                        >
                          {text(item.name).slice(0, 1).toUpperCase()}
                        </span>
                        {text(item.name)}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <div id="paket" className={`${WRAP} scroll-mt-10`}>
            <Heading kicker={bookingForm ? "Booking" : "Paket"}>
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
                <p className="text-[var(--soft)]">Belum ada paket publik.</p>
              )}
            </ELocked>
          </div>
        </ESection>

        {/* KONTAK + PETA */}
        <ESection show={hasContact}>
          <div id="kontak" className={`${WRAP} scroll-mt-10`}>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`jk-muncul relative isolate grid gap-10 overflow-clip rounded-[2rem] bg-[var(--brand)] p-7 text-[var(--on-brand)] md:p-12 ${mapSrc ? "lg:grid-cols-[1fr_1.2fr]" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className="jk-smear pointer-events-none absolute inset-0 -z-10 opacity-70"
                />
                <Sparkle
                  className="absolute right-8 top-8 size-6 text-white"
                  delay=".2s"
                />
                <div className="flex min-w-0 flex-col items-start gap-5">
                  <h2 className="font-[family-name:var(--display)] text-4xl font-extrabold leading-[1.02] tracking-tight text-balance md:text-5xl">
                    Siap berpetualang bareng kami?
                  </h2>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-lg font-bold underline decoration-white/50 underline-offset-8 hover:decoration-white"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line leading-relaxed opacity-85">
                      {address}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN} jk-magnet bg-white text-[#0d0d0d]`}
                      >
                        Chat WhatsApp
                        <span className="flex size-11 items-center justify-center rounded-full bg-[#0d0d0d] text-white">
                          <Chevron className="size-4" />
                        </span>
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN} jk-magnet border-2 border-white/60`}
                      >
                        Instagram
                        <span className="flex size-11 items-center justify-center rounded-full bg-white/20">
                          <Chevron className="size-4" />
                        </span>
                      </a>
                    )}
                  </div>
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold underline underline-offset-4"
                    >
                      Buka di Google Maps
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <iframe
                    src={mapSrc}
                    title={`Peta lokasi ${studio || title}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    className="aspect-[4/3] w-full rounded-3xl border-0"
                  />
                )}
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer
          className={`${WRAP} flex flex-col items-center gap-3 text-center`}
        >
          <p className="font-[family-name:var(--display)] text-[clamp(2.6rem,11vw,8rem)] font-extrabold leading-none tracking-tight break-words">
            <span className="text-[var(--brand)]">{logoFirst}</span>
            {logoRest.length > 0 && <span> {logoRest.join(" ")}</span>}
          </p>
          <p className="text-sm text-[var(--soft)]">
            © {new Date().getFullYear()} {studio || title}
          </p>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
JejakProfile.inlineEditable = true;
