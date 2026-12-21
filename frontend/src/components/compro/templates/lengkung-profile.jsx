// Taruh di components/compro/templates/lengkung-profile.jsx (bersama lengkung-fx.jsx di folder yang sama)
// Template PRO dengan key "lengkung". Komponen server; efek mouse ada di komponen klien kecil LengkungFx.
// Gaya krem hangat ala studio foto estetik: judul serif + sans tebal, deretan foto di dalam "kubah" 3D (perspektif asli,
// tengah paling jauh dan kecil, kiri kanan makin dekat dan besar; berputar pelan ikut kursor),
// kartu bento warna tanah, foto yang membuka saat digulir. Animasi masuk dan gulir murni CSS (animation-timeline).
// Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import LengkungFx from "./components/lengkung-fx.jsx";

const FONT_STACK = {
  serif: {
    serif:
      "'Cormorant Garamond', 'Fraunces', 'Lora', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
    sans: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  sans: {
    serif:
      "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    sans: "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
};

const DEFAULT_COLOR = "#2a2926";

// hitam atau putih, mana yang lebih terbaca di atas warna utama (kontras WCAG)
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

// warna kartu bento (bergilir), teks di atasnya, dan teks keterangan
const TINTS = [
  { bg: "#efe6d6", fg: "#2a2926", sub: "#7a6f60" },
  { bg: "#c4ad8f", fg: "#ffffff", sub: "rgb(255 255 255 / 0.7)" },
  { bg: "#5a6b4d", fg: "#ffffff", sub: "rgb(255 255 255 / 0.72)" },
  { bg: "#e4d3bb", fg: "#2a2926", sub: "#6f6252" },
  { bg: "#8a6a4f", fg: "#ffffff", sub: "rgb(255 255 255 / 0.72)" },
  { bg: "#d9dcc6", fg: "#2a2926", sub: "#5f6350" },
];

/* ---------- GAYA DASAR ---------- */

const WRAP = "mx-auto w-full  px-5 md:px-8";
const BTN =
  "lg-btn group relative inline-flex items-center gap-3 overflow-hidden rounded-full py-1.5 pl-5 pr-1.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[var(--brand)] text-[var(--on-brand)]`;
const BTN_LINE = `${BTN} border border-[var(--line)] bg-white/60 text-[var(--ink)]`;
const FIELD =
  "rounded-2xl border border-[var(--line)] bg-white px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_18%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title: "font-[family-name:var(--serif)] text-3xl font-medium tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-[1.75rem] border border-[var(--line)] bg-white/70 p-7 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-bold",
  packagePrice:
    "font-[family-name:var(--serif)] text-5xl font-medium tracking-tight",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[#5a6b4d]",
  selectButton: `${BTN_LINE} !pr-5 w-full justify-center cursor-pointer`,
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

const MOTION_CSS = `
.lg-foto:popover-open { display: grid; }
.lg-foto::backdrop { background: rgb(28 24 18 / .92); backdrop-filter: blur(10px); }
.lg-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .3) 50%, transparent 65%); translate: -120% 0; }
.lg-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.lg-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
/* Kubah 3D: kamera di tengah lingkaran, tiap foto diputar mengelilingi pusat lingkaran lalu dilihat dengan perspektif.
   --w lebar foto, --step sudut antar foto, --r jari-jari kubah, perspective = jarak kamera.
   Angka ini hasil dicocokkan ke desain referensi; kecilkan --r atau --step kalau mau lebih landai. */
.lg-strip { --w: 17vw; --step: 24.5deg; --r: calc(var(--w) * 2.4); display: grid; place-items: center; height: calc(var(--w) * 3.1); perspective: calc(var(--w) * 4); }
@media (min-width: 768px) { .lg-strip { --w: min(10.2vw, 12rem); } }
.lg-ring { grid-area: 1 / 1; width: var(--w); display: grid; transform-style: preserve-3d; transform: translateZ(var(--r)); }
.lg-slot { grid-area: 1 / 1; transform: rotateY(calc(var(--o) * var(--step) * -1 + var(--mx, 0) * 5deg)) translateZ(calc(var(--r) * -1)); transition: transform .7s cubic-bezier(.2,.8,.2,1); }
.lg-kartu { transition: scale .35s cubic-bezier(.2,.8,.2,1); }
.lg-kartu:hover, .lg-kartu:focus-within { scale: 1.07; }
.lg-isi { display: grid; grid-template-rows: 1fr; }
@media (prefers-reduced-motion: no-preference) {
  .lg-naik { animation: lg-naik 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .lg-kartu-masuk { animation: lg-kartu 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(.35s + var(--a) * .09s); }
  .lg-apung { animation: lg-apung 7s ease-in-out infinite alternate; animation-delay: var(--d, 0s); }
  .lg-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  @supports (animation-timeline: view()) {
    .lg-muncul { animation: lg-naik linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .lg-buka { animation: lg-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 75%; }
    .lg-geser { animation: lg-geser linear both; animation-timeline: view(); }
    .lg-judul { animation: lg-judul linear both; animation-timeline: view(); animation-range: entry 0% cover 45%; }
    .lg-hitung { --n: var(--to); animation: lg-hitung linear both; animation-timeline: view(); animation-range: entry 10% entry 90%; counter-reset: lg var(--n); }
    .lg-hitung > b { display: none; }
    .lg-hitung::before { content: counter(lg); }
    .lg-bar { animation: lg-bar linear both; animation-timeline: scroll(root); }
  }
}
@property --n { syntax: "<integer>"; inherits: true; initial-value: 0; }
@keyframes lg-naik { from { opacity: 0; translate: 0 34px; } }
@keyframes lg-kartu { from { opacity: 0; translate: 0 70px; } }
@keyframes lg-apung { to { translate: 0 -10px; } }
@keyframes lg-buka { from { clip-path: inset(18% 12% 18% 12% round 2rem); opacity: .5; } to { clip-path: inset(0 round 2rem); } }
@keyframes lg-geser { from { translate: 0 -7%; } to { translate: 0 7%; } }
@keyframes lg-judul { from { letter-spacing: .06em; opacity: .2; } to { letter-spacing: -0.035em; opacity: 1; } }
@keyframes lg-hitung { from { --n: 0; } }
@keyframes lg-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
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

// kolom bento (dari 3): baris ganjil lebar di kiri, baris genap lebar di kanan
function bentoSpan(i) {
  return i % 4 === 0 || i % 4 === 3 ? "md:col-span-2" : "md:col-span-1";
}

/* ---------- KOMPONEN KECIL ---------- */

// foto layar penuh (Popover API); dipasang di luar elemen yang kena transform supaya aman
function Lightbox({ id, src, caption }) {
  return (
    <div
      id={id}
      popover="auto"
      className="lg-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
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
      <path d="M2.5 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function Pill({ href, tone = "brand", children, external = false }) {
  const dot =
    tone === "brand"
      ? "bg-white/15 text-[var(--on-brand)]"
      : "bg-[var(--brand)] text-[var(--on-brand)]";
  return (
    <a
      href={href}
      data-magnet
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`${tone === "brand" ? BTN_BRAND : BTN_LINE} lg-magnet`}
    >
      {children}
      <span
        className={`flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${dot}`}
      >
        <Arrow />
      </span>
    </a>
  );
}

function Heading({ children, sub }) {
  return (
    <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-4 text-center md:mb-16">
      <h2 className="lg-judul font-[family-name:var(--sans)] text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-balance md:text-6xl">
        {children}
      </h2>
      {sub && <p className="lg-muncul text-[var(--soft)]">{sub}</p>}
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
      <span className="lg-hitung" aria-hidden="true" style={{ "--to": c.num }}>
        <b className="font-[inherit] font-normal">{c.num}</b>
      </span>
      <span aria-hidden="true">{c.post}</span>
    </span>
  );
}

export default function LengkungProfile({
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
  const fonts = FONT_STACK[theme.font] ?? FONT_STACK.serif;

  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title) || text(hero.title_accent);

  const features = list(hero.features).filter((i) => text(i?.title));
  const highlights = list(about.highlights).filter((i) => text(i?.value));
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const collections = list(s.collections?.items).filter((i) => text(i?.title));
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

  const nav = [
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    collections.length > 0 ? ["#koleksi", "Koleksi"] : null,
    steps.length > 0 ? ["#proses", "Proses"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);
  const half = Math.ceil(nav.length / 2);

  // deretan melengkung: paling banyak 9 foto, jumlah ganjil supaya ada satu foto di tengah
  const stripCount = Math.min(gallery.length, 9);
  const strip = gallery.slice(
    0,
    stripCount % 2 === 0 && stripCount > 2 ? stripCount - 1 : stripCount,
  );
  const centre = (strip.length - 1) / 2;
  const rest = gallery.slice(strip.length);

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--cream)] text-[var(--ink)]"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--cream": "#fdf9ec",
        "--ink": "#2a2926",
        "--soft": "#8a8171",
        "--line": "rgb(60 50 30 / 0.16)",
        "--serif": fonts.serif,
        "--sans": fonts.sans,
        colorScheme: "light",
        fontFamily: fonts.sans,
      }}
    >
      <style>{MOTION_CSS}</style>
      <LengkungFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="lg-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5 origin-left bg-[var(--brand)]"
      />

      {/* BAR ATAS */}
      <header className={`${WRAP} py-6`}>
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <nav className="hidden items-center gap-5 text-sm font-semibold md:flex">
            {nav.slice(0, half).map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="transition-opacity hover:opacity-60"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex min-w-0 items-center gap-2">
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
              <p className="truncate text-lg font-extrabold tracking-tight">
                {studio || title}
              </p>
            )}
          </div>
          <div className="flex items-center justify-end gap-5">
            <nav className="hidden items-center gap-5 text-sm font-semibold md:flex">
              {nav.slice(half).map(([href, label]) => (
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
              data-magnet
              {...(ctaExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className={`${BTN_BRAND} lg-magnet !pl-4 !py-1 !text-xs`}
            >
              {hasBooking ? "Booking" : "Hubungi"}
              <span className="flex size-7 items-center justify-center rounded-full bg-white/15">
                <Arrow className="size-3.5" />
              </span>
            </a>
          </div>
        </div>
        {nav.length > 0 && (
          <nav className="mt-4 flex gap-5 overflow-x-auto text-sm font-semibold md:hidden">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="shrink-0 py-1">
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO: judul dua gaya + deretan foto melengkung */}
      <section data-stage className="pb-6 pt-8 md:pt-14">
        <div className={`${WRAP} flex flex-col items-center gap-4 text-center`}>
          <h1 className="flex flex-col items-center gap-1 break-words">
            <span
              className="lg-naik font-[family-name:var(--serif)] text-4xl font-medium tracking-tight md:text-6xl"
              style={{ "--d": ".1s" }}
            >
              <EText
                as="span"
                path="hero.title"
                value={hero.title}
                label="Judul (gaya serif)"
                placeholder="Mis. Potret yang tenang,"
                className=""
              />
            </span>
            <span
              className="lg-naik font-[family-name:var(--sans)] text-[2.2rem] font-extrabold leading-[1.05] tracking-[-0.04em] text-balance md:text-6xl"
              style={{ "--d": ".25s" }}
            >
              <EText
                as="span"
                path="hero.title_accent"
                value={hero.title_accent}
                label="Judul (gaya tebal)"
                placeholder="Mis. Hangat untuk Setiap Cerita"
                className=""
              />
            </span>
          </h1>
          <div className="lg-naik max-w-md" style={{ "--d": ".4s" }}>
            <EText
              as="p"
              path="hero.subtitle"
              value={hero.subtitle}
              label="Subjudul"
              placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
              className="whitespace-pre-line text-sm leading-relaxed text-[var(--soft)] md:text-base"
            />
          </div>
          <div className="lg-naik pt-2" style={{ "--d": ".55s" }}>
            <Pill href={ctaHref} external={ctaExternal}>
              {hasBooking ? "Booking sekarang" : "Hubungi kami"}
            </Pill>
          </div>
        </div>

        <div id="karya" className="mt-12 scroll-mt-10 md:mt-16">
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri (7 sampai 9 foto paling bagus)."
          >
            {strip.length > 0 && (
              <>
                <div className="lg-strip">
                  <ul className="lg-ring">
                    {strip.map((item, i) => {
                      const o = i - centre;
                      return (
                        <li
                          key={`${item.image}-${i}`}
                          className="lg-slot"
                          style={{ "--o": o, "--a": Math.abs(o) }}
                        >
                          <div className="lg-kartu-masuk">
                            <div
                              className="lg-apung"
                              style={{ "--d": `${i * -1.1}s` }}
                            >
                              <div className="lg-kartu">
                                <button
                                  type="button"
                                  popoverTarget={`lengkung-foto-${i}`}
                                  aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                                  className="block aspect-[3/4] w-full cursor-zoom-in overflow-clip rounded-[1.1rem] shadow-[0_18px_40px_-22px_rgb(40_30_10/0.6)]"
                                >
                                  <img
                                    src={assets[item.image]}
                                    alt={text(item.caption)}
                                    loading="lazy"
                                    className="size-full object-cover"
                                  />
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                {strip.map((item, i) => (
                  <Lightbox
                    key={`${item.image}-${i}`}
                    id={`lengkung-foto-${i}`}
                    src={assets[item.image]}
                    caption={text(item.caption)}
                  />
                ))}
              </>
            )}
          </EBlock>
        </div>

        <EBlock
          path="hero.features"
          label="Tiga poin di bawah foto"
          empty={features.length === 0}
          emptyText="Tambah 3 poin singkat, mis. Kolase foto, Minimalis, Alam."
        >
          {features.length > 0 && (
            <ul
              className={`${WRAP} mt-10 grid gap-8 md:mt-12 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]`}
              style={{ "--n": features.length }}
            >
              {features.map((item, i) => (
                <li
                  key={i}
                  className={`lg-muncul text-center md:px-6 ${i > 0 ? "md:border-l md:border-[var(--line)]" : ""}`}
                >
                  <h3 className="text-sm font-bold">{text(item.title)}</h3>
                  {text(item.text) && (
                    <p className="mx-auto mt-2 max-w-[17rem] whitespace-pre-line text-xs leading-relaxed text-[var(--soft)]">
                      {text(item.text)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </EBlock>
      </section>

      <div className="flex flex-col gap-28 py-24 md:gap-44 md:py-36">
        {/* TENTANG */}
        <ESection show={hasAbout}>
          <div className={WRAP}>
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
              <h2 className="lg-judul font-[family-name:var(--sans)] text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-balance md:text-6xl">
                <EText
                  as="span"
                  path="about.heading"
                  value={about.heading}
                  label="Judul tentang"
                  placeholder="Mis. Setiap foto punya prosesnya sendiri"
                  className=""
                />
              </h2>
              <div className="lg-muncul">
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
            <EBlock
              path="about.highlights"
              label="Angka singkat"
              empty={highlights.length === 0}
              emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
            >
              {highlights.length > 0 && (
                <dl
                  className="mx-auto mt-14 grid max-w-3xl gap-y-8 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                  style={{ "--n": Math.min(highlights.length, 3) }}
                >
                  {highlights.slice(0, 3).map((item, i) => (
                    <div
                      key={i}
                      className={`lg-muncul text-center ${i > 0 ? "md:border-l md:border-[var(--line)]" : ""}`}
                    >
                      <dt className="font-[family-name:var(--serif)] text-5xl font-medium tracking-tight tabular-nums md:text-6xl">
                        <Count value={item.value} />
                      </dt>
                      <dd className="mt-1 text-sm text-[var(--soft)]">
                        {text(item.label)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </EBlock>
          </div>
        </ESection>

        {/* KOLEKSI: kartu bento warna tanah, foto penuh atau potongan PNG */}
        <ESection show={collections.length > 0}>
          <div id="koleksi" className={`${WRAP} scroll-mt-24`}>
            <Heading sub="Pilih gaya yang paling kamu suka.">
              Koleksi kami
            </Heading>
            <EBlock
              path="collections.items"
              label="Koleksi"
              empty={collections.length === 0}
              emptyText="Tambah koleksi, mis. Nature Ambience, Minimalist Design."
            >
              <ul className="grid gap-4 md:grid-cols-3">
                {collections.map((item, i) => {
                  const t = TINTS[i % TINTS.length];
                  const img =
                    item.image && assets[item.image]
                      ? assets[item.image]
                      : null;
                  const full = img && item.style !== "cutout";
                  const cut = img && item.style === "cutout";
                  return (
                    <li key={i} className={`lg-buka ${bentoSpan(i)}`}>
                      <div
                        data-tilt
                        className="lg-tilt group relative isolate flex min-h-[15rem] items-end overflow-clip rounded-[2rem] p-6 md:min-h-[17rem] md:p-8"
                        style={{
                          background: t.bg,
                          color: full ? "#ffffff" : t.fg,
                        }}
                      >
                        {full && (
                          <>
                            <img
                              src={img}
                              alt=""
                              loading="lazy"
                              className="lg-geser absolute inset-0 -z-10 size-full scale-[1.15] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
                            />
                          </>
                        )}
                        {cut && (
                          <img
                            src={img}
                            alt=""
                            loading="lazy"
                            className="absolute bottom-0 right-4 -z-0 h-[92%] w-auto max-w-[55%] object-contain object-bottom transition-transform duration-700 group-hover:scale-105 md:right-8"
                          />
                        )}
                        <div
                          className={`relative z-10 ${cut ? "max-w-[55%]" : "max-w-sm"}`}
                        >
                          <h3 className="text-xl font-bold tracking-tight md:text-2xl">
                            {text(item.title)}
                          </h3>
                          {text(item.text) && (
                            <p
                              className="mt-2 whitespace-pre-line text-sm leading-relaxed"
                              style={{
                                color: full ? "rgb(255 255 255 / 0.8)" : t.sub,
                              }}
                            >
                              {text(item.text)}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* FOTO LAINNYA (di luar deretan melengkung) */}
        <ESection show={rest.length > 0}>
          <div className={WRAP}>
            <Heading>Lebih banyak karya</Heading>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {rest.map((item, j) => {
                const i = strip.length + j;
                return (
                  <li key={`${item.image}-${i}`} className="lg-buka">
                    <button
                      type="button"
                      popoverTarget={`lengkung-foto-${i}`}
                      aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                      className="group block w-full cursor-zoom-in overflow-clip rounded-[2rem] text-left"
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="lg-geser aspect-[4/5] w-full scale-[1.15] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                      />
                    </button>
                    <Lightbox
                      id={`lengkung-foto-${i}`}
                      src={assets[item.image]}
                      caption={text(item.caption)}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </ESection>

        {/* PROSES */}
        <ESection show={steps.length > 0}>
          <div id="proses" className={`${WRAP} scroll-mt-24`}>
            <Heading sub="Dari obrolan pertama sampai foto sampai di tanganmu.">
              Proses yang dinikmati
            </Heading>
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol
                className="grid gap-px overflow-clip rounded-[2rem] border border-[var(--line)] bg-[var(--line)] md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(steps.length, 4) }}
              >
                {steps.map((item, i) => (
                  <li
                    key={i}
                    className="lg-muncul group bg-[var(--cream)] p-7 transition-colors duration-300 hover:bg-[#f4ecd6] md:p-8"
                  >
                    <span className="font-[family-name:var(--serif)] text-6xl font-medium leading-none tracking-tight text-[var(--soft)] opacity-50 transition-opacity duration-300 group-hover:opacity-100">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-8 text-lg font-bold">
                      {text(item.title)}
                    </h3>
                    {text(item.text) && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--soft)]">
                        {text(item.text)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </EBlock>
          </div>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <div className={WRAP}>
            <Heading>Kata mereka</Heading>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="grid gap-4 md:grid-cols-3">
                {testimonials.map((item, i) => {
                  const t = TINTS[[2, 0, 1][i % 3]];
                  return (
                    <li key={i} className="lg-muncul">
                      <figure
                        data-tilt
                        className="lg-tilt flex h-full flex-col justify-between gap-10 rounded-[2rem] p-7 md:p-8"
                        style={{ background: t.bg, color: t.fg }}
                      >
                        <blockquote className="whitespace-pre-line font-[family-name:var(--serif)] text-2xl font-medium leading-snug tracking-tight">
                          “{text(item.quote)}”
                        </blockquote>
                        <figcaption className="text-sm font-bold">
                          {text(item.name)}
                        </figcaption>
                      </figure>
                    </li>
                  );
                })}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <div id="paket" className={`${WRAP} scroll-mt-24`}>
            <Heading>Pilih paket yang sesuai</Heading>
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
                className={`lg-muncul grid gap-10 rounded-[2.25rem] bg-[#5a6b4d] p-7 text-white md:p-12 ${mapSrc ? "lg:grid-cols-[1fr_1.3fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-6">
                  <h2 className="font-[family-name:var(--sans)] text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] text-balance md:text-5xl">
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
                    <p className="max-w-xs whitespace-pre-line leading-relaxed text-white/75">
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
                        className={`${BTN} lg-magnet bg-[#fdf9ec] text-[var(--ink)]`}
                      >
                        WhatsApp
                        <span className="flex size-9 items-center justify-center rounded-full bg-[var(--ink)] text-white">
                          <Arrow />
                        </span>
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-magnet
                        className={`${BTN} lg-magnet border border-white/40 text-white`}
                      >
                        Instagram
                        <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
                          <Arrow />
                        </span>
                      </a>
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
                    className="aspect-[4/3] w-full rounded-3xl border-0 sepia-[.3] transition-[filter] duration-500 hover:sepia-0"
                  />
                )}
              </div>
            </EBlock>
          </div>
        </ESection>

        <footer
          className={`${WRAP} flex flex-col items-center gap-3 text-center`}
        >
          <p className="font-[family-name:var(--serif)] text-[clamp(2.6rem,11vw,8rem)] font-medium leading-none tracking-tight break-words text-[var(--ink)]/85">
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
LengkungProfile.inlineEditable = true;
