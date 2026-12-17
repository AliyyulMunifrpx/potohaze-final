// Taruh di components/compro/templates/wireframe-profile.jsx
// Template PRO dengan key "wireframe". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Gaya cetak biru studio foto: garis tipis, kisi, bingkai fokus, dan foto yang "dicuci" dari rangka kosong.
// Semua animasi murni CSS. Browser yang belum mendukung animasi scroll (atau pengunjung yang
// mematikan animasi) langsung melihat tampilan jadinya.
// Field kontennya sama persis dengan template "glass".
// Header sengaja TIDAK menempel (tanpa sticky/fixed) dan seluruh halaman dikurung di z-0,
// supaya tidak menimpa navbar web induk.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FONT_STACK = {
  sans: "'Space Grotesk', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};
const MONO = "font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]";

const DEFAULT_COLOR = "#2f5bea";

const TONES = {
  light: {
    "--base": "#f6f6f2",
    "--surface": "#ffffff",
    "--fg": "#15171c",
    "--muted": "#5b5f69",
    "--line": "rgb(21 23 28 / 0.22)",
    "--grid": "rgb(21 23 28 / 0.055)",
    colorScheme: "light",
  },
  dark: {
    "--base": "#0c1220",
    "--surface": "#111a2c",
    "--fg": "#e8edf7",
    "--muted": "#a3aec4",
    "--line": "rgb(200 214 245 / 0.26)",
    "--grid": "rgb(200 214 245 / 0.06)",
    colorScheme: "dark",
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

const FRAME = "border border-[var(--line)] bg-[var(--surface)]";
const KICKER = `${MONO} text-xs uppercase tracking-[0.2em] text-[var(--accent)]`;

const BTN =
  "relative isolate overflow-clip border px-6 py-3.5 text-sm font-semibold uppercase tracking-wider transition-colors duration-300 before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:transition-transform before:duration-300 hover:before:scale-x-100 motion-reduce:before:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]";
const BTN_BRAND = `${BTN} border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)] before:bg-[var(--fg)] hover:border-[var(--fg)] hover:text-[var(--base)]`;
const BTN_LINE = `${BTN} border-[var(--fg)] text-[var(--fg)] before:bg-[var(--fg)] hover:text-[var(--base)]`;

const FIELD =
  "rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-3 text-[var(--fg)] focus:border-[var(--accent)] focus:shadow-[0_1px_0_var(--accent)] focus:outline-none";

const BOOKING_CLASSES = {
  section: "gap-14",
  title: "text-2xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem: `${FRAME} rounded-none p-7 gap-4 transition-colors hover:border-[var(--accent)]`,
  packageItemActive: "border-[var(--brand)] outline-2 outline-[var(--brand)]",
  packageTag: `${MONO} bg-[var(--brand)] px-2.5 py-1 text-[11px] uppercase tracking-[0.2em] text-[var(--on-brand)]`,
  packageName: "text-xl font-semibold",
  packagePrice:
    "border-b border-dashed border-[var(--line)] pb-5 text-4xl font-semibold tracking-tight",
  packageItems: "list-['+__'] pl-6 text-sm leading-8 text-[var(--muted)]",
  selectButton: `${BTN_LINE} w-full cursor-pointer`,
  label: `${MONO} text-xs uppercase tracking-[0.18em] text-[var(--muted)]`,
  input: FIELD,
  select: `${FIELD} bg-[var(--surface)]`,
  textarea: `${FIELD} min-h-24`,
  error: "text-red-500",
  hint: "text-[var(--muted)]",
  packageCard:
    "rounded-none border border-dashed border-[var(--accent)] text-[var(--fg)]",
  alert: "rounded-none border border-red-500 text-red-500",
  button: `${BTN_BRAND} cursor-pointer rounded-none`,
  success: `${FRAME} rounded-none text-[var(--fg)]`,
};

// Hanya transform, opacity, dan clip-path, jadi ringan.
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .wf-x { transform-origin: left; animation: wf-x .9s cubic-bezier(.7,0,.2,1) both; }
  .wf-y { transform-origin: top; animation: wf-y .9s cubic-bezier(.7,0,.2,1) both; }
  .wf-naik { animation: wf-naik .8s cubic-bezier(.2,.8,.2,1) both; }
  .wf-cetak { animation: wf-cetak 1.5s .5s linear both; }
  .wf-pindai { animation: wf-pindai 1.5s .5s linear both, wf-hilang .3s 2s forwards; }
  .wf-kedip { animation: wf-kedip 1.4s steps(2, jump-none) infinite; }
  @supports (animation-timeline: view()) {
    .wf-muncul { animation: wf-naik linear both; animation-timeline: view(); animation-range: entry 0% entry 40%; }
    .wf-garis { transform-origin: left; animation: wf-x linear both; animation-timeline: view(); animation-range: entry 0% cover 35%; }
    .wf-cuci { animation: wf-hilang linear both; animation-timeline: view(); animation-range: entry 40% cover 42%; }
  }
}
@keyframes wf-x { from { transform: scaleX(0); } }
@keyframes wf-y { from { transform: scaleY(0); } }
@keyframes wf-naik { from { opacity: 0; transform: translateY(28px); } }
@keyframes wf-cetak { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0); } }
@keyframes wf-pindai { from { transform: translateY(-100%); opacity: 1; } to { transform: none; opacity: 1; } }
@keyframes wf-hilang { to { opacity: 0; } }
@keyframes wf-kedip { 50% { opacity: .15; } }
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

// empat siku bingkai fokus; merapat saat induk ber-class "group" disorot
function Corners({ className = "" }) {
  const c =
    "absolute size-5 border-[var(--accent)] transition-transform duration-300 motion-reduce:transition-none";
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-2 ${className}`}
    >
      <span
        className={`${c} left-0 top-0 border-l-2 border-t-2 group-hover:translate-x-1.5 group-hover:translate-y-1.5`}
      />
      <span
        className={`${c} right-0 top-0 border-r-2 border-t-2 group-hover:-translate-x-1.5 group-hover:translate-y-1.5`}
      />
      <span
        className={`${c} bottom-0 left-0 border-b-2 border-l-2 group-hover:translate-x-1.5 group-hover:-translate-y-1.5`}
      />
      <span
        className={`${c} bottom-0 right-0 border-b-2 border-r-2 group-hover:-translate-x-1.5 group-hover:-translate-y-1.5`}
      />
    </span>
  );
}

// kotak rangka bersilang, seperti tempat gambar di sketsa wireframe
function Cross() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full text-[var(--line)]"
    >
      <path
        d="M0 0L100 100M100 0L0 100M0 0H100V100H0Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Panel({ id, number, kicker, title, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div aria-hidden="true" className="wf-garis h-px bg-[var(--fg)]" />
      <div className="grid gap-8 pt-6 lg:grid-cols-[13rem_1fr] lg:gap-10">
        <p className={KICKER}>
          {number} / {kicker}
        </p>
        <div className="flex min-w-0 flex-col gap-10">
          {title && (
            <h2 className="wf-muncul max-w-3xl text-4xl font-semibold leading-[1.02] tracking-tight text-balance md:text-6xl">
              {title}
            </h2>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}

export default function WireframeProfile({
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
  const tone = theme.tone === "dark" ? "dark" : "light";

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

  const nav = [
    gallery.length > 0 && ["#karya", "Karya"],
    steps.length > 0 && ["#proses", "Cara kerja"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  // nomor bagian mengikuti bagian yang benar-benar tampil
  const shown = [
    Boolean(text(about.body)) || highlights.length > 0,
    gallery.length > 0,
    steps.length > 0,
    testimonials.length > 0,
    hasBooking,
    hasContact,
  ];
  const num = (i) =>
    String(shown.slice(0, i).filter(Boolean).length + 1).padStart(2, "0");

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": inkOn(color),
        // aksen untuk tulisan dan garis, dicampur supaya tetap terbaca
        "--accent": `color-mix(in srgb, ${color} 70%, var(--fg))`,
        backgroundImage:
          "linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* BAR ATAS: ikut tergulung, tidak menempel */}
      <header className="relative">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="flex items-center justify-between gap-4 py-4">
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
                <p className="truncate font-semibold tracking-tight">{title}</p>
              )}
            </div>
            <nav
              className={`${MONO} hidden gap-6 text-xs uppercase tracking-[0.15em] md:flex`}
            >
              {nav.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="py-1 hover:text-[var(--accent)]"
                >
                  [ {label} ]
                </a>
              ))}
            </nav>
            {bookingForm && (
              <a href="#paket" className={`${BTN_BRAND} shrink-0 !py-2`}>
                Booking
              </a>
            )}
          </div>
          {nav.length > 0 && (
            <nav
              className={`${MONO} flex gap-5 overflow-x-auto pb-3 text-[11px] uppercase tracking-wider md:hidden`}
            >
              {nav.map(([href, label]) => (
                <a key={href} href={href} className="shrink-0 py-1">
                  [ {label} ]
                </a>
              ))}
            </nav>
          )}
        </div>
        <div aria-hidden="true" className="wf-x h-px bg-[var(--line)]" />
      </header>

      {/* HERO */}
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-12 md:grid-cols-[1.25fr_1fr] md:px-8 md:py-20">
        <div className="flex min-w-0 flex-col items-start gap-7">
          <p aria-hidden="true" className={`${KICKER} flex items-center gap-2`}>
            <span className="wf-kedip size-2 rounded-full bg-[var(--accent)]" />
            Portofolio
          </p>
          <div className="wf-naik max-w-full">
            <EText
              as="h1"
              path="hero.title"
              value={hero.title}
              label="Judul"
              placeholder="Nama studio kamu, mis. Studio Senja Foto"
              className="text-5xl font-semibold leading-[0.98] tracking-tighter break-words md:text-8xl"
            />
          </div>
          <div aria-hidden="true" className="wf-x h-px w-full bg-[var(--fg)]" />
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
            className="max-w-md whitespace-pre-line text-lg leading-relaxed text-[var(--muted)]"
          />
          <div className="flex flex-wrap gap-3">
            {bookingForm && (
              <a href="#paket" className={BTN_BRAND}>
                Booking sekarang
              </a>
            )}
            {wa && (
              <a
                href={`https://wa.me/${wa}`}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_LINE}
              >
                Chat WhatsApp
              </a>
            )}
          </div>
        </div>

        <figure className="group relative m-2">
          <Corners />
          <div className={`${FRAME} relative p-2`}>
            <div className="relative aspect-[4/5] overflow-clip">
              <Cross />
              <div className="wf-cetak relative h-full">
                <EImage
                  path="hero.cover"
                  value={hero.cover}
                  assets={assets}
                  alt={title}
                  label="Foto sampul (tegak 4:5 paling pas)"
                  className="h-full w-full object-cover"
                  emptyClassName="h-full"
                />
              </div>
              {/* garis pemindai; diam-diam tidak terlihat kalau animasi mati */}
              <span
                aria-hidden="true"
                className="wf-pindai pointer-events-none absolute inset-0 border-b-2 border-[var(--brand)] opacity-0"
              />
            </div>
          </div>
          <figcaption
            aria-hidden="true"
            className={`${MONO} mt-3 flex justify-between text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]`}
          >
            <span>Gbr. 01</span>
            <span>Rasio 4:5</span>
          </figcaption>
        </figure>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 py-12 md:gap-36 md:px-8">
        {/* TENTANG + ANGKA */}
        <ESection show={shown[0]}>
          <Panel number={num(0)} kicker="Tentang kami">
            <div className="wf-muncul">
              <EText
                as="p"
                path="about.body"
                value={about.body}
                label="Tentang kami"
                placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                className="max-w-3xl whitespace-pre-line text-2xl leading-snug tracking-tight md:text-4xl"
              />
            </div>
            <EBlock
              path="about.highlights"
              label="Angka singkat"
              empty={highlights.length === 0}
              emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
            >
              {highlights.length > 0 && (
                <dl
                  className="grid gap-px border border-[var(--line)] bg-[var(--line)] sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                  style={{ "--n": Math.min(highlights.length, 3) }}
                >
                  {highlights.map((item, i) => (
                    <div key={i} className="bg-[var(--surface)] p-6">
                      <dt className="wf-muncul text-5xl font-semibold tracking-tighter text-[var(--accent)] md:text-6xl">
                        {text(item.value)}
                      </dt>
                      <dd
                        className={`${MONO} mt-3 text-xs uppercase tracking-[0.15em] text-[var(--muted)]`}
                      >
                        {text(item.label)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </EBlock>
          </Panel>
        </ESection>

        {/* KARYA: tiap foto "dicuci" dari rangka kosong saat discroll */}
        <ESection show={shown[1]}>
          <Panel
            id="karya"
            number={num(1)}
            kicker="Karya"
            title="Beberapa hasil sesi terbaru"
          >
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-7">
                {gallery.map((item, i) => (
                  <li key={`${item.image}-${i}`} className="group relative">
                    <Corners className="opacity-0 transition-opacity group-hover:opacity-100" />
                    <div className={`${FRAME} p-1.5`}>
                      <div className="relative overflow-clip">
                        <img
                          src={assets[item.image]}
                          alt={text(item.caption)}
                          loading="lazy"
                          className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                        />
                        <span
                          aria-hidden="true"
                          className="wf-cuci pointer-events-none absolute inset-0 bg-[var(--surface)] opacity-0 [animation-fill-mode:both] motion-safe:supports-[animation-timeline:view()]:opacity-100"
                        >
                          <Cross />
                        </span>
                      </div>
                    </div>
                    <p
                      className={`${MONO} mt-2.5 text-[11px] uppercase leading-relaxed tracking-wider text-[var(--muted)]`}
                    >
                      <span className="text-[var(--accent)]">
                        {String(i + 1).padStart(2, "0")}
                      </span>{" "}
                      {text(item.caption)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* CARA KERJA: alur dengan garis yang tergambar */}
        <ESection show={shown[2]}>
          <Panel
            id="proses"
            number={num(2)}
            kicker="Cara kerja"
            title="Dari booking sampai foto jadi"
          >
            <EBlock
              path="process.items"
              label="Cara kerja"
              empty={steps.length === 0}
              emptyText="Tambah langkah kerja, mis. Konsultasi, Sesi foto, Seleksi, Editing."
            >
              <ol
                className="grid gap-10 sm:grid-cols-2 lg:gap-6 lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(steps.length, 4) }}
              >
                {steps.map((item, i) => (
                  <li key={i} className="relative">
                    <div className="mb-5 flex items-center gap-3">
                      <span
                        className={`${MONO} flex size-11 shrink-0 items-center justify-center border border-[var(--accent)] bg-[var(--surface)] text-sm text-[var(--accent)]`}
                      >
                        {i + 1}
                      </span>
                      <span
                        aria-hidden="true"
                        className="wf-garis h-px grow border-t border-dashed border-[var(--accent)]"
                      />
                    </div>
                    <h3 className="text-xl font-semibold leading-snug tracking-tight">
                      {text(item.title)}
                    </h3>
                    {text(item.text) && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--muted)]">
                        {text(item.text)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </EBlock>
          </Panel>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={shown[3]}>
          <Panel number={num(3)} kicker="Testimoni" title="Kata mereka">
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul
                className="grid gap-4 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(testimonials.length, 3) }}
              >
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className={`${FRAME} wf-muncul flex flex-col justify-between gap-8 p-6 ${i === 0 ? "!border-[var(--accent)]" : "border-dashed"}`}
                  >
                    <blockquote className="whitespace-pre-line text-lg leading-relaxed">
                      “{text(item.quote)}”
                    </blockquote>
                    <p
                      className={`${MONO} border-t border-[var(--line)] pt-4 text-xs uppercase tracking-wider text-[var(--muted)]`}
                    >
                      {text(item.name)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form */}
        <ESection show={shown[4]}>
          <Panel
            id="paket"
            number={num(4)}
            kicker={bookingForm ? "Paket & booking" : "Paket"}
            title="Pilih paket yang sesuai"
          >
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
          </Panel>
        </ESection>

        {/* KONTAK + PETA */}
        <ESection show={shown[5]}>
          <Panel
            id="kontak"
            number={num(5)}
            kicker="Kontak"
            title="Datang atau hubungi kami"
          >
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`grid gap-8 ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex min-w-0 flex-col items-start gap-6">
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={BTN_BRAND}
                      >
                        WhatsApp
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={BTN_LINE}
                      >
                        Instagram
                      </a>
                    )}
                  </div>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-xl font-semibold underline decoration-[var(--accent)] underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line leading-relaxed text-[var(--muted)]">
                      {address}
                    </p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${MONO} text-xs uppercase tracking-wider text-[var(--accent)] underline underline-offset-4`}
                    >
                      Buka di Google Maps
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <div className="group relative m-2">
                    <Corners />
                    <div className={`${FRAME} p-1.5`}>
                      <iframe
                        src={mapSrc}
                        title={`Peta lokasi ${title}`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allowFullScreen
                        className="aspect-[4/3] w-full border-0"
                      />
                    </div>
                  </div>
                )}
              </div>
            </EBlock>
          </Panel>
        </ESection>

        <footer
          className={`${MONO} border-t border-[var(--line)] py-8 text-xs uppercase tracking-[0.18em] text-[var(--muted)]`}
        >
          {title}
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
WireframeProfile.inlineEditable = true;
