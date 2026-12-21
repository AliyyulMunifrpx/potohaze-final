// Taruh di components/compro/templates/ruang-profile.jsx (bersama ruang-fx.jsx di folder yang sama)
// Template PRO dengan key "ruang". Komponen server; efek mouse dan penyimpanan mode ada di komponen klien kecil RuangFx.
// Gaya bingkai putih membulat: foto hero besar dengan "tab" melengkung (logo di kiri, tombol di kanan), judul di tengah, panel-panel membulat.
// MODE TERANG / GELAP ada DI DALAM template (tombol di header dan tombol mengambang). Mode ini memakai variabel warna sendiri,
// jadi sama sekali tidak ikut tema web utama (kelas "dark", prefers-color-scheme, dsb. diabaikan).
// Toggle jalan murni CSS (checkbox + :has), pilihan pengunjung disimpan di browser oleh RuangFx.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import RuangFx from "./components/ruang-fx.jsx";

const FONT_STACK = {
  sans: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif:
    "'Playfair Display', 'DM Serif Display', Georgia, 'Times New Roman', serif",
};
const BODY =
  "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#f2545b";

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
const PANEL =
  "rg-t rounded-[1.6rem] bg-[var(--frame)] p-6 md:rounded-[2.2rem] md:p-12";
const BTN =
  "rg-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-full py-1.5 pl-6 pr-1.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)] shadow-[0_16px_30px_-14px_var(--brand)]`;
const BTN_LINE = `${BTN} border border-[var(--line)] bg-[var(--card)] text-[var(--ink)]`;
const FIELD =
  "rg-t rounded-2xl border border-[var(--line)] bg-[var(--card)] px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_25%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title: "text-3xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rg-t rounded-3xl border border-[var(--line)] bg-[var(--card)] p-7 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice: "text-4xl font-semibold tracking-tight text-[var(--brand)]",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN_LINE} !pr-6 w-full justify-center cursor-pointer`,
  label: "text-sm font-semibold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--soft)]",
  packageCard: "rounded-2xl border border-[var(--brand)] text-[var(--ink)]",
  alert: "rounded-2xl bg-red-500/15 text-red-500",
  button: `${BTN_BRAND} !pr-6 justify-center cursor-pointer`,
  success:
    "rounded-2xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)]",
};

const MOTION_CSS = `
.rg { --r: 1.1rem; --bg: #dde1e6; --frame: #ffffff; --card: #f3f4f6; --tray: #f3f4f6; --ink: #101114; --soft: #5d6470; --line: rgb(15 20 30 / .1); --pill: #111214; --on-pill: #ffffff; color-scheme: light; }
@media (min-width: 768px) { .rg { --r: 1.6rem; } }
.rg:has(#rg-mode:checked) {
  --bg: #08080a; --frame: #141417; --card: #1c1c21; --tray: #1c1c21; --ink: #f4f3f1; --soft: #a3a3ab;
  --line: rgb(255 255 255 / .11); --pill: #2a2a30; --on-pill: #ffffff; --shade: rgb(0 0 0 / .6);
  color-scheme: dark;
}
.rg-sol { display: none; }
.rg:has(#rg-mode:checked) .rg-sol { display: inline; }
.rg:has(#rg-mode:checked) .rg-luna { display: none; }
.rg:has(#rg-mode:focus-visible) .rg-toggle { outline: 2px solid var(--brand); outline-offset: 3px; }
.rg-t { transition: background-color .45s ease, color .45s ease, border-color .45s ease; }
.rg-foto:popover-open { display: grid; }
.rg-foto::backdrop { background: rgb(8 8 10 / .92); backdrop-filter: blur(10px); }
.rg-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .38) 50%, transparent 65%); translate: -120% 0; }
.rg-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.rg-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
/* tab melengkung: sudut cekung di pertemuan tab dan foto */
.rg-tab { position: absolute; top: 0; background: var(--frame); transition: background-color .45s ease; z-index: 5; }
.rg-tab::before, .rg-tab::after { content: ""; position: absolute; width: var(--r); height: var(--r); }
.rg-tab-l { left: 0; border-bottom-right-radius: var(--r); }
.rg-tab-l::before { left: 100%; top: 0; background: radial-gradient(circle at 100% 100%, transparent calc(var(--r) - .5px), var(--frame) var(--r)); }
.rg-tab-l::after { left: 0; top: 100%; background: radial-gradient(circle at 100% 100%, transparent calc(var(--r) - .5px), var(--frame) var(--r)); }
.rg-tab-r { right: 0; border-bottom-left-radius: var(--r); }
.rg-tab-r::before { right: 100%; top: 0; background: radial-gradient(circle at 0 100%, transparent calc(var(--r) - .5px), var(--frame) var(--r)); }
.rg-tab-r::after { right: 0; top: 100%; background: radial-gradient(circle at 0 100%, transparent calc(var(--r) - .5px), var(--frame) var(--r)); }
@media (prefers-reduced-motion: no-preference) {
  .rg-baris { overflow: clip; padding-bottom: .14em; margin-bottom: -.14em; }
  .rg-baris > span { display: block; animation: rg-naik 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .rg-masuk { animation: rg-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .rg-hero-foto { animation: rg-buka-hero 1.4s cubic-bezier(.2,.8,.2,1) both; }
  .rg-hero-in { transform: translate3d(calc(var(--mx, 0) * -14px), calc(var(--my, 0) * -9px), 0) scale(1.08); transition: transform .8s cubic-bezier(.2,.8,.2,1); animation: rg-zoom 18s ease-in-out infinite alternate; }
  .rg-pop { animation: rg-pop .8s cubic-bezier(.3,1.5,.5,1) both; animation-delay: var(--d, 0s); }
  .rg-apung { animation: rg-apung 5s ease-in-out infinite alternate; }
  .rg-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  @supports (animation-timeline: view()) {
    .rg-muncul { animation: rg-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .rg-buka { animation: rg-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 75%; }
    .rg-geser { animation: rg-geser linear both; animation-timeline: view(); }
    .rg-bar { animation: rg-bar linear both; animation-timeline: scroll(root); }
    .rg-hitung { --n: var(--to); animation: rg-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: rg var(--n); }
    .rg-hitung > b { display: none; }
    .rg-hitung::before { content: counter(rg); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes rg-naik { from { translate: 0 110%; } }
@keyframes rg-masuk { from { opacity: 0; translate: 0 34px; } }
@keyframes rg-buka-hero { from { clip-path: inset(10% 8% 10% 8% round 2rem); opacity: .4; } to { clip-path: inset(0 round 2rem); } }
@keyframes rg-zoom { to { scale: 1.06; } }
@keyframes rg-pop { from { opacity: 0; scale: .6; } }
@keyframes rg-apung { to { translate: 0 6px; } }
@keyframes rg-buka { from { clip-path: inset(12% 8% 12% 8% round 1.5rem); opacity: .5; } to { clip-path: inset(0 round 1.5rem); } }
@keyframes rg-geser { from { translate: 0 -6%; } to { translate: 0 6%; } }
@keyframes rg-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes rg-hitung { from { --n: 0; } }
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
      strokeWidth="1.8"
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
      strokeWidth="1.8"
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
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.5 14.2A8.5 8.5 0 1 1 9.800 3.500a6.800 6.800 0 0 0 10.700 10.700z" />
    </svg>
  );
}

// tombol oranye/koral berkilau dengan lingkaran putih berisi panah
function Pill({ href, tone = "brand", children, external = false }) {
  const dot =
    tone === "brand"
      ? "bg-white text-[#111]"
      : "bg-[var(--brand)] text-[var(--on-brand)]";
  return (
    <a
      href={href}
      data-magnet
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${tone === "brand" ? BTN_BRAND : BTN_LINE} rg-magnet`}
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

function Heading({ kicker, children, aside }) {
  return (
    <div className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <p className="rg-muncul mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-semibold text-[var(--soft)]">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--brand)]"
          />
          {kicker}
        </p>
        <h2 className="rg-muncul text-4xl font-semibold leading-[1.05] tracking-tight text-balance md:text-5xl">
          {children}
        </h2>
      </div>
      {aside && (
        <div className="rg-muncul max-w-sm text-sm leading-relaxed text-[var(--soft)]">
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
      <span className="rg-hitung" aria-hidden="true" style={{ "--to": c.num }}>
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
      className="rg-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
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

export default function RuangProfile({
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
  const display = FONT_STACK[theme.font] ?? FONT_STACK.sans;
  const startDark = theme.mode === "gelap";
  const showToggle = theme.show_toggle !== "tidak";

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);
  const [logoFirst, ...logoRest] = (studio || title).split(/\s+/);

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
      className="rg rg-t relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--bg)] py-3 text-[var(--ink)] md:py-6"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--display": display,
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <RuangFx />

      {/* saklar mode: satu checkbox, dipakai oleh semua tombol (label) */}
      <input
        id="rg-mode"
        type="checkbox"
        role="switch"
        aria-label="Mode gelap"
        defaultChecked={startDark}
        className="sr-only"
      />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="rg-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-1 origin-left bg-[var(--brand)]"
      />

      {showToggle && (
        <label
          htmlFor="rg-mode"
          className="rg-toggle rg-t fixed bottom-4 right-4 z-20 flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--frame)] py-2 pl-3 pr-4 text-xs font-semibold text-[var(--ink)] shadow-[0_14px_30px_-12px_rgb(0_0_0/0.5)] transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          <Moon className="rg-luna size-4" />
          <Sun className="rg-sol size-4" />
          <span className="rg-luna">Mode gelap</span>
          <span className="rg-sol">Mode terang</span>
        </label>
      )}

      {/* HERO: bingkai putih, foto besar, tab melengkung di kiri dan kanan atas */}
      <header className={WRAP}>
        <div className="rg-t rounded-[1.6rem] bg-[var(--frame)] p-2 md:rounded-[2.2rem] md:p-3">
          <div
            data-stage
            className="rg-hero-foto relative isolate flex min-h-[36rem] flex-col overflow-clip rounded-[1.2rem] bg-[#1d1d20] md:min-h-[41rem] md:rounded-[1.6rem]"
          >
            <div className="rg-hero-in absolute inset-0 -z-10">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title || studio}
                label="Foto sampul (suasana gelap paling cocok)"
                className="size-full object-cover"
                emptyClassName="h-full w-full"
                wrapperClassName="absolute inset-0 [&>button]:!top-auto [&>button]:!left-auto [&>button]:!bottom-4 [&>button]:!right-4"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/30 to-black/60"
            />

            {/* tab kiri: logo */}
            <div className="rg-tab rg-tab-l flex items-center gap-3 py-3 pl-1 pr-3 md:py-4 md:pl-2 md:pr-6">
              <EImage
                path="theme.logo"
                value={theme.logo}
                assets={assets}
                alt="Logo"
                label="Logo (PNG transparan)"
                className="h-9 w-auto object-contain"
                emptyClassName="h-9 w-16"
              />
              {!logo && (
                <p className="text-[0.95rem] font-extrabold uppercase leading-[1.05] tracking-tight md:text-lg">
                  <span className="block">{logoFirst}</span>
                  {logoRest.length > 0 && (
                    <span className="block text-[var(--brand)]">
                      {logoRest.join(" ")}
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* nav tengah */}
            <nav className="absolute left-1/2 top-6 hidden -translate-x-1/2 items-center gap-9 text-sm font-semibold text-white md:flex">
              {nav.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-white after:transition-transform hover:after:scale-x-100"
                >
                  {label}
                </a>
              ))}
            </nav>

            {/* tab kanan: mode + CTA */}
            <div className="rg-tab rg-tab-r flex items-center gap-2 py-3 pl-3 pr-1 md:gap-2.5 md:py-4 md:pl-6 md:pr-2">
              {showToggle && (
                <label
                  htmlFor="rg-mode"
                  title="Ganti mode terang/gelap"
                  className="rg-toggle flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] transition-transform hover:rotate-12 active:scale-90 md:size-11"
                >
                  <Moon className="rg-luna" />
                  <Sun className="rg-sol" />
                  <span className="sr-only">Ganti mode terang atau gelap</span>
                </label>
              )}
              <a
                href={ctaHref}
                data-magnet
                {...(ctaExternal
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="rg-magnet rg-t hidden items-center rounded-full bg-[var(--pill)] px-5 py-3 text-sm font-semibold text-[var(--on-pill)] sm:inline-flex"
              >
                {hasBooking ? "Booking sekarang" : "Hubungi kami"}
              </a>
              <a
                href={ctaHref}
                aria-label={hasBooking ? "Booking" : "Hubungi"}
                {...(ctaExternal
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="rg-t flex size-10 items-center justify-center rounded-full bg-[var(--pill)] text-[var(--on-pill)] transition-transform hover:rotate-45 md:size-11"
              >
                <Arrow />
              </a>
            </div>

            {/* nav mobile */}
            {nav.length > 0 && (
              <nav className="absolute inset-x-3 top-[4.9rem] flex gap-5 overflow-x-auto text-sm font-semibold text-white md:hidden">
                {nav.map(([href, label]) => (
                  <a key={href} href={href} className="shrink-0 py-1">
                    {label}
                  </a>
                ))}
              </nav>
            )}

            {/* isi hero */}
            <div className="pointer-events-none flex flex-1 flex-col items-center justify-center gap-5 px-5 pb-24 pt-32 text-center text-white md:px-10 md:pb-28 md:pt-24 [&>*]:pointer-events-auto">
              <h1
                className="max-w-3xl text-[2.5rem] font-semibold leading-[1.08] tracking-tight text-balance md:text-[4.2rem]"
                style={{ fontFamily: "var(--display)" }}
              >
                <span className="rg-baris block">
                  <span style={{ "--d": ".2s" }}>
                    <EText
                      as="span"
                      path="hero.title"
                      value={hero.title}
                      label="Judul"
                      placeholder="Mis. Foto Interior untuk Pecinta Minimalis"
                      className="block"
                    />
                  </span>
                </span>
              </h1>
              <div className="rg-masuk max-w-md" style={{ "--d": ".45s" }}>
                <EText
                  as="p"
                  path="hero.subtitle"
                  value={hero.subtitle}
                  label="Subjudul"
                  placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                  className="whitespace-pre-line text-sm leading-relaxed text-white/80 md:text-base"
                />
              </div>
              <div className="rg-masuk mt-2" style={{ "--d": ".6s" }}>
                <Pill href={ctaHref} external={ctaExternal}>
                  {hasBooking ? "Lihat paket" : "Hubungi kami"}
                </Pill>
              </div>
            </div>

            {/* statistik kaca di bawah */}
            <ESection show={Boolean(stat)}>
              <div
                className="rg-pop absolute bottom-5 left-1/2 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-white/15 py-2 pl-2 pr-5 text-white backdrop-blur-md"
                style={{ "--d": "1.1s" }}
              >
                {faces.length > 0 && (
                  <span className="flex -space-x-2.5" aria-hidden="true">
                    {faces.map((f, i) => (
                      <img
                        key={i}
                        src={assets[f.image]}
                        alt=""
                        loading="lazy"
                        className="size-9 shrink-0 rounded-full border-2 border-white/80 object-cover"
                      />
                    ))}
                  </span>
                )}
                <p className="whitespace-nowrap text-xs leading-tight">
                  <span className="text-base font-bold">
                    <EText
                      as="span"
                      path="hero.stat_value"
                      value={hero.stat_value}
                      label="Angka statistik"
                      placeholder="Mis. 500+"
                      className=""
                    />
                  </span>{" "}
                  <span className="opacity-80">
                    <EText
                      as="span"
                      path="hero.stat_label"
                      value={hero.stat_label}
                      label="Keterangan statistik"
                      placeholder="Mis. klien puas"
                      className=""
                    />
                  </span>
                </p>
              </div>
            </ESection>
          </div>
        </div>
      </header>

      <div className="mt-3 flex flex-col gap-3 md:mt-6 md:gap-6">
        {/* TENTANG */}
        <ESection show={hasAbout}>
          <section id="tentang" className={`${WRAP} scroll-mt-6`}>
            <div
              className={`${PANEL} grid items-center gap-10 md:grid-cols-2 md:gap-16`}
            >
              <div className="rg-buka relative aspect-[4/4.4] overflow-clip rounded-3xl bg-[var(--card)]">
                <EImage
                  path="about.photo"
                  value={about.photo}
                  assets={assets}
                  alt="Tentang kami"
                  label="Foto tentang"
                  className="rg-geser size-full scale-[1.14] object-cover"
                  emptyClassName="h-full w-full"
                />
              </div>
              <div className="flex flex-col items-start gap-5">
                <p className="rg-muncul inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-semibold text-[var(--soft)]">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--brand)]"
                  />
                  Tentang kami
                </p>
                <h2 className="rg-muncul text-4xl font-semibold leading-[1.05] tracking-tight text-balance md:text-5xl">
                  <EText
                    as="span"
                    path="about.heading"
                    value={about.heading}
                    label="Judul tentang"
                    placeholder="Mis. Foto yang membuat ruang terasa hidup"
                    className=""
                  />
                </h2>
                <div className="rg-muncul max-w-lg">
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
                    <dl className="mt-2 grid w-full grid-cols-3 gap-3">
                      {highlights.slice(0, 3).map((item, i) => (
                        <div
                          key={i}
                          className="rg-muncul rg-t rounded-2xl bg-[var(--card)] p-4"
                        >
                          <dt className="text-3xl font-semibold tabular-nums tracking-tight text-[var(--brand)] md:text-4xl">
                            <Count value={item.value} />
                          </dt>
                          <dd className="mt-1 text-xs text-[var(--soft)]">
                            {text(item.label)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </EBlock>
              </div>
            </div>
          </section>
        </ESection>

        {/* KARYA */}
        <ESection show={gallery.length > 0}>
          <section id="karya" className={`${WRAP} scroll-mt-6`}>
            <div className={PANEL}>
              <Heading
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
                  placeholder="Mis. Lihat hasil kerja terbaik kami"
                  className=""
                />
              </Heading>
              <EBlock
                path="gallery.items"
                label="Galeri"
                empty={gallery.length === 0}
                emptyText="Belum ada foto. Klik untuk menambah foto galeri."
              >
                <ul className="columns-2 gap-3 md:columns-3 md:gap-4">
                  {gallery.map((item, i) => (
                    <li
                      key={`${item.image}-${i}`}
                      className="rg-buka mb-3 break-inside-avoid md:mb-4"
                    >
                      <button
                        type="button"
                        popoverTarget={`ruang-foto-${i}`}
                        aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                        className={`group relative block w-full cursor-zoom-in overflow-clip rounded-3xl bg-[var(--card)] text-left ${i % 3 === 0 ? "aspect-[4/5]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/3]"}`}
                      >
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="rg-geser size-full scale-[1.14] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        />
                        {text(item.caption) && (
                          <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-full bg-white/90 py-1.5 pl-4 pr-1.5 text-sm font-semibold text-[#111] backdrop-blur-sm">
                            <span className="truncate">
                              {text(item.caption)}
                            </span>
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--on-brand)] transition-transform duration-300 group-hover:rotate-45">
                              <Arrow className="size-3.5" />
                            </span>
                          </span>
                        )}
                      </button>
                      <Lightbox
                        id={`ruang-foto-${i}`}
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

        {/* PROSES */}
        <ESection show={steps.length > 0}>
          <section id="proses" className={`${WRAP} scroll-mt-6`}>
            <div className={PANEL}>
              <Heading kicker="Proses">Dari booking sampai foto jadi</Heading>
              <EBlock
                path="process.items"
                label="Cara kerja"
                empty={steps.length === 0}
                emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
              >
                <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 md:gap-4">
                  {steps.map((item, i) => (
                    <li key={i} className="rg-muncul">
                      <div
                        data-tilt
                        className="rg-tilt rg-t flex h-full flex-col gap-4 rounded-3xl bg-[var(--card)] p-6"
                      >
                        <span className="flex size-12 items-center justify-center rounded-full bg-[var(--brand)] text-lg font-semibold text-[var(--on-brand)]">
                          {i + 1}
                        </span>
                        <h3 className="text-xl font-semibold tracking-tight">
                          {text(item.title)}
                        </h3>
                        {text(item.text) && (
                          <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--soft)]">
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
            <div className={PANEL}>
              <Heading kicker="Testimoni">Kata klien kami</Heading>
              <EBlock
                path="testimonials.items"
                label="Testimoni"
                empty={testimonials.length === 0}
                emptyText="Belum ada testimoni. Klik untuk menambah."
              >
                <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
                  {testimonials.map((item, i) => (
                    <li key={i} className="rg-muncul">
                      <figure
                        data-tilt
                        className={`rg-tilt rg-t relative flex h-full flex-col justify-between gap-8 overflow-clip rounded-3xl p-7 ${i === 0 ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-[var(--card)]"}`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -right-1 -top-6 select-none text-[8rem] font-bold leading-none opacity-15"
                        >
                          ”
                        </span>
                        <blockquote className="relative whitespace-pre-line text-lg leading-relaxed">
                          {text(item.quote)}
                        </blockquote>
                        <figcaption className="relative flex items-center gap-3 text-sm font-semibold">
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
          </section>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <section id="paket" className={`${WRAP} scroll-mt-6`}>
            <div className={PANEL}>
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
                className={`${PANEL} rg-muncul grid gap-10 ${mapSrc ? "lg:grid-cols-[1fr_1.2fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-5">
                  <h2 className="text-4xl font-semibold leading-[1.05] tracking-tight text-balance md:text-5xl">
                    Yuk, ngobrol soal sesi fotomu
                  </h2>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-lg font-semibold underline decoration-[var(--brand)] decoration-2 underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line leading-relaxed text-[var(--soft)]">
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
                      className="text-sm font-semibold text-[var(--soft)] underline underline-offset-4"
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
          </section>
        </ESection>

        <footer className={WRAP}>
          <div
            className={`${PANEL} flex flex-col items-center gap-3 text-center`}
          >
            <p className="text-[clamp(2.4rem,10vw,7rem)] font-extrabold uppercase leading-none tracking-tight break-words">
              {logoFirst}
              {logoRest.length > 0 && (
                <span className="text-[var(--brand)]">
                  {" "}
                  {logoRest.join(" ")}
                </span>
              )}
            </p>
            <p className="text-sm text-[var(--soft)]">
              © {new Date().getFullYear()} {studio || title}
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
RuangProfile.inlineEditable = true;
