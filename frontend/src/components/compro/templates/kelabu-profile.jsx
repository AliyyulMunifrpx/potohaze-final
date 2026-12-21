// Taruh di components/compro/templates/kelabu-profile.jsx (bersama kelabu-fx.jsx di folder yang sama)
// Template PRO dengan key "kelabu". Komponen server; efek mouse ada di komponen klien kecil KelabuFx.
// Gaya agensi hitam-putih-abu: judul huruf besar dengan coretan bintang, potret di kartu gradien, pita klien berjalan,
// kartu hitam bergaris gelombang dengan label melayang, kartu proses miring yang "digantung" dengan paku dan garis putus-putus
// yang tergambar saat digulir, bagian hitam berisi kartu layanan yang menyala di dekat kursor, galeri geser, testimoni oval.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import KelabuFx from "./components/kelabu-fx.jsx";

const FONT_STACK = {
  sans: "'Plus Jakarta Sans', 'Inter Tight', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif:
    "'Fraunces', 'Lora', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};
const HAND =
  "'Caveat', 'Kalam', 'Patrick Hand', 'Segoe Print', 'Bradley Hand', cursive";
const BODY =
  "'Inter', 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#0b0b0c";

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

const WRAP = "mx-auto w-full px-5 md:px-10";
const BADGE =
  "inline-flex items-center rounded-full border border-[var(--line-hot)] bg-white/60 px-3.5 py-1 text-xs font-medium text-[var(--soft)]";
const BTN =
  "kb-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-full py-1.5 pl-5 pr-1.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)]`;
const BTN_WHITE = `${BTN} bg-white text-[#0b0b0c]`;
const FIELD =
  "rounded-xl border border-[var(--line-hot)] bg-white px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_16%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-3xl border border-[var(--line-hot)] bg-white p-7 gap-4 shadow-[0_18px_40px_-28px_rgb(0_0_0/0.35)] transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice:
    "font-[family-name:var(--display)] text-4xl font-semibold tracking-tight",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN} !pr-5 w-full justify-center border border-[var(--line-hot)] bg-white cursor-pointer`,
  label: "text-sm font-semibold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-600",
  hint: "text-[var(--soft)]",
  packageCard: "rounded-xl border border-[var(--brand)] text-[var(--ink)]",
  alert: "rounded-xl bg-red-500/15 text-red-600",
  button: `${BTN_BRAND} !pr-5 justify-center cursor-pointer`,
  success:
    "rounded-xl border border-[var(--line-hot)] bg-white text-[var(--ink)]",
};

// letak kartu proses (desktop): kolom, naik-turun, kemiringan
const PIN_SPOTS = [
  { col: "md:col-start-2 md:row-start-1", mt: "md:mt-0", turn: 5 },
  { col: "md:col-start-1 md:row-start-2", mt: "md:-mt-6", turn: -7 },
  { col: "md:col-start-2 md:row-start-3", mt: "md:-mt-8", turn: 6 },
  { col: "md:col-start-1 md:row-start-4", mt: "md:-mt-6", turn: -8 },
];

// garis gelombang tipis untuk latar kartu hitam (dibuat sekali)
const WAVES = Array.from({ length: 14 }, (_, i) => {
  const y = 20 + i * 14;
  return `M-20 ${y + 60} C 120 ${y - 40}, 220 ${y + 120}, 360 ${y + 20} S 560 ${y - 50}, 720 ${y + 40}`;
});

const MOTION_CSS = `
.kb-foto:popover-open { display: grid; }
.kb-foto::backdrop { background: rgb(8 8 8 / .94); backdrop-filter: blur(10px); }
.kb-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .3) 50%, transparent 65%); translate: -120% 0; }
.kb-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.kb-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.kb-grid { background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 3rem 3rem; }
.kb-mono img.kb-m { filter: grayscale(1) contrast(1.05); transition: filter .6s; }
.kb-mono .kb-hov:hover img.kb-m, .kb-mono img.kb-m:hover { filter: none; }
.kb-glow { background: radial-gradient(16rem circle at var(--x, 50%) var(--y, 50%), rgb(255 255 255 / .16), transparent 70%); opacity: 0; transition: opacity .3s; }
[data-tilt]:hover .kb-glow { opacity: 1; }
.kb-gantung:hover { rotate: 0deg !important; z-index: 5; }
@media (prefers-reduced-motion: no-preference) {
  .kb-baris { overflow: clip; padding-bottom: .1em; margin-bottom: -.1em; }
  .kb-baris > span { display: block; animation: kb-naik 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .kb-masuk { animation: kb-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .kb-potret { animation: kb-potret 1.4s cubic-bezier(.2,.8,.2,1) .2s both; }
  .kb-potret-in { transform: translate3d(calc(var(--mx, 0) * -14px), calc(var(--my, 0) * -8px), 0); transition: transform .7s cubic-bezier(.2,.8,.2,1); }
  .kb-pop { animation: kb-pop .8s cubic-bezier(.3,1.5,.5,1) both; animation-delay: var(--d, 0s); }
  .kb-coret { stroke-dasharray: 1; stroke-dashoffset: 1; animation: kb-gambar 1.6s ease-out .8s forwards; }
  .kb-putar { animation: kb-putar 14s linear infinite; transform-origin: center; transform-box: fill-box; }
  .kb-jalan { animation: kb-jalan 40s linear infinite; }
  .kb-pita:hover .kb-jalan { animation-play-state: paused; }
  .kb-ombak { animation: kb-ombak 18s linear infinite; }
  .kb-label { animation: kb-label 6s ease-in-out infinite alternate; animation-delay: var(--d, 0s); }
  .kb-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  @supports (animation-timeline: view()) {
    .kb-muncul { animation: kb-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .kb-ayun { animation: kb-ayun linear both; animation-timeline: view(); animation-range: entry 0% entry 80%; transform-origin: 50% 8%; }
    .kb-tarik { animation: kb-tarik linear both; animation-timeline: view(); animation-range: entry 20% cover 70%; }
    .kb-geser { animation: kb-geser linear both; animation-timeline: view(); }
    .kb-hitung { --n: var(--to); animation: kb-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: kb var(--n); }
    .kb-hitung > b { display: none; }
    .kb-hitung::before { content: counter(kb); }
    .kb-bar { animation: kb-bar linear both; animation-timeline: scroll(root); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes kb-naik { from { translate: 0 110%; } }
@keyframes kb-masuk { from { opacity: 0; translate: 0 30px; } }
@keyframes kb-potret { from { opacity: 0; translate: 0 40px; scale: .96; } }
@keyframes kb-pop { from { opacity: 0; scale: .6; } }
@keyframes kb-gambar { to { stroke-dashoffset: 0; } }
@keyframes kb-putar { to { rotate: 360deg; } }
@keyframes kb-jalan { to { translate: -50% 0; } }
@keyframes kb-ombak { to { translate: -360px 0; } }
@keyframes kb-label { to { translate: 0 -6px; rotate: 1.5deg; } }
@keyframes kb-ayun { from { opacity: 0; rotate: var(--r0, 18deg); translate: 0 -20px; } 60% { rotate: calc(var(--r1, 0deg) * -0.5); } }
@keyframes kb-tarik { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes kb-geser { from { translate: 0 -6%; } to { translate: 0 6%; } }
@keyframes kb-hitung { from { --n: 0; } }
@keyframes kb-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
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

// "40%" -> { pre: "", num: 40, post: "%" }. Hanya bilangan bulat; selain itu tampil apa adanya.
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
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  );
}

// tombol pil dengan lingkaran berisi panah miring di ujung
function Pill({ href, tone = "brand", children, external = false }) {
  const dot =
    tone === "brand" ? "bg-white text-[#0b0b0c]" : "bg-[#0b0b0c] text-white";
  return (
    <a
      href={href}
      data-magnet
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${tone === "brand" ? BTN_BRAND : BTN_WHITE} kb-magnet`}
    >
      {children}
      <span
        className={`flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45 ${dot}`}
      >
        <Arrow />
      </span>
    </a>
  );
}

// coretan bintang tangan di samping judul (tergambar saat dibuka, lalu berputar pelan)
function Scribble({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <g className="kb-putar">
        <path
          className="kb-coret"
          pathLength="1"
          d="M50 6 L58 38 L90 22 L66 46 L96 60 L62 58 L70 94 L50 66 L30 94 L38 58 L4 60 L34 46 L10 22 L42 38 Z"
        />
        <path
          className="kb-coret"
          pathLength="1"
          d="M52 12 L57 40 L84 26 L64 47 L90 58 L60 56 L66 86 L50 64 L34 86 L40 56 L10 58 L36 47 L16 26 L43 40 Z"
          opacity=".55"
        />
      </g>
    </svg>
  );
}

function Spark({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className={className}
    >
      <path className="kb-coret" pathLength="1" d="M6 8 L16 22" />
      <path
        className="kb-coret"
        pathLength="1"
        d="M18 4 L26 24"
        style={{ animationDelay: "1.1s" }}
      />
      <path
        className="kb-coret"
        pathLength="1"
        d="M30 10 L34 28"
        style={{ animationDelay: "1.3s" }}
      />
    </svg>
  );
}

function Aperture({ className = "size-6" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3l3.5 6M21 9.5l-7 .5M18.5 19.5L15 13.5M7 20.5l3.5-6M3 14.5l7-.5M5.5 4.5L9 10.5" />
    </svg>
  );
}

function Badge({ children }) {
  return <span className={BADGE}>{children}</span>;
}

function Heading({ badge, children, dark = false, aside }) {
  return (
    <div className="mb-10 grid gap-6 md:mb-14 md:grid-cols-[1.1fr_1fr] md:items-end">
      <div className="flex flex-col items-start gap-5">
        {badge && (
          <span
            className={`${BADGE} kb-muncul ${dark ? "!border-white/30 !bg-white/5 !text-white/70" : ""}`}
          >
            {badge}
          </span>
        )}
        <h2 className="kb-muncul font-[family-name:var(--display)] text-3xl font-semibold leading-[1.1] tracking-tight text-balance md:text-[2.5rem]">
          {children}
        </h2>
      </div>
      {aside && (
        <div
          className={`kb-muncul max-w-sm text-sm leading-relaxed md:justify-self-end ${dark ? "text-white/60" : "text-[var(--soft)]"}`}
        >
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
      <span className="kb-hitung" aria-hidden="true" style={{ "--to": c.num }}>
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
      className="kb-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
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
        className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black"
      >
        Tutup
      </button>
    </div>
  );
}

export default function KelabuProfile({
  content,
  assets = {},
  publicPackages = [],
  bookingForm = null,
}) {
  const theme = content?.theme ?? {};
  const s = content?.sections ?? {};
  const hero = s.hero ?? {};
  const about = s.about ?? {};
  const process = s.process ?? {};
  const services = s.services ?? {};
  const contact = s.contact ?? {};

  const color = /^#[0-9a-fA-F]{6}$/.test(theme.primary_color ?? "")
    ? theme.primary_color
    : DEFAULT_COLOR;
  const display = FONT_STACK[theme.font] ?? FONT_STACK.sans;
  const mono = theme.mono !== "color";

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);

  const brands = list(hero.brands).filter((i) => text(i?.name));
  const tags = list(about.tags).filter((i) => text(i?.name));
  const highlights = list(about.highlights).filter((i) => text(i?.value));
  const steps = list(process.items)
    .filter((i) => text(i?.title))
    .slice(0, 4);
  const offers = list(services.items)
    .filter((i) => text(i?.title))
    .slice(0, 6);
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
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
    Boolean(text(about.heading) || text(about.body)) ||
    about.photo ||
    highlights.length > 0;
  const ctaHref = hasBooking
    ? "#paket"
    : wa
      ? `https://wa.me/${wa}`
      : hasContact
        ? "#kontak"
        : "#";
  const ctaExternal = ctaHref.startsWith("http");

  const nav = [
    hasAbout ? ["#tentang", "Tentang"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    offers.length > 0 ? ["#layanan", "Layanan"] : null,
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
  ].filter(Boolean);

  const marquee =
    brands.length > 0 ? [...brands, ...brands, ...brands, ...brands] : [];
  const heroStat = text(hero.stat_value);
  const monoCls = mono ? "kb-m" : "";

  return (
    <main
      className={`relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--ink)] ${mono ? "kb-mono" : ""}`}
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--base": "#f4f4f4",
        "--sand": "#ececec",
        "--ink": "#0b0b0c",
        "--soft": "#6b6b70",
        "--line": "rgb(11 11 12 / 0.06)",
        "--line-hot": "rgb(11 11 12 / 0.2)",
        "--display": display,
        "--hand": HAND,
        colorScheme: "light",
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <KelabuFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="kb-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5 origin-left bg-[var(--brand)]"
      />

      {/* BAR ATAS */}
      <header className={`${WRAP} py-6`}>
        <div className="flex items-center justify-between gap-4">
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
              <p className="truncate font-[family-name:var(--display)] text-2xl font-semibold tracking-tight">
                {studio || title}
              </p>
            )}
          </div>
          <nav className="hidden items-center gap-8 text-xs font-semibold md:flex">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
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
            className={`${BTN_BRAND} kb-magnet !pl-4 !pr-4 !py-2.5 !text-xs`}
          >
            {hasBooking ? "Booking" : "Hubungi"}
          </a>
        </div>
        {nav.length > 0 && (
          <nav className="mt-4 flex gap-5 overflow-x-auto text-xs font-semibold md:hidden">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="shrink-0 py-1 text-[var(--soft)]"
              >
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO */}
      <section data-stage className="relative pb-6 pt-4 md:pt-8">
        <div
          aria-hidden="true"
          className="kb-grid pointer-events-none absolute inset-x-0 top-0 h-[34rem] opacity-60 [mask-image:linear-gradient(180deg,#000,transparent)]"
        />
        <div
          className={`${WRAP} relative grid items-center gap-10 md:grid-cols-[1.15fr_1fr]`}
        >
          <div className="flex flex-col items-start gap-6">
            <div className="kb-masuk">
              <Badge>
                <EText
                  as="span"
                  path="hero.badge"
                  value={hero.badge}
                  label="Label kecil"
                  placeholder="Mis. Selamat datang di Studio Senja"
                  className=""
                />
              </Badge>
            </div>
            <div className="relative">
              <h1 className="font-[family-name:var(--display)] text-[2.7rem] font-semibold uppercase leading-[1.05] tracking-tight break-words md:text-[4rem]">
                <span className="kb-baris block">
                  <span style={{ "--d": ".15s" }}>
                    <EText
                      as="span"
                      path="hero.title"
                      value={hero.title}
                      label="Judul (huruf besar)"
                      placeholder="Mis. Kami abadikan momen terbaikmu"
                      className="block"
                    />
                  </span>
                </span>
              </h1>
              <Scribble className="absolute -right-2 bottom-0 hidden size-20 text-[var(--ink)] md:block lg:-right-6 lg:size-24" />
            </div>
            <div className="kb-masuk max-w-md" style={{ "--d": ".5s" }}>
              <EText
                as="p"
                path="hero.subtitle"
                value={hero.subtitle}
                label="Subjudul"
                placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                className="whitespace-pre-line text-sm leading-relaxed text-[var(--soft)] md:text-base"
              />
            </div>
            <div
              className="kb-masuk relative flex items-center gap-4"
              style={{ "--d": ".65s" }}
            >
              <Pill href={ctaHref} external={ctaExternal}>
                {hasBooking ? "Booking" : "Ayo ngobrol"}
              </Pill>
              <Spark className="size-9 text-[var(--ink)]" />
            </div>
          </div>

          {/* potret di kartu gradien + chip angka + pil label */}
          <div className="relative mx-auto w-full max-w-[28rem] md:max-w-none">
            <div className="kb-potret relative isolate aspect-[5/6] overflow-clip rounded-[2rem] bg-[linear-gradient(180deg,#d9d9db,#6a6a6e_70%,#2a2a2d)]">
              <div className="kb-potret-in absolute inset-0">
                <EImage
                  path="hero.cover"
                  value={hero.cover}
                  assets={assets}
                  alt={title || studio}
                  label="Potret (PNG transparan, tanpa latar)"
                  className="absolute bottom-0 left-1/2 h-[98%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
                  emptyClassName="h-full w-full"
                  wrapperClassName="absolute inset-0"
                />
              </div>
            </div>
            <ESection show={Boolean(heroStat)}>
              <div
                className="kb-pop absolute -left-3 -top-4 z-10 rounded-2xl bg-white px-4 py-3 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.45)] md:-left-8"
                style={{ "--d": "1s" }}
              >
                <p className="text-sm font-semibold leading-tight">
                  <EText
                    as="span"
                    path="hero.stat_value"
                    value={hero.stat_value}
                    label="Angka di chip"
                    placeholder="Mis. 250+"
                    className=""
                  />
                  <br />
                  <span className="font-medium text-[var(--soft)]">
                    <EText
                      as="span"
                      path="hero.stat_label"
                      value={hero.stat_label}
                      label="Keterangan chip"
                      placeholder="Mis. klien puas"
                      className=""
                    />
                  </span>
                </p>
                {faces.length > 0 && (
                  <span className="mt-2 flex -space-x-2" aria-hidden="true">
                    {faces.map((f, i) => (
                      <img
                        key={i}
                        src={assets[f.image]}
                        alt=""
                        loading="lazy"
                        className="size-6 rounded-full border-2 border-white object-cover grayscale"
                      />
                    ))}
                  </span>
                )}
              </div>
            </ESection>
            <ESection show={Boolean(text(hero.tag))}>
              <div
                className="kb-pop absolute inset-x-6 bottom-5 z-10 flex justify-center"
                style={{ "--d": "1.2s" }}
              >
                <span className="rounded-full bg-[#0b0b0c] px-6 py-3 text-center text-sm font-semibold text-white shadow-[0_14px_30px_-14px_rgb(0_0_0/0.7)]">
                  <EText
                    as="span"
                    path="hero.tag"
                    value={hero.tag}
                    label="Pil di bawah potret"
                    placeholder="Mis. Solusi foto untuk momenmu"
                    className=""
                  />
                </span>
              </div>
            </ESection>
          </div>
        </div>

        {/* PITA KLIEN */}
        <EBlock
          path="hero.brands"
          label="Klien dan kolaborasi"
          empty={brands.length === 0}
          emptyText="Tambah nama klien atau kolaborasi yang tampil berjalan di bawah bagian atas."
        >
          {brands.length > 0 && (
            <div className="kb-pita mt-14 overflow-clip py-3 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] md:mt-20">
              <ul
                className="kb-jalan flex w-max items-center"
                aria-label="Klien kami"
              >
                {marquee.map((item, i) => (
                  <li
                    key={i}
                    aria-hidden={i >= brands.length ? "true" : undefined}
                    className="flex items-center gap-10 whitespace-nowrap pr-10 font-[family-name:var(--display)] text-2xl font-bold tracking-tight text-[#2a2a2d] md:gap-14 md:pr-14 md:text-3xl"
                  >
                    {text(item.name)}
                    <span aria-hidden="true" className="text-xl font-normal">
                      +
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </EBlock>
      </section>

      {/* TENTANG */}
      <ESection show={Boolean(hasAbout)}>
        <section
          id="tentang"
          className="scroll-mt-4 bg-[var(--sand)] py-20 md:py-28"
        >
          <div className={WRAP}>
            <div className="grid items-end gap-8 md:grid-cols-[1.4fr_1fr]">
              <div className="flex flex-col items-start gap-5">
                <span className={`${BADGE} kb-muncul`}>Tentang kami</span>
                <h2 className="kb-muncul font-[family-name:var(--display)] text-3xl font-semibold leading-[1.1] tracking-tight text-balance md:text-[2.5rem]">
                  <EText
                    as="span"
                    path="about.heading"
                    value={about.heading}
                    label="Judul tentang"
                    placeholder="Mis. Kenalan dengan tim Studio Senja"
                    className=""
                  />
                </h2>
                <div className="kb-muncul max-w-xl">
                  <EText
                    as="p"
                    path="about.body"
                    value={about.body}
                    label="Tentang kami"
                    placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                    className="whitespace-pre-line text-sm leading-relaxed text-[var(--soft)] md:text-base"
                  />
                </div>
              </div>
              <div className="relative">
                <Spark className="absolute -left-6 -top-8 hidden size-10 text-[var(--ink)] md:block" />
                <div className="kb-muncul aspect-[4/3] overflow-clip rounded-[1.75rem] bg-[#cfcfd2]">
                  <EImage
                    path="about.photo"
                    value={about.photo}
                    assets={assets}
                    alt="Tim kami"
                    label="Foto tim (bagus kalau hitam-putih)"
                    className={`${monoCls} kb-geser size-full scale-[1.12] object-cover`}
                    emptyClassName="h-full w-full"
                  />
                </div>
              </div>
            </div>

            {/* kartu hitam: garis gelombang, angka besar, label melayang, foto kedua */}
            <div className="mt-6 grid gap-4 md:grid-cols-[1.7fr_1fr]">
              <div className="kb-muncul relative isolate min-h-[17rem] overflow-clip rounded-[1.75rem] bg-[#0b0b0c] p-6 text-white md:p-8">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 720 220"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 -z-10 size-full opacity-70"
                >
                  <g
                    className="kb-ombak"
                    fill="none"
                    stroke="#fff"
                    strokeOpacity=".4"
                    strokeWidth="1"
                  >
                    {WAVES.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                    {WAVES.map((d, i) => (
                      <path key={`b${i}`} d={d} transform="translate(360 0)" />
                    ))}
                  </g>
                </svg>
                <EBlock
                  path="about.highlights"
                  label="Angka singkat"
                  empty={highlights.length === 0}
                  emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
                >
                  {highlights.length > 0 && (
                    <div className="flex flex-wrap gap-x-10 gap-y-3">
                      {highlights.slice(0, 3).map((item, i) => (
                        <div key={i}>
                          <p
                            className={`font-[family-name:var(--display)] font-semibold tracking-tight tabular-nums ${i === 0 ? "text-5xl md:text-6xl" : "text-3xl md:text-4xl text-white/80"}`}
                          >
                            <Count value={item.value} />
                          </p>
                          <p className="mt-1 text-sm text-white/70">
                            {text(item.label)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </EBlock>
                <EBlock
                  path="about.tags"
                  label="Label melayang"
                  empty={tags.length === 0}
                  emptyText="Tambah label layanan yang melayang, mis. Wisuda, Prewedding."
                >
                  {tags.length > 0 && (
                    <ul className="mt-8 flex flex-wrap gap-2.5 md:mt-12">
                      {tags.slice(0, 7).map((t, i) => (
                        <li
                          key={i}
                          className="kb-label rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0b0b0c] shadow-[0_10px_20px_-10px_rgb(0_0_0/0.6)]"
                          style={{
                            "--d": `${i * -0.9}s`,
                            rotate: `${[-7, 3, -2, 6, -5, 2, -4][i % 7]}deg`,
                          }}
                        >
                          {text(t.name)}
                        </li>
                      ))}
                    </ul>
                  )}
                </EBlock>
              </div>
              <div className="kb-muncul aspect-[4/3] overflow-clip rounded-[1.75rem] bg-[#cfcfd2] md:aspect-auto">
                <EImage
                  path="about.photo2"
                  value={about.photo2}
                  assets={assets}
                  alt="Kerja bareng"
                  label="Foto kedua (suasana kerja)"
                  className={`${monoCls} kb-geser size-full scale-[1.12] object-cover`}
                  emptyClassName="h-full w-full"
                />
              </div>
            </div>
          </div>
        </section>
      </ESection>

      {/* PROSES: kartu digantung miring, garis putus-putus tergambar saat digulir */}
      <ESection show={steps.length > 0}>
        <section id="proses" className="scroll-mt-4 py-20 md:py-28">
          <div className={WRAP}>
            <div className="flex flex-col items-start gap-5">
              <span className={`${BADGE} kb-muncul`}>Cara kerja</span>
              <h2 className="kb-muncul max-w-md font-[family-name:var(--display)] text-3xl font-semibold leading-[1.1] tracking-tight md:text-[2.5rem]">
                <EText
                  as="span"
                  path="process.heading"
                  value={process.heading}
                  label="Judul proses"
                  placeholder="Mis. Kami tunjukkan cara foto jadi"
                  className=""
                />
              </h2>
            </div>
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <div className="relative mt-10 md:mt-6">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="kb-tarik pointer-events-none absolute inset-0 hidden size-full md:block"
                >
                  <path
                    d="M66 4 C 40 10, 38 20, 30 30 C 24 40, 60 40, 68 52 C 74 62, 40 62, 32 76 C 28 84, 40 92, 58 96"
                    fill="none"
                    stroke="#0b0b0c"
                    strokeOpacity=".45"
                    strokeWidth="1.6"
                    strokeDasharray="7 7"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <ol className="relative grid gap-6 md:grid-cols-2 md:gap-x-12 md:gap-y-0">
                  {steps.map((item, i) => {
                    const p = PIN_SPOTS[i % PIN_SPOTS.length];
                    return (
                      <li
                        key={i}
                        className={`${p.col} ${p.mt} md:max-w-[26rem] ${i % 2 === 0 ? "md:justify-self-end" : "md:justify-self-start"}`}
                      >
                        <div
                          className="kb-ayun"
                          style={{
                            "--r0": `${p.turn * 3}deg`,
                            "--r1": `${p.turn}deg`,
                          }}
                        >
                          <div
                            data-tilt
                            className="kb-gantung kb-tilt relative rounded-[1.75rem] bg-white p-4 shadow-[0_28px_50px_-26px_rgb(0_0_0/0.5)] transition-[rotate] duration-500"
                            style={{ rotate: `${p.turn}deg` }}
                          >
                            <span
                              aria-hidden="true"
                              className="absolute left-1/2 top-3 z-10 size-4 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#8a8a8d,#2a2a2d)] ring-4 ring-[#e9e9ea]"
                            />
                            <div className="rounded-2xl border border-[var(--line-hot)] bg-[#efefef] p-5 pt-9 md:p-6 md:pt-10">
                              <span className="font-[family-name:var(--hand)] text-2xl text-[var(--soft)]">
                                {String(i + 1).padStart(2, "0")}
                              </span>
                              <h3 className="mt-1 font-[family-name:var(--hand)] text-4xl font-semibold leading-none">
                                {text(item.title)}
                              </h3>
                              {text(item.text) && (
                                <p className="mt-3 whitespace-pre-line font-[family-name:var(--hand)] text-xl leading-snug text-[var(--soft)]">
                                  {text(item.text)}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <ESection show={Boolean(text(process.note))}>
                  <p className="kb-muncul mt-8 pl-10 font-[family-name:var(--hand)] text-2xl text-[var(--ink)] md:ml-[28%] md:text-3xl">
                    ↳{" "}
                    <EText
                      as="span"
                      path="process.note"
                      value={process.note}
                      label="Catatan akhir (tulisan tangan)"
                      placeholder="Mis. Foto siap dikirim!"
                      className=""
                    />
                  </p>
                </ESection>
              </div>
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* LAYANAN: bagian hitam, kartu bergaris yang menyala di dekat kursor */}
      <ESection show={offers.length > 0}>
        <section
          id="layanan"
          className="scroll-mt-4 bg-[#050505] py-20 text-white md:py-28"
        >
          <div className={WRAP}>
            <Heading
              badge="Layanan"
              dark
              aside={
                <EText
                  as="p"
                  path="services.intro"
                  value={services.intro}
                  label="Keterangan layanan"
                  placeholder="Mis. Pilih jenis sesi yang paling sesuai dengan momenmu."
                  className="whitespace-pre-line"
                />
              }
            >
              <EText
                as="span"
                path="services.heading"
                value={services.heading}
                label="Judul layanan"
                placeholder="Mis. Foto yang bermakna, bukan sekadar kesan"
                className=""
              />
            </Heading>
            <EBlock
              path="services.items"
              label="Layanan"
              empty={offers.length === 0}
              emptyText="Tambah layanan, mis. Wisuda, Prewedding, Keluarga."
            >
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {offers.map((item, i) => (
                  <li key={i} className="kb-muncul">
                    <div
                      data-tilt
                      className="kb-tilt relative isolate h-full overflow-clip rounded-3xl border border-white/20 bg-[#0d0d0e] p-6 transition-colors duration-300 hover:border-white/45"
                    >
                      <span
                        aria-hidden="true"
                        className="kb-glow pointer-events-none absolute inset-0 -z-0"
                      />
                      <span className="relative flex size-11 items-center justify-center rounded-xl border border-white/25 text-white/90">
                        <Aperture />
                      </span>
                      <h3 className="relative mt-10 text-base font-semibold">
                        {text(item.title)}
                      </h3>
                      {text(item.text) && (
                        <p className="relative mt-2 whitespace-pre-line text-xs leading-relaxed text-white/55">
                          {text(item.text)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </section>
      </ESection>

      {/* KARYA: kartu putih bergeser mendatar */}
      <ESection show={gallery.length > 0}>
        <section
          id="karya"
          className="scroll-mt-4 bg-[var(--sand)] py-20 md:py-28"
        >
          <div className={WRAP}>
            <Heading
              badge="Portofolio"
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
                placeholder="Mis. Lihat proyek terbaik kami"
                className=""
              />
            </Heading>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 md:-mx-10 md:px-10">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className="kb-muncul w-[74%] shrink-0 snap-start md:w-[30%]"
                  >
                    <div className="kb-hov group rounded-3xl bg-white p-3 shadow-[0_20px_40px_-30px_rgb(0_0_0/0.45)] transition-transform duration-300 hover:-translate-y-1.5">
                      <div className="flex items-start justify-between gap-3 px-2 pb-3 pt-1 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {text(item.caption) || `Karya ${i + 1}`}
                          </p>
                          {text(item.category) && (
                            <p className="mt-0.5 text-[var(--soft)]">
                              {text(item.category)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          popoverTarget={`kelabu-foto-${i}`}
                          aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                          className="flex size-8 shrink-0 cursor-zoom-in items-center justify-center rounded-full bg-[#0b0b0c] text-white transition-transform duration-300 group-hover:rotate-45"
                        >
                          <Arrow className="size-3.5" />
                        </button>
                      </div>
                      <div className="aspect-[4/3] overflow-clip rounded-2xl bg-[#e6e6e8]">
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className={`${monoCls} size-full object-cover transition-transform duration-700 group-hover:scale-105`}
                        />
                      </div>
                    </div>
                    <Lightbox
                      id={`kelabu-foto-${i}`}
                      src={assets[item.image]}
                      caption={text(item.caption)}
                    />
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </section>
      </ESection>

      <div className="flex flex-col gap-24 py-24 md:gap-36 md:py-32">
        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <div className={WRAP}>
            <Heading badge="Ulasan">Kata klien kami</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="flex snap-x snap-mandatory overflow-x-auto">
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className="kb-muncul grid w-full shrink-0 snap-center items-center gap-8 md:grid-cols-[18rem_1fr] md:gap-14"
                  >
                    <div className="mx-auto aspect-[4/5] w-48 overflow-clip rounded-[50%] bg-[#cfcfd2] md:w-full">
                      {item.photo && assets[item.photo] ? (
                        <img
                          src={assets[item.photo]}
                          alt={text(item.name)}
                          loading="lazy"
                          className={`${monoCls} size-full object-cover`}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex size-full items-center justify-center font-[family-name:var(--display)] text-7xl font-semibold text-white/80"
                        >
                          {text(item.name).slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <figure className="flex flex-col gap-6">
                      <span
                        aria-hidden="true"
                        className="font-[family-name:var(--display)] text-6xl font-bold leading-none"
                      >
                        “
                      </span>
                      <blockquote className="whitespace-pre-line text-lg leading-relaxed md:text-xl">
                        {text(item.quote)}
                      </blockquote>
                      <figcaption className="text-sm">
                        <p className="font-semibold">{text(item.name)}</p>
                        {text(item.role) && (
                          <p className="text-[var(--soft)]">
                            {text(item.role)}
                          </p>
                        )}
                      </figcaption>
                      <p aria-hidden="true" className="flex gap-1.5">
                        {testimonials.map((_, d) => (
                          <span
                            key={d}
                            className={`size-1.5 rounded-full ${d === i ? "bg-[var(--ink)]" : "bg-[#c4c4c7]"}`}
                          />
                        ))}
                      </p>
                    </figure>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <div id="paket" className={`${WRAP} scroll-mt-24`}>
            <Heading badge={bookingForm ? "Booking" : "Paket"}>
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

        {/* KONTAK: kartu hitam bergelombang + peta */}
        <ESection show={hasContact}>
          <div id="kontak" className={`${WRAP} scroll-mt-24`}>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div className="kb-muncul relative isolate overflow-clip rounded-[2rem] bg-[#0b0b0c] p-8 text-white md:p-14">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 720 220"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 -z-10 size-full opacity-60"
                >
                  <g
                    className="kb-ombak"
                    fill="none"
                    stroke="#fff"
                    strokeOpacity=".35"
                    strokeWidth="1"
                  >
                    {WAVES.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                    {WAVES.map((d, i) => (
                      <path key={`b${i}`} d={d} transform="translate(360 0)" />
                    ))}
                  </g>
                </svg>
                <div
                  className={`grid gap-10 ${mapSrc ? "lg:grid-cols-[1fr_1.2fr]" : "text-center"}`}
                >
                  <div
                    className={`flex min-w-0 flex-col gap-5 ${mapSrc ? "items-start" : "items-center"}`}
                  >
                    <h2 className="font-[family-name:var(--display)] text-3xl font-semibold leading-[1.1] tracking-tight text-balance md:text-5xl">
                      Yuk mulai proyek fotomu
                    </h2>
                    <p className="max-w-sm text-sm text-white/70">
                      Mau lihat bagaimana momenmu jadi karya yang unik? Kirim
                      pesan ke kami.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {wa && (
                        <Pill
                          href={`https://wa.me/${wa}`}
                          tone="white"
                          external
                        >
                          Kirim pesan
                        </Pill>
                      )}
                      {instagram && (
                        <Pill href={instagram} tone="white" external>
                          Instagram
                        </Pill>
                      )}
                    </div>
                    {email && (
                      <a
                        href={`mailto:${email}`}
                        className="break-all text-sm font-semibold underline decoration-white/40 underline-offset-8 hover:decoration-white"
                      >
                        {email}
                      </a>
                    )}
                    {address && (
                      <p className="max-w-xs whitespace-pre-line text-sm leading-relaxed text-white/60">
                        {address}
                      </p>
                    )}
                    {mapLink && (
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold underline underline-offset-4"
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
                      className="aspect-[4/3] w-full rounded-2xl border-0 [filter:grayscale(1)_invert(.92)_contrast(.9)] transition-[filter] duration-500 hover:[filter:none]"
                    />
                  )}
                </div>
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer
          className={`${WRAP} grid gap-10 border-t border-[var(--line-hot)] pt-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]`}
        >
          <div className="max-w-xs">
            <p className="font-[family-name:var(--display)] text-2xl font-semibold tracking-tight">
              {studio || title}
            </p>
            <EText
              as="p"
              path="hero.footer_text"
              value={hero.footer_text}
              label="Teks footer"
              placeholder="Mis. Studio foto yang merayakan momen-momenmu."
              className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[var(--soft)]"
            />
          </div>
          <ul className="flex flex-col gap-2 text-xs">
            <li className="mb-1 font-semibold">Navigasi</li>
            {nav.map(([href, label]) => (
              <li key={href}>
                <a
                  href={href}
                  className="text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-2 text-xs">
            <li className="mb-1 font-semibold">Sosial</li>
            {instagram && (
              <li>
                <a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
                >
                  Instagram
                </a>
              </li>
            )}
            {wa && (
              <li>
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
                >
                  WhatsApp
                </a>
              </li>
            )}
          </ul>
          <ul className="flex flex-col gap-2 text-xs">
            <li className="mb-1 font-semibold">Kontak</li>
            {email && (
              <li>
                <a
                  href={`mailto:${email}`}
                  className="break-all text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
                >
                  {email}
                </a>
              </li>
            )}
            {mapLink && (
              <li>
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--soft)] transition-colors hover:text-[var(--ink)]"
                >
                  Peta lokasi
                </a>
              </li>
            )}
          </ul>
          <p className="border-t border-[var(--line-hot)] pt-5 text-[0.7rem] text-[var(--soft)] md:col-span-4">
            © {new Date().getFullYear()} {studio || title}. Semua hak
            dilindungi.
          </p>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
KelabuProfile.inlineEditable = true;
