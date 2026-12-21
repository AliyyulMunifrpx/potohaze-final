// Taruh di components/compro/templates/hening-profile.jsx (bersama hening-fx.jsx di folder yang sama)
// Template PRO dengan key "hening". Komponen server; efek mouse dan gulir ada di komponen klien kecil HeningFx.
// Gaya fashion editorial senyap: judul raksasa tipis yang menimpa potret (huruf berbalik warna di atas area gelap),
// kisi garis tipis yang menyala di dekat kursor, galeri yang bergeser ke samping saat digulir.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto galeri bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.
// Potret paling bagus PNG transparan (orang tanpa latar). Foto biasa juga bisa: pilih "Foto biasa".

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import HeningFx from "./components/hening-fx.jsx";

const FONT = {
  tipis:
    "'Inter Tight', 'Inter', 'Helvetica Neue', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif:
    "'Lora', 'Newsreader', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};
const BODY =
  "'Inter', 'Helvetica Neue', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#141416";

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// hitam atau putih, mana yang lebih terbaca di atas warna utama (kontras WCAG)
function inkOn(hex) {
  const l = luminance(hex);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

const TONES = {
  light: {
    "--base": "#f4f4f7",
    "--panel": "#ebebef",
    "--fg": "#111113",
    "--muted": "#8b8b95",
    "--soft": "#55555e",
    "--line": "rgb(17 17 19 / 0.1)",
    "--line-hot": "rgb(17 17 19 / 0.38)",
    "--blend": "#ffffff",
    colorScheme: "light",
  },
  dark: {
    "--base": "#0a0a0c",
    "--panel": "#141417",
    "--fg": "#f4f4f6",
    "--muted": "#7d7d88",
    "--soft": "#b4b4bd",
    "--line": "rgb(244 244 246 / 0.1)",
    "--line-hot": "rgb(244 244 246 / 0.45)",
    "--blend": "#ffffff",
    colorScheme: "dark",
  },
};

/* ---------- GAYA DASAR ---------- */

const WRAP = "mx-auto w-full px-4 md:px-10";
const SMALL = "text-[0.68rem] font-medium uppercase tracking-[0.2em]";
const BTN =
  "hn-btn relative inline-flex items-center justify-center gap-3 overflow-hidden px-6 py-3.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} rounded-sm bg-[var(--brand)] text-[var(--on-brand)]`;
const BTN_LINE = `${BTN} rounded-sm border border-[var(--line-hot)] text-[var(--fg)]`;
const FIELD =
  "rounded-sm border border-[var(--line-hot)] bg-transparent px-4 py-3.5 text-[var(--fg)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_20%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-light uppercase tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "border border-[var(--line-hot)] p-7 gap-4 transition-colors hover:bg-[var(--panel)]",
  packageItemActive: "!border-[var(--brand)] ring-1 ring-[var(--brand)]",
  packageTag:
    "bg-[var(--brand)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-xs font-semibold uppercase tracking-[0.2em]",
  packagePrice:
    "font-[family-name:var(--display)] text-5xl font-light tracking-tighter",
  packageItems: "list-none text-sm leading-8 text-[var(--soft)]",
  selectButton: `${BTN_LINE} w-full cursor-pointer`,
  label:
    "text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--muted)]",
  packageCard: "rounded-sm border border-[var(--brand)] text-[var(--fg)]",
  alert: "rounded-sm bg-red-500/15 text-red-500",
  button: `${BTN_BRAND} cursor-pointer`,
  success: "border border-[var(--line-hot)] text-[var(--fg)]",
};

const MOTION_CSS = `
.hn-foto:popover-open { display: grid; }
.hn-foto::backdrop { background: rgb(8 8 10 / .94); backdrop-filter: blur(10px); }
.hn-kisi { background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 12.5% 33.34%; background-position: -1px -1px; }
.hn-kisi-panas { background-image: linear-gradient(var(--line-hot) 1px, transparent 1px), linear-gradient(90deg, var(--line-hot) 1px, transparent 1px); background-size: 12.5% 33.34%; background-position: -1px -1px; -webkit-mask-image: radial-gradient(18rem circle at var(--x, 50%) var(--y, 60%), #000, transparent 70%); mask-image: radial-gradient(18rem circle at var(--x, 50%) var(--y, 60%), #000, transparent 70%); opacity: 0; transition: opacity .4s; }
[data-stage]:hover .hn-kisi-panas { opacity: 1; }
.hn-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .28) 50%, transparent 65%); translate: -120% 0; }
.hn-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.hn-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.hn-garis { background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size .35s; }
.hn-garis:hover { background-size: 100% 1px; }
.hn-judul { mix-blend-mode: difference; color: var(--blend); } /* blend dipasang di pembungkus, bukan di h1: animasi translate membuat lapisan sendiri */
.hn-geser { display: flex; gap: 1rem; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: .5rem; }
.hn-geser > li { scroll-snap-align: start; }
main[data-live] .hn-pin { height: calc(var(--n) * 38vh + 70vh); }
main[data-live] .hn-lengket { position: sticky; top: 0; height: 100svh; display: flex; flex-direction: column; justify-content: center; overflow: clip; }
main[data-live] .hn-geser { overflow: visible; width: max-content; scroll-snap-type: none; padding-bottom: 0; translate: calc(var(--p, 0) * (100vw - 100% - 5rem)) 0; will-change: translate; }
.hn-isi { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .45s cubic-bezier(.2,.8,.2,1), opacity .35s; }
@media (min-width: 768px) { .hn-isi { grid-template-rows: 0fr; opacity: 0; } }
.hn-proses:not(:hover) > li:first-child .hn-isi, .hn-proses > li:hover .hn-isi, .hn-proses > li:focus-within .hn-isi { grid-template-rows: 1fr; opacity: 1; }
.hn-proses:hover > li:first-child:not(:hover) .hn-isi { grid-template-rows: 0fr; opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .hn-baris { overflow: clip; padding-bottom: .06em; margin-bottom: -.06em; }
  .hn-baris > span { display: block; animation: hn-naik 1.3s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .hn-masuk { animation: hn-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .hn-potret { animation: hn-potret 1.5s cubic-bezier(.2,.8,.2,1) .1s both; }
  .hn-potret-in { transform: translate3d(calc(var(--mx, 0) * -22px), calc(var(--my, 0) * -12px), 0); transition: transform .7s cubic-bezier(.2,.8,.2,1); }
  .hn-jalan { animation: hn-jalan 40s linear infinite; }
  .hn-pita:hover .hn-jalan { animation-play-state: paused; }
  .hn-hitung-t { --n: var(--to); animation: hn-hitung 1.9s cubic-bezier(.2,.8,.2,1) 1s both; counter-reset: hn var(--n); }
  .hn-hitung-t > b { display: none; }
  .hn-hitung-t::before { content: counter(hn); }
  @supports (animation-timeline: view()) {
    .hn-muncul { animation: hn-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .hn-buka { animation: hn-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
    .hn-sorot { animation: hn-sorot linear both; animation-timeline: view(); animation-range: entry 15% cover 55%; color: transparent; background: linear-gradient(180deg, var(--fg) 0%, var(--fg) 38%, var(--muted) 62%, var(--muted) 100%); background-size: 100% 260%; -webkit-background-clip: text; background-clip: text; caret-color: var(--fg); }
    .hn-sorot:focus-within { animation: none; color: var(--fg); background: none; }
    .hn-besar { animation: hn-besar linear both; animation-timeline: view(); }
    .hn-bar { animation: hn-bar linear both; animation-timeline: scroll(root); }
    .hn-judul-turun { animation: hn-turun linear both; animation-timeline: scroll(root); animation-range: 0 90vh; }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes hn-naik { from { translate: 0 105%; } }
@keyframes hn-masuk { from { opacity: 0; translate: 0 30px; } }
@keyframes hn-potret { from { opacity: 0; scale: 1.04; filter: grayscale(1) contrast(1.2); } }
@keyframes hn-jalan { to { translate: -50% 0; } }
@keyframes hn-hitung { from { --n: 0; } }
@keyframes hn-buka { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes hn-sorot { from { background-position: 0 100%; } to { background-position: 0 0; } }
@keyframes hn-besar { from { translate: 0 14%; opacity: 0; } to { translate: 0 0; opacity: 1; } }
@keyframes hn-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes hn-turun { to { translate: 0 18%; } }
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

function Arrow({ className = "size-3.5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      className={className}
    >
      <path d="M2 8h11M9 4l4 4-4 4" />
    </svg>
  );
}

function Heading({ no, kicker, children }) {
  return (
    <div className="hn-muncul mb-12 flex items-end justify-between gap-6 border-b border-[var(--line-hot)] pb-6 md:mb-16">
      <h2 className="max-w-3xl font-[family-name:var(--display)] text-4xl font-light uppercase leading-[0.98] tracking-[-0.04em] text-balance md:text-7xl">
        {children}
      </h2>
      <p className={`${SMALL} shrink-0 pb-1 text-[var(--muted)]`}>
        {no} / {kicker}
      </p>
    </div>
  );
}

// angka yang berhitung naik saat halaman dibuka (kalau browser mendukung); selain itu tampil biasa
function Count({ value }) {
  const c = parseCount(value);
  if (!c) return <>{text(value)}</>;
  return (
    <span aria-label={text(value)}>
      {c.pre}
      <span
        className="hn-hitung-t"
        aria-hidden="true"
        style={{ "--to": c.num }}
      >
        <b className="font-[inherit] font-normal">{c.num}</b>
      </span>
      <span aria-hidden="true">{c.post}</span>
    </span>
  );
}

export default function HeningProfile({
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

  const tone = theme.tone === "dark" ? "dark" : "light";
  const picked = /^#[0-9a-fA-F]{6}$/.test(theme.primary_color ?? "")
    ? theme.primary_color
    : DEFAULT_COLOR;
  // di latar gelap, warna utama yang terlalu gelap tidak terlihat: pakai putih
  const color =
    tone === "dark" && luminance(picked) < 0.12 ? "#f4f4f6" : picked;
  const display = FONT[theme.font] ?? FONT.tipis;
  const cutout = hero.cover_style !== "photo";

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);

  const highlights = list(about.highlights).filter((i) => text(i?.value));
  const brands = list(hero.brands).filter((i) => text(i?.name));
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
  const hasAbout = Boolean(text(about.body)) || highlights.length > 0;
  const ctaHref = hasBooking
    ? "#paket"
    : wa
      ? `https://wa.me/${wa}`
      : hasContact
        ? "#kontak"
        : "#";

  const nav = [
    hasAbout ? ["#tentang", "Tentang"] : null,
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  const marquee =
    brands.length > 0 ? [...brands, ...brands, ...brands, ...brands] : [];
  let no = 0;
  const num = () => String(++no).padStart(2, "0");

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": inkOn(color),
        "--display": display,
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <HeningFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="hn-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-px origin-left bg-[var(--fg)]"
      />

      {/* BAR ATAS */}
      <header className={`${WRAP} py-5`}>
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-3">
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo (PNG transparan)"
              className="h-7 w-auto object-contain"
              emptyClassName="h-7 w-20"
            />
            {!logo && (
              <p
                className={`${SMALL} truncate !text-[0.8rem] !tracking-[0.28em]`}
              >
                {studio || title}
              </p>
            )}
          </div>
          <nav className={`${SMALL} hidden items-center gap-10 md:flex`}>
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="hn-garis py-1">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex justify-end">
            <a
              href={ctaHref}
              className={`${SMALL} hn-garis inline-flex items-center gap-2 py-1`}
              {...(ctaHref.startsWith("http")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {hasBooking ? "Booking" : "Hubungi"} <Arrow />
            </a>
          </div>
        </div>
        {nav.length > 0 && (
          <nav className={`${SMALL} mt-4 flex gap-6 overflow-x-auto md:hidden`}>
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="shrink-0 py-1">
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO: kisi garis, potret di tengah, judul raksasa di depan dengan warna berbalik */}
      <section className={`${WRAP} md:pt-2`}>
        <div
          data-stage
          className="relative isolate overflow-clip border border-[var(--line)] bg-[var(--base)] md:min-h-[min(46rem,calc(100svh-6rem))]"
        >
          <div aria-hidden="true" className="hn-kisi absolute inset-0 -z-10" />
          <div
            aria-hidden="true"
            className="hn-kisi-panas absolute inset-0 -z-10"
          />

          <div className="relative flex min-h-[40rem] flex-col justify-between md:min-h-[inherit]">
            {/* teks kecil kiri + tagline kanan */}
            <div className="pointer-events-none relative z-30 flex flex-col gap-6 px-5 pt-10 md:flex-row md:items-start md:justify-between md:px-10 md:pt-24 [&>div>*]:pointer-events-auto">
              <div className="flex max-w-[19rem] flex-col items-start gap-6">
                <div className="hn-masuk" style={{ "--d": ".7s" }}>
                  <EText
                    as="p"
                    path="hero.subtitle"
                    value={hero.subtitle}
                    label="Teks pembuka"
                    placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                    className={`${SMALL} whitespace-pre-line !tracking-[0.1em] !leading-relaxed`}
                  />
                </div>
                <div
                  className="hn-masuk flex flex-wrap gap-3"
                  style={{ "--d": ".85s" }}
                >
                  {gallery.length > 0 ? (
                    <a
                      href="#karya"
                      data-magnet
                      className={`${BTN_BRAND} hn-magnet`}
                    >
                      Lihat karya <Arrow />
                    </a>
                  ) : hasBooking ? (
                    <a
                      href="#paket"
                      data-magnet
                      className={`${BTN_BRAND} hn-magnet`}
                    >
                      Booking <Arrow />
                    </a>
                  ) : null}
                </div>
              </div>
              <div
                className="hn-masuk hidden text-right md:block"
                style={{ "--d": "1s" }}
              >
                <EText
                  as="p"
                  path="hero.tagline"
                  value={hero.tagline}
                  label="Tagline kecil (kanan)"
                  placeholder="Mis. Fotografi tanpa teriak"
                  className={`${SMALL} max-w-[9rem] whitespace-pre-line !tracking-[0.1em] text-[var(--muted)]`}
                />
              </div>
            </div>

            {/* potret */}
            <div
              className={`pointer-events-none absolute z-10 ${cutout ? "inset-x-0 bottom-0 top-16 md:top-6" : "inset-x-5 bottom-24 top-52 md:inset-x-[26%] md:bottom-0 md:top-16"}`}
            >
              <div className="hn-potret absolute inset-0">
                <div className="hn-potret-in absolute inset-0">
                  <EImage
                    path="hero.cover"
                    value={hero.cover}
                    assets={assets}
                    alt={title || studio}
                    wrapperClassName="pointer-events-auto absolute inset-0"
                    label={
                      cutout
                        ? "Potret (PNG transparan, tanpa latar)"
                        : "Foto sampul"
                    }
                    className={
                      cutout
                        ? "pointer-events-auto absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
                        : "pointer-events-auto h-full w-full object-cover grayscale"
                    }
                    emptyClassName="h-full w-full"
                  />
                </div>
              </div>
            </div>

            {/* judul raksasa: menimpa potret, warna berbalik di atas area gelap */}
            <div className="hn-judul hn-judul-turun pointer-events-none relative z-20 px-2 pb-3 md:px-6 md:pb-4 [&_.hn-baris>span>*]:pointer-events-auto">
              <h1 className="select-none text-center font-[family-name:var(--display)] text-[clamp(3.6rem,17vw,5.6rem)] font-light uppercase leading-[0.84] tracking-[-0.06em] break-words md:text-[clamp(5rem,14.6vw,15rem)] md:leading-[0.8]">
                <span className="hn-baris block">
                  <span style={{ "--d": ".25s" }}>
                    <EText
                      as="span"
                      path="hero.title"
                      value={hero.title}
                      label="Judul raksasa"
                      placeholder="Mis. Lihat pelan"
                      className="block"
                    />
                  </span>
                </span>
              </h1>
            </div>
          </div>
        </div>
      </section>

      {/* ANGKA + PITA KLIEN */}
      {highlights.length > 0 && (
        <dl
          className={`${WRAP} hn-muncul mt-10 grid grid-cols-3 gap-4 border-b border-[var(--line)] pb-10`}
        >
          {highlights.map((item, i) => (
            <div
              key={i}
              className={
                i > 0 ? "border-l border-[var(--line)] pl-4 md:pl-8" : ""
              }
            >
              <dt className="font-[family-name:var(--display)] text-4xl font-light tracking-[-0.05em] tabular-nums md:text-7xl">
                <Count value={item.value} />
              </dt>
              <dd className={`${SMALL} mt-2 text-[var(--muted)]`}>
                {text(item.label)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <EBlock
        path="hero.brands"
        label="Klien dan kolaborasi"
        empty={brands.length === 0}
        emptyText="Tambah nama klien atau kolaborasi yang tampil berjalan di bawah bagian atas."
      >
        {brands.length > 0 && (
          <div className="hn-pita overflow-clip border-b border-[var(--line)] py-5 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <ul
              className="hn-jalan flex w-max items-center"
              aria-label="Klien kami"
            >
              {marquee.map((item, i) => (
                <li
                  key={i}
                  aria-hidden={i >= brands.length ? "true" : undefined}
                  className={`${SMALL} flex items-center gap-10 whitespace-nowrap pr-10 !text-[0.78rem] !tracking-[0.3em] text-[var(--soft)]`}
                >
                  {text(item.name)}
                  <span
                    aria-hidden="true"
                    className="size-1 bg-[var(--line-hot)]"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </EBlock>

      <div className="flex flex-col gap-32 py-24 md:gap-52 md:py-40">
        {/* TENTANG: teks menyala saat digulir */}
        <ESection show={Boolean(text(about.body))}>
          <div id="tentang" className={`${WRAP} scroll-mt-24`}>
            <p className={`${SMALL} hn-muncul mb-8 text-[var(--muted)]`}>
              {num()} / Tentang
            </p>
            <EText
              as="p"
              path="about.body"
              value={about.body}
              label="Tentang kami"
              placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
              className="hn-sorot max-w-6xl whitespace-pre-line font-[family-name:var(--display)] text-3xl font-light uppercase leading-[1.08] tracking-[-0.035em] md:text-[4.2rem]"
            />
          </div>
        </ESection>

        {/* KARYA: lajur foto bergeser ke samping saat digulir ke bawah */}
        <ESection show={gallery.length > 0}>
          <div id="karya" className="scroll-mt-0">
            <div className={WRAP}>
              <Heading no={num()} kicker="Karya">
                The drop
              </Heading>
            </div>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <div
                data-pin
                className="hn-pin"
                style={{ "--n": gallery.length }}
              >
                <div className="hn-lengket">
                  <ul className="hn-geser mx-4 md:mx-10">
                    {gallery.map((item, i) => (
                      <li
                        key={`${item.image}-${i}`}
                        className="hn-buka w-[72vw] shrink-0 md:w-[26vw]"
                      >
                        <button
                          type="button"
                          popoverTarget={`hening-foto-${i}`}
                          aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                          className="group block w-full cursor-zoom-in text-left"
                        >
                          <div className="relative aspect-[4/5] overflow-clip bg-[var(--panel)]">
                            <img
                              src={assets[item.image]}
                              alt={text(item.caption)}
                              loading="lazy"
                              className="size-full object-cover grayscale transition duration-700 group-hover:scale-[1.05] group-hover:grayscale-0"
                            />
                            <span
                              className={`${SMALL} absolute left-3 top-3 bg-[var(--base)] px-2 py-1`}
                            >
                              {String(i + 1).padStart(2, "0")}
                            </span>
                          </div>
                          <span
                            className={`${SMALL} mt-3 flex items-center justify-between gap-3`}
                          >
                            <span className="truncate">
                              {text(item.caption) || `Foto ${i + 1}`}
                            </span>
                            <Arrow className="size-3.5 shrink-0 -rotate-45 transition-transform group-hover:rotate-0" />
                          </span>
                        </button>
                        <div
                          id={`hening-foto-${i}`}
                          popover="auto"
                          className="hn-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
                        >
                          <img
                            src={assets[item.image]}
                            alt={text(item.caption)}
                            loading="lazy"
                            className="max-h-[78svh] w-auto max-w-full"
                          />
                          <p className={`${SMALL} text-center`}>
                            {text(item.caption)}
                          </p>
                          <button
                            type="button"
                            popoverTarget={`hening-foto-${i}`}
                            popoverTargetAction="hide"
                            className="cursor-pointer bg-white px-6 py-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-black"
                          >
                            Tutup
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </EBlock>
          </div>
        </ESection>

        {/* PROSES */}
        <ESection show={steps.length > 0}>
          <div id="proses" className={`${WRAP} scroll-mt-24`}>
            <Heading no={num()} kicker="Proses">
              Dari booking sampai foto jadi
            </Heading>
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol className="hn-proses">
                {steps.map((item, i) => (
                  <li
                    key={i}
                    tabIndex={0}
                    className="hn-muncul group border-b border-[var(--line-hot)] py-6 outline-none md:py-8"
                  >
                    <div className="grid grid-cols-[3rem_1fr_auto] items-start gap-4 md:grid-cols-[7rem_1fr_auto] md:gap-8">
                      <span
                        className={`${SMALL} pt-2 text-[var(--muted)] md:pt-5`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3 className="font-[family-name:var(--display)] text-3xl font-light uppercase tracking-[-0.04em] transition-transform duration-300 group-hover:translate-x-3 group-focus-within:translate-x-3 md:text-6xl">
                          {text(item.title)}
                        </h3>
                        {text(item.text) && (
                          <div className="hn-isi">
                            <div className="overflow-hidden">
                              <p className="max-w-xl whitespace-pre-line pt-4 text-sm leading-relaxed text-[var(--soft)]">
                                {text(item.text)}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      <Arrow className="mt-3 hidden size-5 transition-transform duration-300 group-hover:translate-x-1 md:block" />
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
            <Heading no={num()} kicker="Testimoni">
              Kata mereka
            </Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="grid gap-px border border-[var(--line-hot)] bg-[var(--line-hot)] md:grid-cols-3">
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className={`hn-muncul flex flex-col justify-between gap-12 p-7 md:p-9 ${i === 0 ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-[var(--base)]"}`}
                  >
                    <blockquote className="whitespace-pre-line font-[family-name:var(--display)] text-2xl font-light leading-[1.2] tracking-[-0.03em]">
                      “{text(item.quote)}”
                    </blockquote>
                    <p className={SMALL}>{text(item.name)}</p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <div id="paket" className={`${WRAP} scroll-mt-24`}>
            <Heading no={num()} kicker={bookingForm ? "Booking" : "Paket"}>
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
          <div id="kontak" className={`${WRAP} scroll-mt-24`}>
            <Heading no={num()} kicker="Kontak">
              Datang atau hubungi kami
            </Heading>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`grid gap-10 ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-7">
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="hn-garis break-all font-[family-name:var(--display)] text-3xl font-light tracking-[-0.04em] md:text-5xl"
                    >
                      {email}
                    </a>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN_BRAND} hn-magnet`}
                      >
                        WhatsApp <Arrow />
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN_LINE} hn-magnet`}
                      >
                        Instagram <Arrow />
                      </a>
                    )}
                  </div>
                  {address && (
                    <p
                      className={`${SMALL} max-w-xs whitespace-pre-line !leading-relaxed !tracking-[0.1em] text-[var(--soft)]`}
                    >
                      {address}
                    </p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${SMALL} hn-garis inline-flex items-center gap-2 py-1`}
                    >
                      Buka di Google Maps <Arrow />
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
                    className="hn-muncul aspect-[4/3] w-full border-0 [filter:grayscale(1)_contrast(1.05)] transition-[filter] duration-500 hover:[filter:none]"
                  />
                )}
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer
          className={`${WRAP} flex flex-col gap-6 border-t border-[var(--line-hot)] pt-10`}
        >
          <p className="hn-besar font-[family-name:var(--display)] text-[clamp(3rem,15vw,13rem)] font-light uppercase leading-[0.85] tracking-[-0.06em] break-words">
            {studio || title}
          </p>
          <p className={`${SMALL} text-[var(--muted)]`}>
            © {new Date().getFullYear()} {studio || title}
          </p>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
HeningProfile.inlineEditable = true;
