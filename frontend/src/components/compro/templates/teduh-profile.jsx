// Taruh di components/compro/templates/teduh-profile.jsx (bersama teduh-fx.jsx di folder yang sama)
// Template PRO dengan key "teduh". Komponen server; efek mouse ada di komponen klien kecil TeduhFx.
// Gaya hangat dan menenangkan: hero gradien cokelat-emas dengan foto, kartu kaca "mood" yang bisa dipilih (tanpa JS),
// foto miring berjajar melengkung di atas cincin garis yang berputar, angka berhitung naik, langkah dengan garis yang terisi saat digulir.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import TeduhFx from "./components/teduh-fx.jsx";

const FONT_STACK = {
  sans: {
    display:
      "'Inter Tight', 'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    body: "'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  serif: {
    display:
      "'Fraunces', 'Lora', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
    body: "'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
};
const MONO =
  "'JetBrains Mono', 'DM Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const DEFAULT_COLOR = "#7a3412";

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// hitam atau putih, mana yang lebih terbaca di atas warna tertentu (kontras WCAG)
function inkOn(hex) {
  const l = luminance(hex);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

/* ---------- GAYA DASAR ---------- */

const WRAP = "mx-auto w-full max-w-[78rem] px-4 md:px-8";
const PILL_BADGE =
  "inline-flex items-center gap-2 rounded-lg border border-current/25 px-3 py-1.5 text-[0.7rem] uppercase tracking-wide [font-family:var(--mono)]";
const BTN =
  "tv-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-full py-1.5 pl-5 pr-1.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_CREAM = `${BTN} bg-[#fdf3dc] text-[var(--deep)]`;
const BTN_GLASS = `${BTN} border border-white/30 bg-white/10 text-white backdrop-blur-md`;
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)]`;
const BTN_SAND = `${BTN} bg-[#fbe8c4] text-[var(--deep)]`;
const FIELD =
  "rounded-2xl border border-[var(--line)] bg-white px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_22%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-medium tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-[1.75rem] border border-[var(--line)] bg-white p-7 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice:
    "font-[family-name:var(--display)] text-4xl font-medium tracking-tight",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN_SAND} !pr-5 w-full justify-center cursor-pointer`,
  label: "text-sm font-semibold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-600",
  hint: "text-[var(--soft)]",
  packageCard: "rounded-2xl border border-[var(--brand)] text-[var(--ink)]",
  alert: "rounded-2xl bg-red-500/15 text-red-600",
  button: `${BTN_BRAND} !pr-5 justify-center cursor-pointer`,
  success: "rounded-2xl border border-[var(--line)] bg-white text-[var(--ink)]",
};

// cincin garis: 180 tick, tiap ke-5 lebih panjang
const TICKS = Array.from({ length: 180 }, (_, i) => {
  const a = (i / 180) * Math.PI * 2;
  const r2 = 472;
  const r1 = i % 5 === 0 ? 446 : 458;
  return [
    500 + r1 * Math.cos(a),
    660 + r1 * Math.sin(a),
    500 + r2 * Math.cos(a),
    660 + r2 * Math.sin(a),
  ].map((n) => n.toFixed(1));
});

// letak foto di busur: sudut, posisi (persen), kemiringan
function arcSpots(n) {
  const span = n >= 7 ? 198 : Math.max(0, 33 * (n - 1));
  return Array.from({ length: n }, (_, i) => {
    const deg = n === 1 ? 90 : 90 + span / 2 - (span * i) / (n - 1);
    const a = (deg * Math.PI) / 180;
    return {
      left: ((500 + 520 * Math.cos(a)) / 10).toFixed(2),
      top: (((660 - 520 * Math.sin(a)) / 660) * 100).toFixed(2),
      turn: ((90 - deg) * -0.2).toFixed(1),
    };
  });
}

const MOTION_CSS = `
.tv-foto:popover-open { display: grid; }
.tv-foto::backdrop { background: rgb(30 12 4 / .92); backdrop-filter: blur(10px); }
.tv-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .35) 50%, transparent 65%); translate: -120% 0; }
.tv-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.tv-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.tv-moods input:checked + label { background: #fdf3dc; color: var(--deep); border-color: transparent; }
.tv-r { display: none; }
.tv-isi { display: grid; grid-template-rows: 1fr; }
@media (prefers-reduced-motion: no-preference) {
  .tv-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  .tv-naik { animation: tv-naik 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .tv-foto-hero { animation: tv-foto 1.6s cubic-bezier(.2,.8,.2,1) .1s both; }
  .tv-foto-in { transform: translate3d(calc(var(--mx, 0) * -20px), calc(var(--my, 0) * -12px), 0) scale(1.05); transition: transform .8s cubic-bezier(.2,.8,.2,1); }
  .tv-cahaya { animation: tv-cahaya 14s ease-in-out infinite alternate; }
  .tv-kaca { animation: tv-kaca 1s cubic-bezier(.2,.8,.2,1) 1s both; }
  .tv-kaca-in { animation: tv-apung 6s ease-in-out 2.2s infinite alternate; }
  .tv-cincin { animation: tv-putar 160s linear infinite; transform-origin: 500px 660px; }
  .tv-apung { animation: tv-apung 7s ease-in-out infinite alternate; animation-delay: var(--d, 0s); }
  .tv-titik { animation: tv-denyut 2.4s ease-out infinite; }
  @supports (animation-timeline: view()) {
    .tv-muncul { animation: tv-naik linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .tv-busur { animation: tv-busur linear both; animation-timeline: view(); animation-range: entry 0% entry 80%; }
    .tv-geser { animation: tv-geser linear both; animation-timeline: view(); }
    .tv-hitung { --n: var(--to); animation: tv-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: tv var(--n); }
    .tv-hitung > b { display: none; }
    .tv-hitung::before { content: counter(tv); }
    .tv-garis { animation: tv-garis linear both; animation-timeline: view(); animation-range: entry 30% cover 70%; transform-origin: top; }
    .tv-bar { animation: tv-bar linear both; animation-timeline: scroll(root); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes tv-naik { from { opacity: 0; translate: 0 34px; } }
@keyframes tv-foto { from { opacity: 0; scale: 1.08; } }
@keyframes tv-cahaya { to { translate: 6% -4%; scale: 1.15; } }
@keyframes tv-kaca { from { opacity: 0; translate: 0 36px; scale: .97; } }
@keyframes tv-apung { to { translate: 0 -8px; } }
@keyframes tv-putar { to { rotate: 360deg; } }
@keyframes tv-denyut { 0% { box-shadow: 0 0 0 0 rgb(253 243 220 / .6); } 80%, 100% { box-shadow: 0 0 0 9px rgb(253 243 220 / 0); } }
@keyframes tv-busur { from { opacity: 0; scale: .6; translate: calc((50 - var(--l)) * 1%) 18%; } }
@keyframes tv-geser { from { translate: 0 -6%; } to { translate: 0 6%; } }
@keyframes tv-hitung { from { --n: 0; } }
@keyframes tv-garis { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes tv-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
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

function Chevrons({ className = "size-4" }) {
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
      <path d="M3.5 4l4 4-4 4M8.5 4l4 4-4 4" />
    </svg>
  );
}

// tombol pil dengan lingkaran gelap berisi panah di ujung
function Pill({ href, tone, children, external = false, magnet = true }) {
  const cls = {
    cream: BTN_CREAM,
    glass: BTN_GLASS,
    brand: BTN_BRAND,
    sand: BTN_SAND,
  }[tone];
  const dot =
    tone === "glass"
      ? "bg-white/20 text-white"
      : tone === "brand"
        ? "bg-black/25 text-white"
        : "bg-[var(--deep)] text-[#fdf3dc]";
  return (
    <a
      href={href}
      {...(magnet ? { "data-magnet": true } : {})}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${cls} ${magnet ? "tv-magnet" : ""}`}
    >
      {children}
      <span
        className={`flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${dot}`}
      >
        <Chevrons className="size-4" />
      </span>
    </a>
  );
}

function Badge({ children, className = "" }) {
  return (
    <span className={`${PILL_BADGE} ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        className="size-3.5"
      >
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 5v3.5l2 1.2" strokeLinecap="round" />
      </svg>
      {children}
    </span>
  );
}

function Heading({ badge, children, light = false }) {
  return (
    <div className="mb-12 flex flex-col items-start gap-5 md:mb-16">
      <Badge
        className={`tv-muncul ${light ? "text-white" : "text-[var(--ink)]"}`}
      >
        {badge}
      </Badge>
      <h2 className="tv-muncul max-w-2xl font-[family-name:var(--display)] text-4xl font-medium leading-[1.05] tracking-tight text-balance md:text-6xl">
        {children}
      </h2>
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
      <span className="tv-hitung" aria-hidden="true" style={{ "--to": c.num }}>
        <b className="font-[inherit] font-normal">{c.num}</b>
      </span>
      <span aria-hidden="true">{c.post}</span>
    </span>
  );
}

export default function TeduhProfile({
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
  const fonts = FONT_STACK[theme.font] ?? FONT_STACK.sans;

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);
  const promo = text(hero.promo);

  const features = list(hero.features).filter((i) => text(i?.title));
  const moods = list(hero.moods).filter((i) => text(i?.label));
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
    Boolean(text(about.body) || text(about.heading)) || highlights.length > 0;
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
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  const arc = gallery.slice(0, 7);
  const spots = arcSpots(arc.length);

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--cream)] text-[var(--ink)]"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--deep": `color-mix(in srgb, ${color} 55%, #1a0a02)`,
        "--glow": `color-mix(in srgb, ${color} 45%, #ffb45e)`,
        "--cream": "#fdfaf1",
        "--sand": "#f7efdd",
        "--ink": "#1b120c",
        "--soft": "#6c5d51",
        "--line": "rgb(60 30 10 / 0.14)",
        "--display": fonts.display,
        "--mono": MONO,
        colorScheme: "light",
        fontFamily: fonts.body,
      }}
    >
      <style>{MOTION_CSS}</style>
      {moods.length > 0 && (
        <style>
          {moods
            .map(
              (_, i) =>
                `.tv-moods:has(#tv-m${i}:checked) .tv-r${i}{display:block}`,
            )
            .join("")}
        </style>
      )}
      <TeduhFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="tv-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5 origin-left bg-[var(--brand)]"
      />

      {/* PENGUMUMAN */}
      <ESection show={Boolean(promo)}>
        <div className="border-b border-[var(--line)] bg-white px-4 py-2 text-center text-xs font-medium">
          <EText
            as="span"
            path="hero.promo"
            value={hero.promo}
            label="Pengumuman (bar paling atas)"
            placeholder="Mis. Diskon 20% untuk booking bulan ini"
            className=""
          />
          {hasBooking && (
            <a
              href="#paket"
              className="ml-3 inline-flex items-center gap-1 font-semibold underline underline-offset-4"
            >
              Booking sekarang <Chevrons className="size-3" />
            </a>
          )}
        </div>
      </ESection>

      {/* HERO: gradien hangat, foto di kanan memudar ke kiri, kartu kaca di pojok */}
      <section className="px-2 pt-2 md:px-4 md:pt-4">
        <div
          data-stage
          className="relative isolate overflow-clip rounded-[1.75rem] bg-[var(--deep)] text-[#fdf3dc] md:rounded-[2.25rem]"
        >
          <div
            aria-hidden="true"
            className="tv-cahaya absolute -right-[10%] -top-[30%] -z-10 size-[70rem] max-w-none rounded-full opacity-90 [background:radial-gradient(closest-side,var(--glow),transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 [background:linear-gradient(100deg,var(--deep)_20%,transparent_70%)]"
          />

          {/* foto: memudar ke kiri dan ke bawah */}
          <div className="tv-foto-hero absolute inset-y-0 right-0 -z-[5] w-full md:w-[62%] [mask-image:linear-gradient(90deg,transparent,#000_38%)] max-md:opacity-55 max-md:[mask-image:none]">
            <div className="tv-foto-in absolute inset-0">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title || studio}
                label="Foto sampul (orang menghadap ke kiri paling cocok)"
                className="size-full object-cover object-[70%_30%]"
                emptyClassName="h-full w-full"
              />
            </div>
          </div>

          <header className="flex items-center justify-between gap-4 px-5 py-5 md:px-9">
            <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
              {nav.slice(0, 3).map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="opacity-90 transition-opacity hover:opacity-100"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="flex min-w-0 items-center gap-2.5 md:absolute md:left-1/2 md:-translate-x-1/2">
              <EImage
                path="theme.logo"
                value={theme.logo}
                assets={assets}
                alt="Logo"
                label="Logo (PNG transparan, putih lebih bagus)"
                className="h-7 w-auto object-contain"
                emptyClassName="h-7 w-20"
              />
              {!logo && (
                <p className="truncate font-[family-name:var(--display)] text-xl font-medium tracking-tight">
                  {studio || title}
                </p>
              )}
            </div>
            <Pill href={ctaHref} tone="cream" external={ctaExternal}>
              {hasBooking ? "Booking" : "Hubungi"}
            </Pill>
          </header>

          <div className="relative grid min-h-[34rem] content-between gap-12 px-5 pb-6 pt-10 md:min-h-[40rem] md:px-9 md:pb-8 md:pt-16">
            <div className="flex max-w-xl flex-col items-start gap-6">
              <div className="tv-naik" style={{ "--d": ".15s" }}>
                <span className={`${PILL_BADGE} bg-black/15 backdrop-blur-sm`}>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    className="size-3.5"
                  >
                    <circle cx="8" cy="8" r="5.5" />
                    <path d="M8 5v3.5l2 1.2" strokeLinecap="round" />
                  </svg>
                  <EText
                    as="span"
                    path="hero.badge"
                    value={hero.badge}
                    label="Label kecil"
                    placeholder="Mis. Fotografi keluarga dan wisuda"
                    className=""
                  />
                </span>
              </div>
              <h1
                className="tv-naik font-[family-name:var(--display)] text-[2.9rem] font-medium leading-[1.02] tracking-tight text-balance break-words md:text-[4.4rem]"
                style={{ "--d": ".3s" }}
              >
                <EText
                  as="span"
                  path="hero.title"
                  value={hero.title}
                  label="Judul"
                  placeholder="Mis. Foto yang bikin kamu ingat rasanya"
                  className=""
                />
              </h1>
              <div className="tv-naik max-w-md" style={{ "--d": ".45s" }}>
                <EText
                  as="p"
                  path="hero.subtitle"
                  value={hero.subtitle}
                  label="Subjudul"
                  placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                  className="whitespace-pre-line text-base leading-relaxed text-[#fdf3dc]/80 md:text-lg"
                />
              </div>
              <div
                className="tv-naik flex flex-wrap gap-3"
                style={{ "--d": ".6s" }}
              >
                {hasBooking && (
                  <Pill href="#paket" tone="cream">
                    Booking sesi pertama
                  </Pill>
                )}
                {gallery.length > 0 && (
                  <Pill href="#karya" tone="glass">
                    Lihat karya
                  </Pill>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <EBlock
                path="hero.features"
                label="Poin keunggulan"
                empty={features.length === 0}
                emptyText="Tambah 3 poin singkat, mis. Tepat waktu, Hasil cepat, Fleksibel."
              >
                {features.length > 0 && (
                  <ul className="grid gap-2.5 sm:grid-cols-3 md:max-w-[34rem]">
                    {features.map((item, i) => (
                      <li
                        key={i}
                        className="tv-kaca rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md"
                        style={{ animationDelay: `${0.9 + i * 0.12}s` }}
                      >
                        <p className="flex items-center gap-2 text-xs font-semibold">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            className="size-3.5 shrink-0"
                          >
                            <circle cx="8" cy="8" r="5.5" />
                            <path
                              d="M5.8 8.2l1.6 1.6 2.8-3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          {text(item.title)}
                        </p>
                        {text(item.text) && (
                          <p className="mt-1 text-[0.7rem] leading-snug text-[#fdf3dc]/70">
                            {text(item.text)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </EBlock>

              {/* kartu kaca: pilih mood, balasan muncul (murni CSS) */}
              <EBlock
                path="hero.moods"
                label="Pilihan mood"
                empty={moods.length === 0}
                emptyText="Tambah pilihan mood, mis. Tenang, Lelah, Bahagia, beserta balasannya."
              >
                {moods.length > 0 && (
                  <div
                    className="tv-kaca w-full md:w-[21rem] md:shrink-0"
                    style={{ animationDelay: "1.1s" }}
                  >
                    <div className="tv-kaca-in tv-moods rounded-2xl border border-white/25 bg-black/20 p-4 backdrop-blur-xl [-webkit-backdrop-filter:blur(20px)]">
                      <p className="mb-3 text-sm font-medium">
                        {text(hero.mood_title) || "Hari ini rasanya gimana?"}
                      </p>
                      <div
                        role="radiogroup"
                        aria-label="Pilih mood"
                        className="flex flex-wrap gap-1.5"
                      >
                        {moods.map((m, i) => (
                          <span key={i} className="contents">
                            <input
                              id={`tv-m${i}`}
                              type="radio"
                              name="tv-mood"
                              className="peer sr-only"
                              defaultChecked={i === 0}
                            />
                            <label
                              htmlFor={`tv-m${i}`}
                              className="cursor-pointer rounded-md border border-white/25 px-2.5 py-1 text-xs transition-colors hover:bg-white/15 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-white"
                            >
                              + {text(m.label)}
                            </label>
                          </span>
                        ))}
                      </div>
                      <div
                        className="mt-3 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs italic leading-relaxed"
                        aria-live="polite"
                      >
                        {moods.map((m, i) => (
                          <p key={i} className={`tv-r tv-r${i}`}>
                            “{text(m.reply) || text(m.label)}”
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </EBlock>
            </div>
          </div>
        </div>
      </section>

      {/* TENTANG: foto miring berjajar di busur, cincin garis berputar */}
      <ESection show={hasAbout}>
        <section
          id="tentang"
          className="scroll-mt-4 overflow-clip pt-16 md:pt-24"
        >
          <div className={WRAP}>
            {arc.length > 0 && (
              <div className="relative mx-auto aspect-[1000/660] w-full max-w-[72rem] overflow-clip [mask-image:linear-gradient(180deg,#000_78%,transparent)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 1000 660"
                  className="absolute inset-0 size-full"
                >
                  <g
                    className="tv-cincin"
                    stroke="var(--brand)"
                    strokeOpacity=".4"
                    strokeWidth="1.5"
                  >
                    {TICKS.map((t, i) => (
                      <line key={i} x1={t[0]} y1={t[1]} x2={t[2]} y2={t[3]} />
                    ))}
                  </g>
                </svg>
                {arc.map((item, i) => (
                  <div
                    key={`${item.image}-${i}`}
                    className="absolute w-[17%] -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${spots[i].left}%`,
                      top: `${spots[i].top}%`,
                    }}
                  >
                    <div className="tv-busur" style={{ "--l": spots[i].left }}>
                      <div
                        className="tv-apung"
                        style={{ "--d": `${i * -1.3}s` }}
                      >
                        <button
                          type="button"
                          popoverTarget={`teduh-foto-${i}`}
                          data-tilt
                          aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                          className="tv-tilt block w-full cursor-zoom-in overflow-clip rounded-[14%] shadow-[0_24px_50px_-24px_rgb(60_30_10/0.55)] transition-transform duration-500 hover:scale-105"
                          style={{ rotate: `${spots[i].turn}deg` }}
                        >
                          <img
                            src={assets[item.image]}
                            alt={text(item.caption)}
                            loading="lazy"
                            className="tv-geser aspect-[4/5] w-full scale-[1.15] object-cover"
                          />
                        </button>
                      </div>
                    </div>
                    <div
                      id={`teduh-foto-${i}`}
                      popover="auto"
                      className="tv-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="max-h-[78svh] w-auto max-w-full rounded-3xl"
                      />
                      <p className="text-center text-sm">
                        {text(item.caption)}
                      </p>
                      <button
                        type="button"
                        popoverTarget={`teduh-foto-${i}`}
                        popoverTargetAction="hide"
                        className="cursor-pointer rounded-full bg-[#fdf3dc] px-6 py-2.5 text-sm font-semibold text-[var(--deep)]"
                      >
                        Tutup
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div
              className={`relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-5 text-center ${arc.length > 0 ? "-mt-[6%] md:-mt-[2%]" : ""}`}
            >
              <Badge className="tv-muncul">Tentang kami</Badge>
              <h2 className="tv-muncul font-[family-name:var(--display)] text-4xl font-medium leading-[1.08] tracking-tight text-balance md:text-6xl">
                <EText
                  as="span"
                  path="about.heading"
                  value={about.heading}
                  label="Judul tentang"
                  placeholder="Mis. Membantu kamu menemukan momen yang tenang"
                  className=""
                />
              </h2>
              <div className="tv-muncul">
                <EText
                  as="p"
                  path="about.body"
                  value={about.body}
                  label="Tentang kami"
                  placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                  className="whitespace-pre-line leading-relaxed text-[var(--soft)] md:text-lg"
                />
              </div>
              {(hasBooking || wa) && (
                <div className="tv-muncul pt-2">
                  <Pill
                    href={hasBooking ? "#paket" : `https://wa.me/${wa}`}
                    tone="sand"
                    external={!hasBooking}
                  >
                    Mulai sekarang
                  </Pill>
                </div>
              )}
            </div>

            <EBlock
              path="about.highlights"
              label="Angka singkat"
              empty={highlights.length === 0}
              emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
            >
              {highlights.length > 0 && (
                <dl
                  className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-y-8 md:mt-20 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                  style={{ "--n": Math.min(highlights.length, 4) }}
                >
                  {highlights.slice(0, 4).map((item, i) => (
                    <div
                      key={i}
                      className={`tv-muncul px-4 text-center ${i > 0 ? "md:border-l md:border-[var(--line)]" : ""} ${i === 2 ? "max-md:border-t-0" : ""}`}
                    >
                      <dt className="font-[family-name:var(--display)] text-4xl font-medium tracking-tight tabular-nums md:text-5xl">
                        <Count value={item.value} />
                      </dt>
                      <dd className="mt-2 text-sm text-[var(--soft)]">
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

      <div className="flex flex-col gap-24 py-24 md:gap-40 md:py-36">
        {/* KARYA */}
        <ESection show={gallery.length > arc.length}>
          <div id="karya" className={`${WRAP} scroll-mt-24`}>
            <Heading badge="Karya">Cerita lain dari sesi kami</Heading>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
                {gallery.slice(arc.length).map((item, j) => {
                  const i = arc.length + j;
                  return (
                    <li
                      key={`${item.image}-${i}`}
                      className="tv-muncul w-[70%] shrink-0 snap-center md:w-[28%]"
                    >
                      <button
                        type="button"
                        popoverTarget={`teduh-foto-${i}`}
                        aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                        className="group relative block w-full cursor-zoom-in overflow-clip rounded-[1.75rem] text-left"
                      >
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        {text(item.caption) && (
                          <span className="absolute inset-x-3 bottom-3 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold backdrop-blur-md">
                            {text(item.caption)}
                          </span>
                        )}
                      </button>
                      <div
                        id={`teduh-foto-${i}`}
                        popover="auto"
                        className="tv-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
                      >
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="max-h-[78svh] w-auto max-w-full rounded-3xl"
                        />
                        <p className="text-center text-sm">
                          {text(item.caption)}
                        </p>
                        <button
                          type="button"
                          popoverTarget={`teduh-foto-${i}`}
                          popoverTargetAction="hide"
                          className="cursor-pointer rounded-full bg-[#fdf3dc] px-6 py-2.5 text-sm font-semibold text-[var(--deep)]"
                        >
                          Tutup
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PROSES: garis kiri terisi saat digulir */}
        <ESection show={steps.length > 0}>
          <div
            id="proses"
            className="scroll-mt-4 bg-[var(--sand)] py-20 md:py-28"
          >
            <div className={`${WRAP} grid gap-12 lg:grid-cols-[1fr_1.1fr]`}>
              <div className="lg:sticky lg:top-10 lg:self-start">
                <Heading badge="Cara kerja">
                  Dari booking sampai foto jadi
                </Heading>
              </div>
              <EBlock
                path="process.items"
                label="Cara kerja"
                empty={steps.length === 0}
                emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
              >
                <ol className="relative flex flex-col gap-4 pl-10 md:pl-14">
                  <span
                    aria-hidden="true"
                    className="absolute bottom-6 left-[1.05rem] top-6 w-px bg-[var(--line)] md:left-[1.55rem]"
                  />
                  <span
                    aria-hidden="true"
                    className="tv-garis absolute bottom-6 left-[1.05rem] top-6 w-px bg-[var(--brand)] md:left-[1.55rem]"
                  />
                  {steps.map((item, i) => (
                    <li key={i} className="tv-muncul relative">
                      <span className="absolute -left-10 top-6 flex size-[2.1rem] items-center justify-center rounded-full border-4 border-[var(--sand)] bg-[var(--brand)] text-xs font-bold text-[var(--on-brand)] md:-left-14 md:size-[3.1rem] md:text-base">
                        {i + 1}
                      </span>
                      <div
                        data-tilt
                        className="tv-tilt rounded-[1.75rem] bg-white p-6 shadow-[0_18px_40px_-28px_rgb(60_30_10/0.5)] md:p-8"
                      >
                        <h3 className="font-[family-name:var(--display)] text-2xl font-medium tracking-tight md:text-3xl">
                          {text(item.title)}
                        </h3>
                        {text(item.text) && (
                          <p className="mt-3 whitespace-pre-line leading-relaxed text-[var(--soft)]">
                            {text(item.text)}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </EBlock>
            </div>
          </div>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <div className={WRAP}>
            <Heading badge="Testimoni">Kata mereka</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="grid gap-4 md:grid-cols-3">
                {testimonials.map((item, i) => (
                  <li key={i} className="tv-muncul">
                    <figure
                      data-tilt
                      className={`tv-tilt flex h-full flex-col justify-between gap-10 rounded-[1.75rem] p-7 md:p-8 ${i === 0 ? "bg-[var(--deep)] text-[#fdf3dc]" : "bg-[var(--sand)]"}`}
                    >
                      <div>
                        <p
                          aria-hidden="true"
                          className="mb-4 text-lg tracking-[0.3em] text-[#f0a64a]"
                        >
                          ★★★★★
                        </p>
                        <blockquote className="whitespace-pre-line font-[family-name:var(--display)] text-xl leading-snug tracking-tight md:text-2xl">
                          “{text(item.quote)}”
                        </blockquote>
                      </div>
                      <figcaption className="flex items-center gap-3 text-sm font-semibold">
                        <span
                          aria-hidden="true"
                          className="flex size-9 items-center justify-center rounded-full bg-current/15 text-xs"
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

        {/* KONTAK + PETA */}
        <ESection show={hasContact}>
          <div id="kontak" className={`${WRAP} scroll-mt-24`}>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`tv-muncul relative isolate overflow-clip rounded-[2rem] bg-[var(--deep)] p-7 text-[#fdf3dc] md:p-12 ${mapSrc ? "grid gap-10 lg:grid-cols-[1fr_1.3fr]" : ""}`}
              >
                <div
                  aria-hidden="true"
                  className="absolute -left-20 -top-32 -z-10 size-[34rem] rounded-full opacity-70 [background:radial-gradient(closest-side,var(--glow),transparent_70%)]"
                />
                <div className="flex min-w-0 flex-col items-start gap-6">
                  <Badge className="text-[#fdf3dc]">Kontak</Badge>
                  <h2 className="font-[family-name:var(--display)] text-4xl font-medium leading-[1.05] tracking-tight text-balance md:text-5xl">
                    Datang atau hubungi kami
                  </h2>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-lg font-semibold underline decoration-white/40 underline-offset-8 transition-colors hover:decoration-white"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line leading-relaxed text-[#fdf3dc]/75">
                      {address}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <Pill href={`https://wa.me/${wa}`} tone="cream" external>
                        WhatsApp
                      </Pill>
                    )}
                    {instagram && (
                      <Pill href={instagram} tone="glass" external>
                        Instagram
                      </Pill>
                    )}
                  </div>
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
                    className="aspect-[4/3] w-full rounded-2xl border-0 sepia-[.35] transition-[filter] duration-500 hover:sepia-0"
                  />
                )}
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer
          className={`${WRAP} flex flex-col items-center gap-3 text-center`}
        >
          <p className="font-[family-name:var(--display)] text-[clamp(2.6rem,11vw,8rem)] font-medium leading-none tracking-tight text-[var(--brand)] opacity-90 break-words">
            {studio || title}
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
TeduhProfile.inlineEditable = true;
