// Taruh di components/compro/templates/kisah-profile.jsx (bersama kisah-fx.jsx di folder yang sama)
// Template PRO dengan key "kisah". Komponen server; efek mouse ada di komponen klien kecil KisahFx.
// Gaya fotografer pernikahan yang bersih: judul tebal merapat, nama tulisan tangan yang "tertulis" saat dibuka,
// deretan foto tegak yang melebar saat di-hover (hitam-putih jadi berwarna), pita layanan berjalan, kartu hitam "kenapa saya",
// galeri masonry, testimoni geser, FAQ yang membuka halus, footer hitam.
// Animasi masuk dan gulir murni CSS (animation-timeline). Foto bisa diklik jadi layar penuh (Popover API).
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";
import KisahFx from "./components/kisah-fx.jsx";

const FONT_STACK = {
  sans: "'Inter Tight', 'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif:
    "'Fraunces', 'Lora', ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};
const SCRIPT =
  "'Mrs Saint Delafield', 'Herr Von Muellerhoff', 'Homemade Apple', 'Snell Roundhand', 'Brush Script MT', cursive";
const BODY =
  "'Inter', 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const DEFAULT_COLOR = "#111111";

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
const LABEL = "flex items-center gap-2 text-xs font-medium text-[var(--soft)]";
const BTN =
  "ks-btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg px-5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand)]";
const BTN_BRAND = `${BTN} bg-[linear-gradient(180deg,color-mix(in_srgb,var(--brand)_80%,#fff),var(--brand))] text-[var(--on-brand)] shadow-[0_8px_20px_-10px_var(--brand),inset_0_1px_0_rgb(255_255_255/0.3)]`;
const BTN_LINE = `${BTN} border border-[var(--line)] bg-white text-[var(--ink)]`;
const FIELD =
  "rounded-xl border border-[var(--line)] bg-white px-4 py-3.5 text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand)_16%,transparent)]";

const BOOKING_CLASSES = {
  section: "gap-14",
  title:
    "font-[family-name:var(--display)] text-3xl font-bold tracking-[-0.04em]",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-2xl border border-[var(--line)] bg-white p-7 gap-4 transition-transform hover:-translate-y-1.5 motion-reduce:transform-none",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-md bg-[var(--brand)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice:
    "font-[family-name:var(--display)] text-4xl font-bold tracking-[-0.04em]",
  packageItems:
    "list-disc pl-5 text-sm leading-8 text-[var(--soft)] marker:text-[var(--brand)]",
  selectButton: `${BTN_LINE} w-full cursor-pointer`,
  label: "text-sm font-semibold text-[var(--soft)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-600",
  hint: "text-[var(--soft)]",
  packageCard: "rounded-xl border border-[var(--brand)] text-[var(--ink)]",
  alert: "rounded-xl bg-red-500/15 text-red-600",
  button: `${BTN_BRAND} cursor-pointer`,
  success: "rounded-xl border border-[var(--line)] bg-white text-[var(--ink)]",
};

// tinggi foto masonry (rasio) bergilir supaya kolom tidak rata
const MASONRY = [
  "aspect-[3/4]",
  "aspect-[4/5]",
  "aspect-square",
  "aspect-[3/4.4]",
  "aspect-[4/5.2]",
  "aspect-[1/1.15]",
];

const MOTION_CSS = `
.ks-foto:popover-open { display: grid; }
.ks-foto::backdrop { background: rgb(8 8 8 / .94); backdrop-filter: blur(10px); }
.ks-btn::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / .35) 50%, transparent 65%); translate: -120% 0; }
.ks-btn:hover::after { translate: 120% 0; transition: translate .7s ease; }
.ks-magnet { translate: var(--tx, 0) var(--ty, 0); transition: translate .25s cubic-bezier(.2,.8,.2,1); }
.ks-strip > li { flex: 1 1 0; min-width: 0; transition: flex-grow .7s cubic-bezier(.2,.8,.2,1); }
.ks-strip > li:first-child { flex-grow: 3.4; }
.ks-strip:hover > li, .ks-strip:focus-within > li { flex-grow: 1; }
.ks-strip:hover > li:hover, .ks-strip:focus-within > li:focus-within { flex-grow: 3.4; }
.ks-strip > li img { filter: grayscale(1); transition: filter .7s, scale .9s cubic-bezier(.2,.8,.2,1); }
.ks-strip > li:first-child img, .ks-strip:hover > li:hover img, .ks-strip:focus-within > li:focus-within img { filter: none; }
.ks-strip:hover > li:first-child:not(:hover) img, .ks-strip:focus-within > li:first-child:not(:focus-within) img { filter: grayscale(1); }
.ks-strip > li:hover img { scale: 1.04; }
.ks-strip .ks-cap { opacity: 0; translate: 0 8px; transition: opacity .5s .15s, translate .5s .15s; }
.ks-strip > li:first-child .ks-cap, .ks-strip:hover > li:hover .ks-cap, .ks-strip:focus-within > li:focus-within .ks-cap { opacity: 1; translate: 0 0; }
.ks-strip:hover > li:first-child:not(:hover) .ks-cap, .ks-strip:focus-within > li:first-child:not(:focus-within) .ks-cap { opacity: 0; translate: 0 8px; }
.ks-tanya { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .4s cubic-bezier(.2,.8,.2,1); }
details[open] > .ks-tanya { grid-template-rows: 1fr; }
details[open] .ks-plus { rotate: 45deg; }
details > summary { list-style: none; }
details > summary::-webkit-details-marker { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .ks-baris { overflow: clip; padding-bottom: .1em; margin-bottom: -.1em; }
  .ks-baris > span { display: block; animation: ks-naik 1.1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .ks-masuk { animation: ks-masuk 1s cubic-bezier(.2,.8,.2,1) both; animation-delay: var(--d, 0s); }
  .ks-tulis { animation: ks-tulis 2.2s cubic-bezier(.5,0,.2,1) .2s both; }
  .ks-strip-masuk { animation: ks-strip 1.2s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(.3s + var(--i) * .1s); }
  .ks-jalan { animation: ks-jalan 38s linear infinite; }
  .ks-pita:hover .ks-jalan { animation-play-state: paused; }
  .ks-tilt { transform: perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
  .ks-apung { animation: ks-apung 6s ease-in-out infinite alternate; animation-delay: var(--d, 0s); }
  @supports (animation-timeline: view()) {
    .ks-muncul { animation: ks-masuk linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    .ks-buka { animation: ks-buka linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
    .ks-geser { animation: ks-geser linear both; animation-timeline: view(); }
    .ks-sorot { animation: ks-sorot linear both; animation-timeline: view(); animation-range: entry 15% cover 50%; color: transparent; background: linear-gradient(180deg, var(--ink) 0%, var(--ink) 38%, #c9c9cf 62%, #c9c9cf 100%); background-size: 100% 260%; -webkit-background-clip: text; background-clip: text; caret-color: var(--ink); }
    .ks-sorot:focus-within { animation: none; color: var(--ink); background: none; }
    .ks-besar { animation: ks-besar linear both; animation-timeline: view(); }
    .ks-bar { animation: ks-bar linear both; animation-timeline: scroll(root); }
  }
}
@keyframes ks-naik { from { translate: 0 110%; } }
@keyframes ks-masuk { from { opacity: 0; translate: 0 28px; } }
@keyframes ks-tulis { from { clip-path: inset(-20% 100% -20% 0); } to { clip-path: inset(-20% -2% -20% 0); } }
@keyframes ks-strip { from { opacity: 0; translate: 0 60px; clip-path: inset(30% 0 0 0 round 1.5rem); } }
@keyframes ks-jalan { to { translate: -50% 0; } }
@keyframes ks-apung { to { translate: 0 -8px; } }
@keyframes ks-buka { from { clip-path: inset(12% 8% 12% 8% round 1rem); opacity: .4; } to { clip-path: inset(0 round 0rem); } }
@keyframes ks-geser { from { translate: 0 -6%; } to { translate: 0 6%; } }
@keyframes ks-sorot { from { background-position: 0 100%; } to { background-position: 0 0; } }
@keyframes ks-besar { from { translate: 0 16%; opacity: 0; } to { translate: 0 0; opacity: 1; } }
@keyframes ks-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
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

function Box({ className = "size-2.5" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block border border-current ${className}`}
    />
  );
}

function Label({ children }) {
  return (
    <p className={`${LABEL} ks-muncul`}>
      <Box />
      {children}
    </p>
  );
}

function Heading({ children, sub }) {
  return (
    <div className="mb-10 flex max-w-xl flex-col gap-3 md:mb-14">
      <h2 className="ks-muncul font-[family-name:var(--display)] text-4xl font-bold leading-[1] tracking-[-0.045em] text-balance md:text-5xl">
        {children}
      </h2>
      {sub && (
        <p className="ks-muncul text-sm leading-relaxed text-[var(--soft)]">
          {sub}
        </p>
      )}
    </div>
  );
}

function Lightbox({ id, src, caption }) {
  return (
    <div
      id={id}
      popover="auto"
      className="ks-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-4 border-0 bg-transparent p-0 text-white"
    >
      <img
        src={src}
        alt={caption}
        loading="lazy"
        className="max-h-[78svh] w-auto max-w-full rounded-2xl"
      />
      <p className="text-center text-sm">{caption}</p>
      <button
        type="button"
        popoverTarget={id}
        popoverTargetAction="hide"
        className="cursor-pointer rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black"
      >
        Tutup
      </button>
    </div>
  );
}

export default function KisahProfile({
  content,
  assets = {},
  publicPackages = [],
  bookingForm = null,
}) {
  const theme = content?.theme ?? {};
  const s = content?.sections ?? {};
  const hero = s.hero ?? {};
  const about = s.about ?? {};
  const faq = s.faq ?? {};
  const contact = s.contact ?? {};

  const color = /^#[0-9a-fA-F]{6}$/.test(theme.primary_color ?? "")
    ? theme.primary_color
    : DEFAULT_COLOR;
  const display = FONT_STACK[theme.font] ?? FONT_STACK.sans;

  const logo = theme.logo ? assets[theme.logo] : null;
  const name = text(hero.name) || text(hero.title);
  const title = text(hero.title);

  const slides = list(hero.slides)
    .filter((i) => i?.image && assets[i.image])
    .slice(0, 6);
  const services = list(hero.services).filter((i) => text(i?.name));
  const why = list(s.why?.items).filter((i) => text(i?.text) || text(i?.label));
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const testimonials = list(s.testimonials?.items).filter((i) =>
    text(i?.quote),
  );
  const questions = list(faq.items).filter((i) => text(i?.q));
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);
  const avatar = about.photo ? assets[about.photo] : null;

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const mapSrc = mapEmbedSrc(contact.map_embed) || mapFromAddress(address);
  const mapLink = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : "";
  const hasContact = Boolean(wa || email || instagram || address || mapSrc);
  const ctaHref = hasBooking
    ? "#paket"
    : wa
      ? `https://wa.me/${wa}`
      : hasContact
        ? "#kontak"
        : "#";
  const ctaExternal = ctaHref.startsWith("http");
  const reviewCount = text(hero.review_count);

  const nav = [
    gallery.length > 0 ? ["#karya", "Karya"] : null,
    text(about.body) ? ["#tentang", "Tentang"] : null,
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  const marquee =
    services.length > 0
      ? [...services, ...services, ...services, ...services]
      : [];

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-white text-[var(--ink)]"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        "--ink": "#0d0d0f",
        "--soft": "#6d6d75",
        "--line": "rgb(13 13 15 / 0.13)",
        "--display": display,
        "--script": SCRIPT,
        colorScheme: "light",
        fontFamily: BODY,
      }}
    >
      <style>{MOTION_CSS}</style>
      <KisahFx />

      {/* garis kemajuan gulir */}
      <div
        aria-hidden="true"
        className="ks-bar pointer-events-none absolute inset-x-0 top-0 z-30 h-0.5 origin-left bg-[var(--brand)]"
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
              <p className="ks-tulis truncate text-[1.45rem] leading-none md:text-[1.9rem] [font-family:var(--script)]">
                {name}
              </p>
            )}
          </div>
          <nav className="flex shrink-0 items-center gap-3.5 text-xs font-semibold md:gap-9 md:text-sm">
            {nav.slice(0, 3).map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="transition-opacity hover:opacity-55"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className={`${WRAP} pt-6 md:pt-12`}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <h1 className="max-w-3xl font-[family-name:var(--display)] text-[2.7rem] font-bold leading-[0.98] tracking-[-0.05em] text-balance break-words md:text-[4.6rem]">
            <span className="ks-baris block">
              <span style={{ "--d": ".1s" }}>
                <EText
                  as="span"
                  path="hero.title"
                  value={hero.title}
                  label="Judul besar"
                  placeholder="Mis. Abadi. Penuh rasa. Tak terlupakan."
                  className=""
                />
              </span>
            </span>
          </h1>
          <div
            className="ks-masuk flex max-w-xs shrink-0 flex-col items-start gap-4 md:items-end md:text-right"
            style={{ "--d": ".5s" }}
          >
            <EText
              as="p"
              path="hero.subtitle"
              value={hero.subtitle}
              label="Kalimat pendek"
              placeholder="Mis. Setiap momen punya cerita, biarkan kami menangkapnya."
              className="whitespace-pre-line text-sm leading-relaxed"
            />
            <a
              href={ctaHref}
              data-magnet
              {...(ctaExternal
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className={`${BTN_BRAND} ks-magnet`}
            >
              {hasBooking ? "Pesan tanggal" : "Hubungi kami"}
            </a>
          </div>
        </div>

        <EBlock
          path="hero.slides"
          label="Foto utama (deretan tegak)"
          empty={slides.length === 0}
          emptyText="Tambah 4 sampai 6 foto utama. Foto pertama tampil lebar."
        >
          {slides.length > 0 && (
            <ul className="ks-strip mt-10 flex h-[22rem] gap-2.5 md:mt-14 md:h-[27rem] md:gap-3">
              {slides.map((item, i) => (
                <li key={`${item.image}-${i}`} style={{ "--i": i }}>
                  <div
                    className="ks-strip-masuk size-full"
                    style={{ "--i": i }}
                  >
                    <button
                      type="button"
                      popoverTarget={`kisah-s-${i}`}
                      aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                      className="relative block size-full cursor-zoom-in overflow-clip rounded-[1.4rem] text-left md:rounded-[1.75rem]"
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading={i === 0 ? "eager" : "lazy"}
                        className="size-full object-cover"
                      />
                      {text(item.caption) && (
                        <span className="ks-cap absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-5 pt-16 text-sm font-semibold text-white">
                          {text(item.caption)}
                          {text(item.year) && (
                            <span className="mt-0.5 block text-xs font-normal text-white/70">
                              {text(item.year)}
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </div>
                  <Lightbox
                    id={`kisah-s-${i}`}
                    src={assets[item.image]}
                    caption={text(item.caption)}
                  />
                </li>
              ))}
            </ul>
          )}
        </EBlock>

        <div
          className="ks-masuk mt-4 flex items-center justify-end gap-2 text-xs text-[var(--soft)]"
          style={{ "--d": "1.2s" }}
        >
          <ESection show={Boolean(reviewCount)}>
            <span className="font-medium">
              <EText
                as="span"
                path="hero.review_count"
                value={hero.review_count}
                label="Jumlah ulasan"
                placeholder="Mis. +120"
                className=""
              />
            </span>
            <span
              aria-hidden="true"
              className="tracking-[0.15em] text-[#e8b23b]"
            >
              ★★★★★
            </span>
            <span>ulasan klien</span>
          </ESection>
        </div>
      </section>

      <div className="flex flex-col gap-28 py-20 md:gap-44 md:py-32">
        {/* TENTANG */}
        <ESection show={Boolean(text(about.body))}>
          <div id="tentang" className={`${WRAP} scroll-mt-10`}>
            <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
              <Label>tentang saya</Label>
              <div className="flex max-w-2xl flex-col items-start gap-6">
                <EText
                  as="p"
                  path="about.body"
                  value={about.body}
                  label="Tentang kami"
                  placeholder="Mis. Hai, aku Alex. Sudah lebih dari sepuluh tahun aku memotret pernikahan karena percaya kisah cintamu pantas diingat persis seperti rasanya."
                  className="ks-sorot whitespace-pre-line font-[family-name:var(--display)] text-2xl font-bold leading-[1.18] tracking-[-0.035em] md:text-[2.2rem]"
                />
                <div className="ks-muncul flex items-center gap-3 text-xs">
                  <EImage
                    path="about.photo"
                    value={about.photo}
                    assets={assets}
                    alt={name}
                    label="Foto profil (bulat)"
                    className="size-9 rounded-full object-cover"
                    emptyClassName="size-9 rounded-full"
                  />
                  {nav.some(([h]) => h === "#kontak") && (
                    <a
                      href="#kontak"
                      className="font-semibold uppercase tracking-wide underline underline-offset-4"
                    >
                      Kenalan lebih jauh
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ESection>
      </div>

      {/* PITA LAYANAN */}
      <EBlock
        path="hero.services"
        label="Pita layanan"
        empty={services.length === 0}
        emptyText="Tambah layanan yang tampil berjalan, mis. Wedding, Pre-wedding, Engagement."
      >
        {services.length > 0 && (
          <div className="ks-pita -mt-8 overflow-clip border-y border-[var(--line)] py-4 md:-mt-16 md:py-5">
            <ul
              className="ks-jalan flex w-max items-center"
              aria-label="Layanan"
            >
              {marquee.map((item, i) => (
                <li
                  key={i}
                  aria-hidden={i >= services.length ? "true" : undefined}
                  className="flex items-center gap-8 whitespace-nowrap pr-8 font-[family-name:var(--display)] text-2xl font-extrabold uppercase tracking-[-0.03em] md:gap-12 md:pr-12 md:text-4xl"
                >
                  {text(item.name)}
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-[var(--ink)]"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </EBlock>

      <div className="flex flex-col gap-28 py-24 md:gap-44 md:py-36">
        {/* KENAPA SAYA */}
        <ESection show={why.length > 0}>
          <div className={WRAP}>
            <Label>kenapa saya</Label>
            <EBlock
              path="why.items"
              label="Kenapa memilih kami"
              empty={why.length === 0}
              emptyText="Tambah 3 kartu alasan, mis. Mudah diajak kerja sama."
            >
              <ul className="mt-8 grid gap-4 md:grid-cols-3">
                {why.map((item, i) => (
                  <li key={i} className="ks-muncul">
                    <div
                      data-tilt
                      className="ks-tilt flex h-full min-h-[22rem] flex-col justify-between gap-6 rounded-2xl bg-[#0d0d0f] p-3 text-white"
                    >
                      <p className="mx-auto w-full rounded-md bg-white px-3 py-1.5 text-center text-xs font-semibold text-[var(--ink)]">
                        {text(item.label)}
                      </p>
                      <div className="flex flex-1 items-center justify-center">
                        {item.image && assets[item.image] ? (
                          <div
                            className="ks-apung"
                            style={{ "--d": `${i * -1.4}s` }}
                          >
                            <img
                              src={assets[item.image]}
                              alt=""
                              loading="lazy"
                              className="max-h-44 w-auto object-contain drop-shadow-[0_20px_30px_rgb(255_255_255/0.12)]"
                            />
                          </div>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="font-[family-name:var(--display)] text-8xl font-bold tracking-tighter text-white/15"
                          >
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        )}
                      </div>
                      <p className="px-1 pb-1 text-xs leading-relaxed text-white/70">
                        {text(item.text)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* KARYA: masonry tiga kolom */}
        <ESection show={gallery.length > 0}>
          <div id="karya" className={`${WRAP} scroll-mt-10`}>
            <Label>karya</Label>
            <div className="mt-6">
              <Heading sub={text(s.gallery?.intro) || undefined}>
                <EText
                  as="span"
                  path="gallery.heading"
                  value={s.gallery?.heading}
                  label="Judul galeri"
                  placeholder="Mis. Abadikan momen terbaikmu"
                  className=""
                />
              </Heading>
            </div>
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="columns-2 gap-3 md:columns-3 md:gap-4 [&>li]:mb-3 md:[&>li]:mb-4">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className="ks-buka break-inside-avoid"
                  >
                    <button
                      type="button"
                      popoverTarget={`kisah-w-${i}`}
                      aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                      className={`group relative block w-full cursor-zoom-in overflow-clip rounded-lg ${MASONRY[i % MASONRY.length]}`}
                    >
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="ks-geser size-full scale-[1.14] object-cover transition-transform duration-700 group-hover:scale-[1.22]"
                      />
                      <span className="absolute bottom-2 left-2 rounded bg-white/85 px-1.5 py-0.5 text-[0.65rem] font-semibold tabular-nums backdrop-blur-sm">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {text(item.caption) && (
                        <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/60 to-transparent p-4 pt-10 text-left text-sm font-semibold text-white transition-transform duration-300 group-hover:translate-y-0">
                          {text(item.caption)}
                        </span>
                      )}
                    </button>
                    <Lightbox
                      id={`kisah-w-${i}`}
                      src={assets[item.image]}
                      caption={text(item.caption)}
                    />
                  </li>
                ))}
              </ul>
            </EBlock>
          </div>
        </ESection>

        {/* TESTIMONI: geser mendatar, satu kutipan besar per layar */}
        <ESection show={testimonials.length > 0}>
          <div className={WRAP}>
            <Label>testimoni</Label>
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul className="mt-8 flex snap-x snap-mandatory overflow-x-auto">
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className="ks-muncul grid w-full shrink-0 snap-center gap-8 md:grid-cols-[1fr_2fr]"
                  >
                    <p
                      aria-hidden="true"
                      className="hidden text-xs text-[var(--soft)] md:block"
                    >
                      {String(i + 1).padStart(2, "0")} /{" "}
                      {String(testimonials.length).padStart(2, "0")}
                    </p>
                    <figure className="flex max-w-2xl flex-col items-start gap-6">
                      <blockquote className="whitespace-pre-line font-[family-name:var(--display)] text-2xl font-bold leading-[1.15] tracking-[-0.035em] md:text-[2.4rem]">
                        “{text(item.quote)}”
                      </blockquote>
                      <figcaption className="flex items-center gap-3 text-xs">
                        <span
                          aria-hidden="true"
                          className="flex size-9 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-semibold text-white"
                        >
                          {text(item.name).slice(0, 1).toUpperCase()}
                        </span>
                        <span className="font-semibold">{text(item.name)}</span>
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </EBlock>
            {testimonials.length > 1 && (
              <p className="mt-6 text-xs text-[var(--soft)]">
                Geser untuk melihat ulasan lain →
              </p>
            )}
          </div>
        </ESection>

        {/* FAQ */}
        <ESection show={questions.length > 0}>
          <div className={WRAP}>
            <div className="grid gap-10 md:grid-cols-[1fr_1.35fr]">
              <div>
                <Label>tanya jawab</Label>
                <h2 className="ks-muncul mt-6 max-w-sm font-[family-name:var(--display)] text-4xl font-bold leading-[1] tracking-[-0.045em] md:text-5xl">
                  <EText
                    as="span"
                    path="faq.heading"
                    value={faq.heading}
                    label="Judul tanya jawab"
                    placeholder="Mis. Ada yang mau ditanyakan?"
                    className=""
                  />
                </h2>
                <div className="ks-muncul mt-4 max-w-xs">
                  <EText
                    as="p"
                    path="faq.text"
                    value={faq.text}
                    label="Keterangan tanya jawab"
                    placeholder="Mis. Jawaban untuk hal yang paling sering ditanyakan calon pengantin."
                    className="text-sm leading-relaxed text-[var(--soft)]"
                  />
                </div>
              </div>
              <EBlock
                path="faq.items"
                label="Pertanyaan"
                empty={questions.length === 0}
                emptyText="Tambah pertanyaan yang sering ditanyakan."
              >
                <ul className="flex flex-col gap-2.5">
                  {questions.map((item, i) => (
                    <li key={i} className="ks-muncul">
                      <details className="group rounded-xl border border-[var(--line)] bg-white px-4 py-3.5 shadow-[0_1px_0_rgb(0_0_0/0.03)] transition-colors hover:border-[var(--ink)]">
                        <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium">
                          {text(item.q)}
                          <span
                            aria-hidden="true"
                            className="ks-plus flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-sm leading-none transition-transform duration-300"
                          >
                            +
                          </span>
                        </summary>
                        <div className="ks-tanya">
                          <div className="overflow-hidden">
                            <p className="whitespace-pre-line pt-3 text-sm leading-relaxed text-[var(--soft)]">
                              {text(item.a)}
                            </p>
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </EBlock>
            </div>
          </div>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={hasBooking}>
          <div id="paket" className={`${WRAP} scroll-mt-10`}>
            <Label>{bookingForm ? "booking" : "paket"}</Label>
            <div className="mt-6">
              <Heading>Pilih paket yang sesuai</Heading>
            </div>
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

        {/* PETA (kontak lengkapnya ada di footer hitam) */}
        <ESection show={Boolean(mapSrc)}>
          <div id="kontak" className={`${WRAP} scroll-mt-10`}>
            <Label>lokasi</Label>
            <iframe
              src={mapSrc}
              title={`Peta lokasi ${name}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="ks-muncul mt-6 aspect-[16/8] w-full rounded-2xl border-0 [filter:grayscale(1)] transition-[filter] duration-500 hover:[filter:none]"
            />
          </div>
        </ESection>
      </div>

      {/* FOOTER HITAM: nama tulisan tangan besar, tautan, kontak */}
      <footer
        id={mapSrc ? undefined : "kontak"}
        className="bg-[#050505] px-5 pb-8 pt-16 text-white md:px-10 md:pt-24"
      >
        <div className="mx-auto max-w-[76rem]">
          <p className="ks-besar break-words text-[clamp(3.4rem,15vw,12rem)] leading-[0.9] [font-family:var(--script)]">
            {name}
          </p>
          <div className="mt-6 flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xs">
              <EText
                as="p"
                path="hero.role"
                value={hero.role}
                label="Julukan (bawah nama)"
                placeholder="Mis. Fotografer momen terbaikmu"
                className="text-sm text-white/80"
              />
              {wa && (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnet
                  className="ks-magnet mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black"
                >
                  Chat WhatsApp
                </a>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-14 gap-y-2 text-xs text-white/75">
              <ul className="flex flex-col gap-2">
                {nav.map(([href, label]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="transition-colors hover:text-white"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <ul className="flex flex-col gap-2">
                {instagram && (
                  <li>
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      Instagram
                    </a>
                  </li>
                )}
                {email && (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      className="break-all transition-colors hover:text-white"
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
                      className="transition-colors hover:text-white"
                    >
                      Peta lokasi
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
          {address && (
            <p className="mt-8 max-w-sm whitespace-pre-line text-xs leading-relaxed text-white/55">
              {address}
            </p>
          )}
          <p className="mt-10 border-t border-white/15 pt-5 text-[0.7rem] text-white/50">
            © {new Date().getFullYear()} {name}. Semua hak dilindungi.
          </p>
        </div>
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
KisahProfile.inlineEditable = true;
