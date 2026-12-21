// Taruh di components/compro/templates/kotak-profile.jsx (bersama kotak-fx.jsx di folder yang sama)
// Template PRO dengan key "kotak". Komponen server; efek mouse dan penyimpanan mode ada di komponen klien kecil KotakFx.
// Gaya "bento" bergaris tebal: bingkai hitam tebal, ubin-ubin abu terang yang tersusun seperti papan, huruf padat tebal besar,
// tombol "+" bulat di pertemuan ubin, sudut ubin yang dipotong berisi tombol kecil.
// MODE TERANG / GELAP ada DI DALAM template (lingkaran di bar atas dan tombol mengambang), memakai variabel warna sendiri,
// jadi tidak ikut tema web utama. Toggle murni CSS (checkbox + :has); pilihan pengunjung disimpan oleh KotakFx.
// Animasi masuk dan gulir murni CSS. Foto galeri bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import KotakFx from "./components/kotak-fx.jsx";

const FONT_STACK = {
  padat:
    "'Anton', 'Oswald', 'Bebas Neue', 'Archivo Narrow', 'Arial Narrow', Impact, 'Haettenschweiler', sans-serif",
  lebar:
    "'Archivo Black', 'Archivo', 'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};
const BODY =
  "'Archivo', 'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#ff4a1c";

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

const WRAP = "mx-auto w-full px-3 md:px-6";
const FRAME = "kt-frame";
const TILE =
  "kt-tile kt-t relative overflow-clip rounded-[1.1rem] bg-[var(--tile)] md:rounded-[1.5rem]";
const DISPLAY = "font-[family-name:var(--display)] uppercase";
const BTN =
  "kt-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-full py-1.5 pl-6 pr-1.5 text-sm font-bold uppercase tracking-wide transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)]`;
const BTN_LINE = `${BTN} border-[3px] border-[var(--edge)] bg-[var(--tile)] text-[var(--ink)]`;
const FIELD =
  "kt-t rounded-xl border-[3px] border-[var(--edge)] bg-[var(--tile)] px-4 py-3 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none";

const BOOKING_CLASSES = {
  section: "gap-10",
  title: `${DISPLAY} text-4xl tracking-tight`,
  packagesTitle: "sr-only",
  packageItem:
    "kt-t rounded-2xl border-[3px] border-[var(--edge)] bg-[var(--tile2)] p-6 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!bg-[var(--brand)] !text-[var(--on-brand)]",
  packageTag:
    "rounded-full bg-[var(--edge)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--bg)]",
  packageName: "text-lg font-bold uppercase",
  packagePrice: `${DISPLAY} text-5xl tracking-tight`,
  packageItems: "list-disc pl-5 text-sm leading-8 marker:text-[var(--brand)]",
  selectButton: `${BTN_LINE} !pr-6 w-full justify-center cursor-pointer`,
  label: "text-sm font-bold uppercase tracking-wide",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--soft)]",
  packageCard:
    "rounded-2xl border-[3px] border-[var(--edge)] text-[var(--ink)]",
  alert: "rounded-2xl bg-red-500/15 text-red-500",
  button: `${BTN_BRAND} !pr-6 justify-center cursor-pointer`,
  success:
    "rounded-2xl border-[3px] border-[var(--edge)] bg-[var(--tile)] text-[var(--ink)]",
};

const MOTION_CSS = `
.kt { --w: 4px; --bg: #e6e5e3; --edge: #0a0a0a; --tile: #ecebea; --tile2: #d9d8d7; --ink: #0a0a0a; --soft: #55524f; color-scheme: light; }
@media (min-width: 768px) { .kt { --w: 6px; } }
.kt:has(#kt-mode:checked) { --bg: #0c0c0c; --edge: #f1f0ee; --tile: #1a1a1a; --tile2: #282828; --ink: #f1f0ee; --soft: #a5a29d; color-scheme: dark; }
.kt-sol { display: none; }
.kt:has(#kt-mode:checked) .kt-sol { display: inline; }
.kt:has(#kt-mode:checked) .kt-luna { display: none; }
.kt:has(#kt-mode:focus-visible) .kt-toggle { outline: 2px solid var(--brand); outline-offset: 3px; }
.kt-t { transition: background-color .45s ease, color .45s ease, border-color .45s ease; }
.kt-frame { background: var(--edge); padding: var(--w); border-radius: calc(1.1rem + var(--w)); display: grid; gap: var(--w); transition: background-color .45s ease; }
@media (min-width: 768px) { .kt-frame { border-radius: calc(1.5rem + var(--w)); } }
.kt-diff { color: var(--ink); text-shadow: 0 0 .22em var(--tile), 0 0 .6em var(--tile); }
.kt-stroke { -webkit-text-stroke: 2px var(--ink); color: transparent; }
.kt-foto:popover-open { display: grid; }
.kt-foto::backdrop { background: rgb(8 8 8 / .92); backdrop-filter: blur(10px); }
.kt-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .35) 50%, transparent 65%); translate: -120% 0; }
.kt-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.kt-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.kt-menu > summary { list-style: none; }
.kt-menu > summary::-webkit-details-marker { display: none; }
.kt-inv:hover { background: var(--edge); color: var(--bg); }
.kt-inv:hover .kt-stroke { -webkit-text-stroke-color: var(--bg); }
@media (prefers-reduced-motion: no-preference) {
  .kt-baris { overflow: clip; padding-bottom: .08em; margin-bottom: -.08em; }
  .kt-baris > span { display: block; animation: kt-naik 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .kt-masuk { animation: kt-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .kt-ubin { animation: kt-ubin 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .kt-produk { transform: translate3d(calc(var(--mx, 0) * -14px), calc(var(--my, 0) * -9px), 0) scale(1.05); transition: transform .8s cubic-bezier(.2,.8,.2,1); animation: kt-zoom 14s ease-in-out infinite alternate; }
  .kt-plus { animation: kt-denyut 3s ease-in-out infinite; }
  .kt-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  @supports (animation-timeline: view()) {
    .kt-muncul { animation: kt-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .kt-buka { animation: kt-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
    .kt-geser { animation: kt-geser linear both; animation-timeline: view(); }
    .kt-bar { animation: kt-bar linear both; animation-timeline: scroll(root); }
    .kt-hitung { --n: var(--to); animation: kt-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: kt var(--n); }
    .kt-hitung > b { display: none; }
    .kt-hitung::before { content: counter(kt); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes kt-naik { from { translate: 0 110%; } }
@keyframes kt-masuk { from { opacity: 0; translate: 0 34px; } }
@keyframes kt-ubin { from { opacity: 0; scale: .94; } }
@keyframes kt-zoom { to { scale: 1.1; } }
@keyframes kt-denyut { 0%, 100% { scale: 1; } 50% { scale: 1.07; } }
@keyframes kt-buka { from { clip-path: inset(10% 8% 10% 8% round 1.4rem); opacity: .4; } to { clip-path: inset(0 round 1.4rem); } }
@keyframes kt-geser { from { translate: 0 -5%; } to { translate: 0 5%; } }
@keyframes kt-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes kt-hitung { from { --n: 0; } }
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

function Arrow({ className = "size-4" }) {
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
    >
      <path d="M4.5 11.5L11.5 4.5M5.5 4.5h6v6" />
    </svg>
  );
}

function Sun({ className = "size-[1.1rem]" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </svg>
  );
}

function Moon({ className = "size-[1.1rem]" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.5 14.2A8.5 8.5 0 1 1 9.800 3.500a6.800 6.800 0 0 0 10.700 10.700z" />
    </svg>
  );
}

function Cart({ className = "size-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 4h2.500l2 11h10l2-8H7M9.500 20h.01M16.500 20h.01" />
    </svg>
  );
}

// tombol berkilau dengan lingkaran berisi panah
function Pill({ href, tone = "brand", children, external = false }) {
  const dot =
    tone === "brand"
      ? "bg-[var(--bg)] text-[var(--ink)]"
      : "bg-[var(--edge)] text-[var(--bg)]";
  return (
    <a
      href={href}
      data-magnet
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${tone === "brand" ? BTN_BRAND : BTN_LINE} kt-magnet`}
    >
      <span className="relative">{children}</span>
      <span
        className={`relative flex size-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45 ${dot}`}
      >
        <Arrow />
      </span>
    </a>
  );
}

// judul bagian di dalam ubin sendiri
function HeadTile({ kicker, children, aside, className = "" }) {
  return (
    <div
      className={`${TILE} kt-muncul flex flex-col justify-between gap-6 p-6 md:flex-row md:items-end md:p-10 ${className}`}
    >
      <div className="max-w-3xl">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border-[3px] border-[var(--edge)] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.2em]">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[var(--brand)]"
          />
          {kicker}
        </p>
        <h2
          className={`${DISPLAY} text-[2.6rem] leading-[0.95] tracking-tight text-balance md:text-7xl`}
        >
          {children}
        </h2>
      </div>
      {aside && (
        <div className="max-w-xs text-sm font-medium leading-relaxed text-[var(--soft)]">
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
      <span className="kt-hitung" aria-hidden="true" style={{ "--to": c.num }}>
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
      className="kt-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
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
        className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black"
      >
        Tutup
      </button>
    </div>
  );
}

export default function KotakProfile({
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
  const display = FONT_STACK[theme.font] ?? FONT_STACK.padat;
  const startDark = theme.mode === "gelap";
  const showToggle = theme.show_toggle !== "tidak";

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);
  const brandName = studio || title;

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
  const newsImg =
    hero.news_photo && assets[hero.news_photo]
      ? assets[hero.news_photo]
      : gallery[0]
        ? assets[gallery[0].image]
        : null;

  const nav = [
    hasAbout ? ["#tentang", "Tentang"] : null,
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  return (
    <main
      className="kt kt-t relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--bg)] py-3 text-[var(--ink)] md:py-6"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--display": display,
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <KotakFx />

      {/* saklar mode: satu checkbox, dipakai oleh semua tombol (label) */}
      <input
        id="kt-mode"
        type="checkbox"
        role="switch"
        aria-label="Mode gelap"
        defaultChecked={startDark}
        className="sr-only"
      />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="kt-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-1 origin-left bg-[var(--brand)]"
      />

      {showToggle && (
        <label
          htmlFor="kt-mode"
          className="kt-toggle kt-t fixed bottom-4 right-4 z-20 flex cursor-pointer items-center gap-2 rounded-full border-[3px] border-[var(--edge)] bg-[var(--tile)] py-2 pl-3 pr-4 text-xs font-bold uppercase tracking-wide text-[var(--ink)] transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          <Moon className="kt-luna size-4" />
          <Sun className="kt-sol size-4" />
          <span className="kt-luna">Gelap</span>
          <span className="kt-sol">Terang</span>
        </label>
      )}

      {/* HERO: papan bento */}
      <header className={WRAP}>
        <div
          className={`${FRAME} md:grid-cols-12 md:[grid-template-rows:auto_27rem_13.5rem]`}
        >
          {/* bar atas */}
          <div className="kt-ubin kt-t relative z-20 flex items-center gap-3 rounded-full bg-[var(--tile)] p-1 md:col-span-12 md:gap-8">
            <details className="kt-menu relative md:hidden">
              <summary
                aria-label="Menu"
                className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-[var(--edge)] text-[var(--bg)]"
              >
                <span className="grid gap-1">
                  <span className="block h-0.5 w-4 bg-current" />
                  <span className="block h-0.5 w-4 bg-current" />
                  <span className="block h-0.5 w-4 bg-current" />
                </span>
              </summary>
              <div className="kt-t absolute left-0 top-12 z-30 grid min-w-44 gap-1 rounded-2xl border-[3px] border-[var(--edge)] bg-[var(--tile)] p-2 text-sm font-bold uppercase tracking-wide">
                {nav.map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    className="rounded-lg px-3 py-2 hover:bg-[var(--tile2)]"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </details>
            {showToggle ? (
              <label
                htmlFor="kt-mode"
                title="Ganti mode terang/gelap"
                className="kt-toggle hidden size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--edge)] text-[var(--bg)] transition-transform hover:rotate-12 active:scale-90 md:flex"
              >
                <Moon className="kt-luna" />
                <Sun className="kt-sol" />
                <span className="sr-only">Ganti mode terang atau gelap</span>
              </label>
            ) : (
              <span
                aria-hidden="true"
                className="hidden size-11 shrink-0 items-center justify-center rounded-full bg-[var(--edge)] md:flex"
              >
                <span className="grid gap-1">
                  <span className="block h-0.5 w-4 bg-[var(--bg)]" />
                  <span className="block h-0.5 w-4 bg-[var(--bg)]" />
                </span>
              </span>
            )}
            <a
              href="#"
              className="flex min-w-0 items-center gap-2 text-sm font-extrabold uppercase tracking-wide"
            >
              <EImage
                path="theme.logo"
                value={theme.logo}
                assets={assets}
                alt="Logo"
                label="Logo (PNG transparan)"
                className="h-7 w-auto object-contain"
                emptyClassName="h-7 w-12"
              />
              {!logo && <span className="truncate">{brandName}</span>}
            </a>
            <nav className="hidden flex-1 items-center justify-around text-[0.7rem] font-extrabold uppercase tracking-[0.12em] md:flex">
              {nav.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="transition-opacity hover:opacity-60"
                >
                  {label}
                </a>
              ))}
            </nav>
            <a
              href={ctaHref}
              {...(ctaExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="kt-t ml-auto flex min-w-0 items-center gap-2 rounded-full bg-[var(--tile2)] py-2.5 pl-4 pr-6 text-xs font-bold uppercase tracking-wide md:ml-0 md:w-56"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="size-4 shrink-0"
              >
                <circle cx="8.500" cy="8.500" r="5.500" />
                <path d="M13 13l4 4" />
              </svg>
              <span className="truncate">
                {hasBooking ? "Booking" : "Hubungi"}
              </span>
            </a>
          </div>

          {/* ubin utama: foto + judul */}
          <div
            data-stage
            className={`${TILE} kt-ubin isolate min-h-[26rem] md:col-span-7 md:col-start-1 md:row-start-2 md:min-h-0`}
            style={{ "--d": ".1s" }}
          >
            <div className="kt-produk absolute inset-0">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title || studio}
                label="Foto utama (produk/orang, PNG transparan juga bagus)"
                className="size-full object-cover"
                emptyClassName="h-full w-full"
              />
            </div>
            <div className="kt-diff pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5 md:p-8">
              <h1
                className={`${DISPLAY} max-w-[75%] text-[3.2rem] leading-[0.88] tracking-tight md:text-[5.2rem]`}
              >
                <span className="kt-baris block">
                  <span style={{ "--d": ".2s" }}>
                    <EText
                      as="span"
                      path="hero.title"
                      value={hero.title}
                      label="Judul kiri atas"
                      placeholder="Mis. Studio Senja"
                      className=""
                    />
                  </span>
                </span>
              </h1>
              <p
                className={`${DISPLAY} self-end text-right text-[2.6rem] leading-[0.88] tracking-tight mb-24 md:mb-16 md:text-[4.2rem]`}
              >
                <span className="kt-baris block">
                  <span style={{ "--d": ".4s" }}>
                    <EText
                      as="span"
                      path="hero.title_right"
                      value={hero.title_right}
                      label="Judul kanan bawah"
                      placeholder="Mis. Foto Produk"
                      className=""
                    />
                  </span>
                </span>
              </p>
            </div>
            <div
              className="kt-masuk absolute bottom-0 left-0 z-20 max-w-[16rem] bg-[var(--tile2)] py-3 pl-4 pr-6 text-xs font-medium leading-snug md:rounded-tr-[1.5rem] rounded-tr-2xl"
              style={{ "--d": ".8s" }}
            >
              <EText
                as="span"
                path="hero.subtitle"
                value={hero.subtitle}
                label="Keterangan kecil"
                placeholder="Satu kalimat: kamu motret apa"
                className="whitespace-pre-line"
              />
              <a
                href="#karya"
                aria-label="Lihat karya"
                className="ml-1 mt-1 flex size-8 items-center justify-center rounded-full bg-[var(--edge)] text-[var(--bg)] transition-transform hover:translate-x-1"
              >
                <Arrow className="size-3.5 rotate-45" />
              </a>
            </div>
          </div>

          {/* ubin foto tinggi di kanan */}
          <div
            className={`${TILE} kt-ubin min-h-[28rem] md:col-span-5 md:col-start-8 md:row-span-2 md:row-start-2 md:min-h-0`}
            style={{ "--d": ".25s" }}
          >
            <EImage
              path="hero.photo2"
              value={hero.photo2}
              assets={assets}
              alt=""
              label="Foto kedua (tegak)"
              className="kt-geser size-full scale-[1.12] object-cover"
              emptyClassName="h-full w-full"
            />
          </div>

          {/* ubin promo */}
          <div
            className={`${TILE} kt-ubin flex min-h-[13rem] flex-col justify-between bg-[var(--tile2)] p-5 md:col-span-4 md:col-start-1 md:row-start-3 md:min-h-0 md:p-7`}
            style={{ "--d": ".4s" }}
          >
            <p
              className={`${DISPLAY} text-[3.4rem] leading-[0.9] tracking-tight md:text-[4.6rem]`}
            >
              <EText
                as="span"
                path="hero.promo_big"
                value={hero.promo_big}
                label="Teks besar promo"
                placeholder="Mis. Diskon 20%"
                className=""
              />
            </p>
            <p className="max-w-[10rem] text-sm font-bold leading-tight">
              <EText
                as="span"
                path="hero.promo_text"
                value={hero.promo_text}
                label="Keterangan promo"
                placeholder="Mis. untuk semua paket, booking sekarang"
                className="whitespace-pre-line"
              />
            </p>
            <a
              href={ctaHref}
              {...(ctaExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="kt-t absolute bottom-0 right-0 flex items-stretch rounded-tl-[1.3rem] border-l-[var(--w)] border-t-[var(--w)] border-[var(--edge)] bg-[var(--tile)] text-left transition-transform hover:-translate-y-0.5"
            >
              <span className="px-3.5 py-2.5 text-[0.6rem] font-bold uppercase leading-tight tracking-wide">
                <span className="block text-[var(--soft)]">
                  {hasBooking ? "Lihat" : "Chat"}
                </span>
                {hasBooking ? "Semua paket" : "WhatsApp"}
              </span>
              <span className="flex items-center border-l-[3px] border-[var(--edge)] px-3">
                <Cart />
              </span>
            </a>
          </div>

          {/* ubin berita */}
          <a
            href="#karya"
            className={`${TILE} kt-ubin group isolate flex min-h-[11rem] items-end justify-center bg-[#151515] md:col-span-3 md:col-start-5 md:row-start-3 md:min-h-0`}
            style={{ "--d": ".55s" }}
          >
            {newsImg && (
              <img
                src={newsImg}
                alt=""
                loading="lazy"
                className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
            )}
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
            />
            <span className="p-4 text-center text-[0.7rem] font-extrabold uppercase tracking-wide text-white">
              <EText
                as="span"
                path="hero.news_label"
                value={hero.news_label}
                label="Teks ubin foto kecil"
                placeholder="Mis. Lihat karya terbaru"
                className=""
              />
              {!text(hero.news_label) && "Lihat karya terbaru"}
            </span>
          </a>

          {/* tombol + di pertemuan ubin (desktop) */}
          <div className="pointer-events-none z-20 hidden place-self-center md:col-span-2 md:col-start-7 md:row-span-2 md:row-start-2 md:grid">
            <a
              href={ctaHref}
              aria-label={hasBooking ? "Booking" : "Hubungi"}
              {...(ctaExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="kt-plus pointer-events-auto group flex size-[6.2rem] items-center justify-center rounded-full bg-[var(--edge)]"
            >
              <span className="kt-t flex size-[4.1rem] items-center justify-center rounded-full bg-[var(--tile)] transition-colors group-hover:bg-[var(--brand)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="2.200"
                  strokeLinecap="round"
                  className="size-9 transition-transform duration-500 group-hover:rotate-90"
                >
                  <path d="M12 3v18M3 12h18" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </header>

      <div className="mt-3 flex flex-col gap-3 md:mt-6 md:gap-6">
        {/* TENTANG */}
        <ESection show={hasAbout}>
          <section id="tentang" className={`${WRAP} scroll-mt-6`}>
            <div className={`${FRAME} md:grid-cols-12`}>
              <div
                className={`${TILE} kt-buka aspect-[4/4.6] md:col-span-5 md:row-span-2 md:aspect-auto md:min-h-[32rem]`}
              >
                <EImage
                  path="about.photo"
                  value={about.photo}
                  assets={assets}
                  alt="Tentang kami"
                  label="Foto tentang"
                  className="kt-geser size-full scale-[1.12] object-cover"
                  emptyClassName="h-full w-full"
                />
              </div>
              <div
                className={`${TILE} kt-muncul flex flex-col items-start justify-center gap-5 p-6 md:col-span-7 md:p-10`}
              >
                <p className="inline-flex items-center gap-2 rounded-full border-[3px] border-[var(--edge)] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.2em]">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-[var(--brand)]"
                  />
                  Tentang kami
                </p>
                <h2
                  className={`${DISPLAY} text-[2.6rem] leading-[0.95] tracking-tight text-balance md:text-6xl`}
                >
                  <EText
                    as="span"
                    path="about.heading"
                    value={about.heading}
                    label="Judul tentang"
                    placeholder="Mis. Foto yang menjual produkmu"
                    className=""
                  />
                </h2>
                <div className="max-w-lg">
                  <EText
                    as="p"
                    path="about.body"
                    value={about.body}
                    label="Tentang kami"
                    placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                    className="whitespace-pre-line font-medium leading-relaxed text-[var(--soft)]"
                  />
                </div>
              </div>
              <EBlock
                path="about.highlights"
                label="Angka singkat"
                empty={highlights.length === 0}
                emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
              >
                {highlights.length > 0 && (
                  <dl
                    className="grid gap-[var(--w)] md:col-span-7"
                    style={{
                      gridTemplateColumns: `repeat(${Math.min(highlights.length, 3)}, minmax(0, 1fr))`,
                    }}
                  >
                    {highlights.slice(0, 3).map((item, i) => (
                      <div
                        key={i}
                        className={`${TILE} kt-muncul kt-inv p-4 md:p-6`}
                      >
                        <dt
                          className={`${DISPLAY} text-5xl leading-none tabular-nums md:text-7xl`}
                        >
                          <Count value={item.value} />
                        </dt>
                        <dd className="mt-2 text-xs font-bold uppercase tracking-wide opacity-70">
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

        {/* KARYA */}
        <ESection show={gallery.length > 0}>
          <section id="karya" className={`${WRAP} scroll-mt-6`}>
            <div className={FRAME}>
              <HeadTile
                kicker="Karya"
                aside={
                  <EText
                    as="p"
                    path="gallery.intro"
                    value={s.gallery?.intro}
                    label="Keterangan galeri"
                    placeholder="Mis. Beberapa sesi yang paling kami banggakan."
                    className="whitespace-pre-line"
                  />
                }
              >
                <EText
                  as="span"
                  path="gallery.heading"
                  value={s.gallery?.heading}
                  label="Judul galeri"
                  placeholder="Mis. Hasil kerja terbaru"
                  className=""
                />
              </HeadTile>
              <EBlock
                path="gallery.items"
                label="Galeri"
                empty={gallery.length === 0}
                emptyText="Belum ada foto. Klik untuk menambah foto galeri."
              >
                <ul className="grid auto-rows-[11rem] grid-flow-dense grid-cols-2 gap-[var(--w)] md:auto-rows-[15rem] md:grid-cols-4">
                  {gallery.map((item, i) => {
                    const span =
                      i % 5 === 0
                        ? "col-span-2 row-span-2"
                        : i % 5 === 3
                          ? "row-span-2"
                          : "";
                    return (
                      <li
                        key={`${item.image}-${i}`}
                        className={`kt-buka ${span}`}
                      >
                        <button
                          type="button"
                          popoverTarget={`kotak-foto-${i}`}
                          aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                          className={`${TILE} group block size-full cursor-zoom-in text-left`}
                        >
                          <img
                            src={assets[item.image]}
                            alt={text(item.caption)}
                            loading="lazy"
                            className="kt-geser size-full scale-[1.14] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                          />
                          {text(item.caption) && (
                            <span className="absolute bottom-0 left-0 max-w-[85%] truncate rounded-tr-xl bg-[var(--edge)] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--bg)]">
                              {text(item.caption)}
                            </span>
                          )}
                        </button>
                        <Lightbox
                          id={`kotak-foto-${i}`}
                          src={assets[item.image]}
                          caption={text(item.caption)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </EBlock>
            </div>
          </section>
        </ESection>

        {/* PROSES */}
        <ESection show={steps.length > 0}>
          <section id="proses" className={`${WRAP} scroll-mt-6`}>
            <div className={FRAME}>
              <HeadTile kicker="Proses">Dari booking sampai foto jadi</HeadTile>
              <EBlock
                path="process.items"
                label="Cara kerja"
                empty={steps.length === 0}
                emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
              >
                <ol className="grid gap-[var(--w)] sm:grid-cols-2 lg:grid-cols-4">
                  {steps.map((item, i) => (
                    <li
                      key={i}
                      className={`${TILE} kt-muncul kt-inv flex min-h-[16rem] flex-col justify-between gap-6 p-6 transition-colors duration-300`}
                    >
                      <span
                        className={`${DISPLAY} kt-stroke text-[6rem] leading-none transition-colors`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3
                          className={`${DISPLAY} text-3xl leading-none tracking-tight`}
                        >
                          {text(item.title)}
                        </h3>
                        {text(item.text) && (
                          <p className="mt-2 whitespace-pre-line text-sm font-medium leading-relaxed opacity-75">
                            {text(item.text)}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </EBlock>
            </div>
          </section>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <section className={WRAP}>
            <div className={FRAME}>
              <HeadTile kicker="Testimoni">Kata klien kami</HeadTile>
              <EBlock
                path="testimonials.items"
                label="Testimoni"
                empty={testimonials.length === 0}
                emptyText="Belum ada testimoni. Klik untuk menambah."
              >
                <ul className="grid gap-[var(--w)] md:grid-cols-3">
                  {testimonials.map((item, i) => (
                    <li key={i} className="kt-muncul">
                      <figure
                        className={`${TILE} flex h-full flex-col justify-between gap-8 p-7 ${i === 0 ? "!bg-[var(--brand)] !text-[var(--on-brand)]" : ""}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`${DISPLAY} text-8xl leading-none opacity-30`}
                        >
                          ”
                        </span>
                        <blockquote className="-mt-8 whitespace-pre-line text-lg font-bold leading-snug">
                          {text(item.quote)}
                        </blockquote>
                        <figcaption className="text-sm font-extrabold uppercase tracking-wide">
                          — {text(item.name)}
                        </figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </EBlock>
            </div>
          </section>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <section id="paket" className={`${WRAP} scroll-mt-6`}>
            <div className={FRAME}>
              <HeadTile kicker={bookingForm ? "Booking" : "Paket"}>
                Pilih paket yang sesuai
              </HeadTile>
              <div className={`${TILE} p-5 md:p-10`}>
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
                    <p className="text-[var(--soft)]">
                      Belum ada paket publik.
                    </p>
                  )}
                </ELocked>
              </div>
            </div>
          </section>
        </ESection>

        {/* KONTAK + PETA */}
        <ESection show={hasContact}>
          <section id="kontak" className={`${WRAP} scroll-mt-6`}>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`${FRAME} ${mapSrc ? "lg:grid-cols-[1fr_1.2fr]" : ""}`}
              >
                <div
                  className={`${TILE} kt-muncul flex min-w-0 flex-col items-start gap-5 p-6 md:p-10`}
                >
                  <h2
                    className={`${DISPLAY} text-[2.6rem] leading-[0.95] tracking-tight text-balance md:text-6xl`}
                  >
                    Yuk, ngobrol soal sesi fotomu
                  </h2>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-lg font-extrabold underline decoration-[var(--brand)] decoration-4 underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line font-medium leading-relaxed text-[var(--soft)]">
                      {address}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <Pill href={`https://wa.me/${wa}`} external>
                        Chat WhatsApp
                      </Pill>
                    )}
                    {instagram && (
                      <Pill href={instagram} tone="line" external>
                        Instagram
                      </Pill>
                    )}
                  </div>
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold uppercase underline underline-offset-4"
                    >
                      Buka di Google Maps
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <div className={`${TILE} min-h-[18rem]`}>
                    <iframe
                      src={mapSrc}
                      title={`Peta lokasi ${brandName}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      className="absolute inset-0 size-full border-0"
                    />
                  </div>
                )}
              </div>
            </EBlock>
          </section>
        </ESection>

        <footer className={WRAP}>
          <div className={FRAME}>
            <div
              className={`${TILE} flex flex-col items-center gap-3 px-4 py-10 text-center`}
            >
              <p
                className={`${DISPLAY} text-[clamp(3rem,13vw,10rem)] leading-[0.9] tracking-tight break-words`}
              >
                {brandName}
              </p>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--soft)]">
                © {new Date().getFullYear()} {brandName}
              </p>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
KotakProfile.inlineEditable = true;
