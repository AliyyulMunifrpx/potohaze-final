// Taruh di components/compro/templates/folio-profile.jsx (bersama folio-fx.jsx di folder yang sama)
// Template PRO dengan key "folio". Komponen server; efek mouse ada di komponen klien kecil FolioFx.
// Gaya editorial monokrom: judul serif, kartu hero dengan potret yang menembus tepi atas, kartu kaca,
// angka berhitung naik, pita klien berjalan, galeri bento, proses yang membuka saat disentuh.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto galeri bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.
// Foto sampul paling bagus PNG transparan (potret orang, tanpa latar). Foto biasa juga bisa: pilih "Foto biasa".

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import FolioFx from "./components/folio-fx.jsx";

const FONT_STACK = {
  editorial: {
    display:
      "'Lora', 'Newsreader', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
    body: "'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  sans: {
    display:
      "'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    body: "'Inter', 'DM Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
};

const DEFAULT_COLOR = "#16151a";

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
    "--base": "#f6f6f8",
    "--panel": "#eeeef2",
    "--card": "#ffffff",
    "--fg": "#121214",
    "--muted": "#8a8a93",
    "--soft": "#5b5b64",
    "--line": "rgb(18 18 20 / 0.12)",
    "--hatch": "rgb(18 18 20 / 0.035)",
    colorScheme: "light",
  },
  dark: {
    "--base": "#0b0b0d",
    "--panel": "#151518",
    "--card": "#1b1b20",
    "--fg": "#f4f4f6",
    "--muted": "#7d7d88",
    "--soft": "#b4b4bd",
    "--line": "rgb(244 244 246 / 0.14)",
    "--hatch": "rgb(244 244 246 / 0.035)",
    colorScheme: "dark",
  },
};

/* ---------- GAYA DASAR ---------- */

const WRAP = "mx-auto w-full px-4 md:px-8";
const CARD = "rounded-[1.75rem] border border-[var(--line)] bg-[var(--card)]";
const KICKER =
  "text-xs font-semibold uppercase tracking-[0.28em] text-[var(--muted)]";
const BTN =
  "sv-btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)] shadow-[0_10px_28px_-10px_var(--brand),inset_0_1px_0_rgb(255_255_255/0.22)]`;
const BTN_LINE = `${BTN} border border-[var(--line)] bg-[var(--card)] text-[var(--fg)]`;
const FIELD =
  "rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3.5 text-[var(--fg)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_22%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-medium tracking-tight",
  packagesTitle: "sr-only",
  packageItem: `${CARD} p-7 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none`,
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice:
    "font-[family-name:var(--display)] text-4xl font-medium tracking-tight",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN_LINE} w-full cursor-pointer`,
  label: "text-sm font-semibold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--muted)]",
  packageCard: "rounded-xl border border-[var(--brand)] text-[var(--fg)]",
  alert: "rounded-xl bg-red-500/15 text-red-500",
  button: `${BTN_BRAND} cursor-pointer`,
  success: `${CARD} text-[var(--fg)]`,
};

// pola bento galeri (desktop): lebar kolom x tinggi baris, berulang tiap 6 foto
const BENTO = [
  "md:col-span-2 md:row-span-2",
  "md:col-span-1 md:row-span-1",
  "md:col-span-1 md:row-span-2",
  "md:col-span-1 md:row-span-1",
  "md:col-span-2 md:row-span-1",
  "md:col-span-2 md:row-span-1",
];

// sisa foto di baris terakhir (jumlah bukan kelipatan 6) dilebarkan supaya kotak bento tidak bolong
function spanFor(i, n) {
  const group = Math.floor(i / BENTO.length);
  const left = n - group * BENTO.length;
  const k = i % BENTO.length;
  if (left >= BENTO.length || left === 4) return BENTO[k];
  if (left === 1) return "md:col-span-4";
  if (left === 2) return "md:col-span-2";
  if (left === 3) return k === 0 ? "md:col-span-2" : "md:col-span-1";
  if (left === 5 && k === 4) return "md:col-span-4";
  return BENTO[k];
}

const MOTION_CSS = `
.sv-foto:popover-open { display: grid; }
.sv-foto::backdrop { background: rgb(8 8 10 / .92); backdrop-filter: blur(10px); }
.sv-hatch { background-image: repeating-linear-gradient(135deg, var(--hatch) 0 1px, transparent 1px 5px); }
.sv-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .35) 50%, transparent 65%); translate: -120% 0; }
.sv-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.sv-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.sv-proses:not(:hover) > li:first-child .sv-isi, .sv-proses > li:hover .sv-isi, .sv-proses > li:focus-within .sv-isi { grid-template-rows: 1fr; opacity: 1; }
.sv-proses:hover > li:first-child:not(:hover) .sv-isi { grid-template-rows: 0fr; opacity: 0; }
.sv-isi { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .45s cubic-bezier(.2,.8,.2,1), opacity .35s; }
@media (min-width: 768px) { .sv-isi { grid-template-rows: 0fr; opacity: 0; } }
@media (prefers-reduced-motion: no-preference) {
  .sv-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  .sv-baris { overflow: clip; }
  .sv-baris > span { display: block; animation: sv-naik 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .sv-masuk { animation: sv-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .sv-potret { animation: sv-potret 1.4s cubic-bezier(.2,.8,.2,1) .15s both; }
  .sv-potret-in { transform: translate3d(calc(var(--mx, 0) * -18px), calc(var(--my, 0) * -10px), 0); transition: transform .6s cubic-bezier(.2,.8,.2,1); }
  .sv-kaca { animation: sv-kaca 1.1s cubic-bezier(.2,.8,.2,1) .9s both; }
  .sv-kaca-in { animation: sv-apung 6s ease-in-out 2.2s infinite alternate; }
  .sv-jalan { animation: sv-jalan 38s linear infinite; }
  .sv-jalan-balik { animation: sv-jalan 46s linear infinite reverse; }
  .sv-pita:hover .sv-jalan, .sv-pita:hover .sv-jalan-balik { animation-play-state: paused; }
  .sv-hitung { --n: var(--to); animation: sv-hitung 1.9s cubic-bezier(.2,.8,.2,1) .9s both; counter-reset: sv var(--n); }
  .sv-hitung > b { display: none; }
  .sv-hitung::before { content: counter(sv); }
  .sv-titik { animation: sv-denyut 2.4s ease-out infinite; }
  @supports (animation-timeline: view()) {
    .sv-muncul { animation: sv-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .sv-buka { animation: sv-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
    .sv-geser { animation: sv-geser linear both; animation-timeline: view(); }
    .sv-teks-gulir { animation: sv-sorot linear both; animation-timeline: view(); animation-range: entry 15% cover 55%; color: transparent; background: linear-gradient(180deg, var(--fg) 0%, var(--fg) 38%, var(--muted) 62%, var(--muted) 100%); background-size: 100% 260%; -webkit-background-clip: text; background-clip: text; caret-color: var(--fg); }
    .sv-teks-gulir:focus-within { animation: none; color: var(--fg); background: none; }
    .sv-besar { animation: sv-besar linear both; animation-timeline: view(); }
    .sv-bar { animation: sv-bar linear both; animation-timeline: scroll(root); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes sv-naik { from { translate: 0 110%; } }
@keyframes sv-masuk { from { opacity: 0; translate: 0 36px; } }
@keyframes sv-potret { from { opacity: 0; translate: 60px 0; scale: .96; } }
@keyframes sv-kaca { from { opacity: 0; translate: 0 40px; scale: .96; } }
@keyframes sv-apung { to { translate: 0 -8px; } }
@keyframes sv-jalan { to { translate: -50% 0; } }
@keyframes sv-denyut { 0% { box-shadow: 0 0 0 0 rgb(34 197 94 / .55); } 80%, 100% { box-shadow: 0 0 0 10px rgb(34 197 94 / 0); } }
@keyframes sv-buka { from { clip-path: inset(14% 14% 14% 14% round 1.75rem); opacity: .4; } to { clip-path: inset(0 round 1.75rem); } }
@keyframes sv-geser { from { translate: 0 -7%; } to { translate: 0 7%; } }
@keyframes sv-sorot { from { background-position: 0 100%; } to { background-position: 0 0; } }
@keyframes sv-hitung { from { --n: 0; } }
@keyframes sv-besar { from { translate: 0 12%; opacity: .0; } to { translate: 0 0; opacity: 1; } }
@keyframes sv-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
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
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  );
}

function Heading({ kicker, children }) {
  return (
    <div className="mb-12 flex flex-col items-start gap-4 md:mb-16 md:flex-row md:items-end md:justify-between">
      <h2 className="sv-muncul max-w-2xl font-[family-name:var(--display)] text-4xl font-medium leading-[1.05] tracking-tight text-balance md:text-6xl">
        {children}
      </h2>
      <p className={`${KICKER} sv-muncul flex items-center gap-3`}>
        <span aria-hidden="true" className="h-px w-10 bg-[var(--line)]" />
        {kicker}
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
      <span className="sv-hitung" aria-hidden="true" style={{ "--to": c.num }}>
        <b className="font-[inherit] font-normal">{c.num}</b>
      </span>
      <span aria-hidden="true">{c.post}</span>
    </span>
  );
}

export default function FolioProfile({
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
  const fonts = FONT_STACK[theme.font] ?? FONT_STACK.editorial;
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
  const hasCard = Boolean(
    text(hero.card_title) || text(hero.card_text) || text(hero.card_label),
  );
  const ctaHref = hasBooking
    ? "#paket"
    : wa
      ? `https://wa.me/${wa}`
      : hasContact
        ? "#kontak"
        : "#";

  const nav = [
    about.body || highlights.length > 0 ? ["#tentang", "Tentang"] : null,
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  const marquee =
    brands.length > 0 ? [...brands, ...brands, ...brands, ...brands] : [];

  return (
    <main
      className="sv-hatch relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": inkOn(color),
        "--display": fonts.display,
        fontFamily: fonts.body,
      }}
    >
      <style>{MOTION_CSS}</style>
      <FolioFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="sv-bar pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-[var(--brand)]"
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
              className="h-8 w-auto object-contain"
              emptyClassName="h-8 w-20"
            />
            {!logo && (
              <p className="truncate font-[family-name:var(--display)] text-lg font-semibold tracking-tight">
                {studio || title}
              </p>
            )}
          </div>
          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex justify-end">
            <a
              href={ctaHref}
              data-magnet
              className={`${BTN_BRAND} sv-magnet !px-5 !py-2.5`}
              {...(ctaHref.startsWith("http")
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {hasBooking ? "Booking" : "Hubungi"}
            </a>
          </div>
        </div>
        {nav.length > 0 && (
          <nav className="mt-4 flex gap-6 overflow-x-auto text-sm font-medium md:hidden">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="shrink-0 py-1">
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO: kartu abu dengan potret yang menembus tepi atas, kartu kaca di pojok */}
      <section className={`${WRAP} pt-4 md:pt-10`}>
        <div data-stage className="relative">
          <div
            className={`relative grid min-h-[36rem] items-center rounded-[2rem] bg-[var(--panel)] md:min-h-[34rem] ${cutout ? "md:grid-cols-[1.05fr_1fr]" : "md:grid-cols-[1.1fr_1fr]"}`}
          >
            {/* sisi kanan lebih terang, seperti panggung di belakang potret */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 hidden w-[44%] rounded-r-[2rem] bg-gradient-to-l from-[color-mix(in_srgb,var(--fg)_9%,transparent)] to-transparent md:block"
            />

            <div className="relative z-10 flex flex-col items-start gap-6 px-6 pb-8 pt-12 md:pl-14 md:pr-4 md:py-16">
              <h1 className="font-[family-name:var(--display)] text-[2.9rem] font-medium leading-[1.02] tracking-tight break-words text-balance md:text-[3.7rem]">
                <span className="sv-baris block">
                  <span style={{ "--d": ".15s" }}>
                    <EText
                      as="span"
                      path="hero.title"
                      value={hero.title}
                      label="Judul baris 1"
                      placeholder="Mis. Foto yang bercerita"
                      className="block"
                    />
                  </span>
                </span>
                <span className="sv-baris block text-[var(--muted)]">
                  <span style={{ "--d": ".3s" }}>
                    <EText
                      as="span"
                      path="hero.title_accent"
                      value={hero.title_accent}
                      label="Judul baris 2 (abu-abu)"
                      placeholder="Mis. tanpa pose kaku"
                      className="block"
                    />
                  </span>
                </span>
              </h1>
              <div className="sv-masuk max-w-md" style={{ "--d": ".55s" }}>
                <EText
                  as="p"
                  path="hero.subtitle"
                  value={hero.subtitle}
                  label="Subjudul"
                  placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
                  className="whitespace-pre-line text-lg leading-relaxed text-[var(--soft)]"
                />
              </div>
              <div
                className="sv-masuk flex flex-wrap gap-3"
                style={{ "--d": ".7s" }}
              >
                {gallery.length > 0 && (
                  <a
                    href="#karya"
                    data-magnet
                    className={`${BTN_BRAND} sv-magnet`}
                  >
                    Lihat karya
                  </a>
                )}
                {wa ? (
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-magnet
                    className={`${BTN_LINE} sv-magnet`}
                  >
                    Hubungi kami
                  </a>
                ) : hasContact ? (
                  <a
                    href="#kontak"
                    data-magnet
                    className={`${BTN_LINE} sv-magnet`}
                  >
                    Hubungi kami
                  </a>
                ) : null}
              </div>

              {highlights.length > 0 && (
                <dl
                  className="sv-masuk mt-4 flex flex-wrap gap-x-9 gap-y-4"
                  style={{ "--d": ".85s" }}
                >
                  {highlights.map((item, i) => (
                    <div key={i}>
                      <dt className="font-[family-name:var(--display)] text-4xl font-medium tracking-tight tabular-nums">
                        <Count value={item.value} />
                      </dt>
                      <dd className="mt-1 text-sm text-[var(--soft)]">
                        {text(item.label)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {/* potret: PNG transparan menembus tepi atas kartu; "foto biasa" mengisi kotak kanan */}
            <div
              className={`relative z-0 ${cutout ? "h-[26rem] md:absolute md:bottom-0 md:right-0 md:h-full md:w-[52%]" : "mx-4 mb-4 h-[24rem] md:absolute md:inset-y-4 md:right-4 md:mx-0 md:mb-0 md:h-auto md:w-[46%]"}`}
            >
              <div
                className={`sv-potret absolute inset-0 ${cutout ? "[clip-path:inset(-40%_-10%_0_-10%_round_0_0_2rem_2rem)] md:[clip-path:inset(-40%_-10%_0_-10%_round_0_0_2rem_0)]" : "overflow-clip rounded-[1.5rem]"}`}
              >
                <div className="sv-potret-in absolute inset-0">
                  <EImage
                    path="hero.cover"
                    value={hero.cover}
                    assets={assets}
                    alt={title || studio}
                    wrapperClassName="absolute inset-0"
                    label={
                      cutout
                        ? "Potret (PNG transparan, tanpa latar)"
                        : "Foto sampul"
                    }
                    className={
                      cutout
                        ? "absolute bottom-0 left-1/2 h-full w-auto max-w-full -translate-x-1/2 object-contain object-bottom md:left-auto md:right-[3%] md:h-[106%] md:translate-x-0"
                        : "h-full w-full scale-105 object-cover"
                    }
                    emptyClassName="h-full w-full"
                  />
                </div>
              </div>
            </div>

            {/* kartu kaca */}
            <ESection show={hasCard}>
              <div className="sv-kaca absolute inset-x-4 bottom-4 z-20 md:inset-x-auto md:bottom-10 md:right-12 md:w-[min(26rem,40%)]">
                <div className="sv-kaca-in flex items-end justify-between gap-4 rounded-2xl border border-white/25 bg-[rgb(30_30_34/0.55)] p-5 text-white shadow-[0_24px_60px_-24px_rgb(0_0_0/0.6)] backdrop-blur-xl [-webkit-backdrop-filter:blur(20px)]">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm text-white/70">
                      <span
                        aria-hidden="true"
                        className="sv-titik size-2 rounded-full bg-green-500"
                      />
                      <EText
                        as="span"
                        path="hero.card_label"
                        value={hero.card_label}
                        label="Kartu: label kecil"
                        placeholder="Mis. Slot bulan ini"
                        className=""
                      />
                    </p>
                    <EText
                      as="p"
                      path="hero.card_title"
                      value={hero.card_title}
                      label="Kartu: judul"
                      placeholder="Mis. Tersedia untuk sesi foto"
                      className="mt-1.5 text-lg font-semibold leading-snug"
                    />
                    <EText
                      as="p"
                      path="hero.card_text"
                      value={hero.card_text}
                      label="Kartu: keterangan"
                      placeholder="Mis. Kirim tanggal dan konsepmu, kami balas dengan arahan yang jelas."
                      className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/80"
                    />
                  </div>
                  <a
                    href={ctaHref}
                    aria-label="Mulai booking"
                    data-magnet
                    {...(ctaHref.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="sv-magnet flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-black transition-transform hover:scale-105 active:scale-95"
                  >
                    <Arrow className="size-5" />
                  </a>
                </div>
              </div>
            </ESection>
          </div>
        </div>
      </section>

      {/* PITA KLIEN */}
      <EBlock
        path="hero.brands"
        label="Klien dan kolaborasi"
        empty={brands.length === 0}
        emptyText="Tambah nama klien atau kolaborasi yang tampil berjalan di bawah bagian atas."
      >
        {brands.length > 0 && (
          <div className="sv-pita mt-10 overflow-clip py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] md:mt-14">
            <ul
              className="sv-jalan flex w-max items-center gap-14 pr-14 md:gap-20 md:pr-20"
              aria-label="Klien kami"
            >
              {marquee.map((item, i) => (
                <li
                  key={i}
                  aria-hidden={i >= brands.length ? "true" : undefined}
                  className="flex items-center gap-14 whitespace-nowrap font-[family-name:var(--display)] text-2xl font-medium tracking-tight text-[var(--soft)] md:gap-20 md:text-3xl"
                >
                  {text(item.name)}
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--line)]"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </EBlock>

      <div className={`${WRAP} flex flex-col gap-32 py-24 md:gap-44 md:py-36`}>
        {/* TENTANG: teks menyala dari atas ke bawah saat digulir */}
        <ESection show={Boolean(text(about.body))}>
          <div id="tentang" className="scroll-mt-24">
            <p className={`${KICKER} sv-muncul mb-8 flex items-center gap-3`}>
              <span aria-hidden="true" className="h-px w-10 bg-[var(--line)]" />
              Tentang
            </p>
            <EText
              as="p"
              path="about.body"
              value={about.body}
              label="Tentang kami"
              placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
              className="sv-teks-gulir max-w-5xl whitespace-pre-line font-[family-name:var(--display)] text-3xl font-medium leading-[1.25] tracking-tight md:text-[3.1rem]"
            />
          </div>
        </ESection>

        {/* KARYA: bento, tiap foto membuka dari kotak kecil, isi foto bergeser saat digulir */}
        <ESection show={gallery.length > 0}>
          <div id="karya" className="scroll-mt-24">
            <Heading kicker="Karya">Pilihan karya terbaru</Heading>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-3 md:auto-rows-[15rem] md:grid-cols-4 md:gap-4">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className={`sv-buka ${spanFor(i, gallery.length)} ${i % BENTO.length === 0 || (i === gallery.length - 1 && gallery.length % 2 === 0) ? "col-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/5] md:aspect-auto"}`}
                  >
                    <button
                      type="button"
                      popoverTarget={`folio-foto-${i}`}
                      data-tilt
                      aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                      className="sv-tilt group relative block size-full cursor-zoom-in overflow-clip rounded-[1.75rem] bg-[var(--panel)] text-left"
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="sv-geser size-full scale-[1.16] object-cover transition-transform duration-700 group-hover:scale-[1.24]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />
                      {text(item.caption) && (
                        <span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 text-sm font-semibold text-white opacity-0 translate-y-2 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                          <span className="truncate">{text(item.caption)}</span>
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-black">
                            <Arrow />
                          </span>
                        </span>
                      )}
                    </button>
                    <div
                      id={`folio-foto-${i}`}
                      popover="auto"
                      className="sv-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="max-h-[78svh] w-auto max-w-full rounded-2xl"
                      />
                      <p className="text-center text-sm">
                        {text(item.caption)}
                      </p>
                      <button
                        type="button"
                        popoverTarget={`folio-foto-${i}`}
                        popoverTargetAction="hide"
                        className="cursor-pointer rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-black"
                      >
                        Tutup
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PROSES: baris besar, penjelasan membuka saat disentuh atau difokus */}
        <ESection show={steps.length > 0}>
          <div id="proses" className="scroll-mt-24">
            <Heading kicker="Proses">Dari booking sampai foto jadi</Heading>
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol className="sv-proses border-t border-[var(--line)]">
                {steps.map((item, i) => (
                  <li
                    key={i}
                    tabIndex={0}
                    className="sv-muncul group border-b border-[var(--line)] py-7 outline-none transition-colors md:py-9"
                  >
                    <div className="grid grid-cols-[3rem_1fr_auto] items-start gap-4 md:grid-cols-[6rem_1fr_auto] md:gap-8">
                      <span className="pt-2 font-[family-name:var(--display)] text-sm text-[var(--muted)] tabular-nums md:pt-4">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3 className="font-[family-name:var(--display)] text-3xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-2 group-focus-within:translate-x-2 md:text-5xl">
                          {text(item.title)}
                        </h3>
                        {text(item.text) && (
                          <div className="sv-isi">
                            <div className="overflow-hidden">
                              <p className="max-w-xl whitespace-pre-line pt-4 leading-relaxed text-[var(--soft)]">
                                {text(item.text)}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className="mt-2 hidden size-10 items-center justify-center rounded-xl border border-[var(--line)] transition duration-300 group-hover:rotate-45 group-hover:bg-[var(--brand)] group-hover:text-[var(--on-brand)] md:flex"
                      >
                        <Arrow className="size-4" />
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </EBlock>
          </div>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <div>
            <Heading kicker="Testimoni">Kata mereka</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className="sv-muncul w-[88%] shrink-0 snap-center md:w-[calc((100%-2rem)/3)]"
                  >
                    <figure
                      data-tilt
                      className={`${CARD} sv-tilt relative flex h-full flex-col justify-between gap-10 overflow-clip p-8 ${i === 0 ? "!border-transparent !bg-[var(--brand)] !text-[var(--on-brand)]" : ""}`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -right-2 -top-8 select-none font-[family-name:var(--display)] text-[9rem] leading-none opacity-[0.09]"
                      >
                        ”
                      </span>
                      <blockquote className="relative whitespace-pre-line font-[family-name:var(--display)] text-2xl leading-snug tracking-tight">
                        {text(item.quote)}
                      </blockquote>
                      <figcaption className="relative flex items-center gap-3 text-sm font-semibold">
                        <span
                          aria-hidden="true"
                          className="flex size-9 items-center justify-center rounded-full bg-current/10 text-xs"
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
          <div id="paket" className="scroll-mt-24">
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
                <p className="text-[var(--muted)]">Belum ada paket publik.</p>
              )}
            </ELocked>
          </div>
        </ESection>

        {/* KONTAK + PETA */}
        <ESection show={hasContact}>
          <div id="kontak" className="scroll-mt-24">
            <Heading kicker="Kontak">Datang atau hubungi kami</Heading>
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`${CARD} grid gap-2 overflow-clip md:gap-8 md:p-10  -mx-4 md:mx-0 ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-6 p-6 md:p-0">
                  {" "}
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN_BRAND} sv-magnet`}
                      >
                        WhatsApp
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN_LINE} sv-magnet`}
                      >
                        Instagram
                      </a>
                    )}
                  </div>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all font-[family-name:var(--display)] text-2xl font-medium underline decoration-[var(--line)] decoration-2 underline-offset-8 transition-colors hover:decoration-[var(--brand)]"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line leading-relaxed text-[var(--soft)]">
                      {address}
                    </p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
                    >
                      Buka di Google Maps <Arrow />
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <div className="relative h-[28rem] w-full overflow-clip md:rounded-2xl lg:h-full lg:min-h-[28rem]">
                    <iframe
                      src={mapSrc}
                      title={`Peta lokasi ${studio || title}`}
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        maxWidth: "none",
                        border: 0,
                      }}
                    />
                  </div>
                )}
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer className="flex flex-col gap-6 border-t border-[var(--line)] pt-10">
          <p className="sv-besar font-[family-name:var(--display)] text-[clamp(3rem,13vw,10rem)] font-medium leading-[0.95] tracking-tighter break-words text-[var(--fg)]">
            {studio || title}
          </p>
          <p className="text-sm text-[var(--muted)]">
            © {new Date().getFullYear()} {studio || title}
          </p>
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
FolioProfile.inlineEditable = true;
