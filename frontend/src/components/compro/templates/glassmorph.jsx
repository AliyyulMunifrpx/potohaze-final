// Taruh di components/compro/templates/glass-profile.jsx
// Template PRO dengan key "glass". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Panel kaca buram yang melayang di atas foto sampul yang diburamkan. Warna sengaja kalem, bukan neon.
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FIELD =
  "rounded-xl border border-[var(--glass-border)] bg-[var(--glass-inner)] px-4 py-3 text-[var(--fg)] focus:border-[var(--brand)]";

const BOOKING_CLASSES = {
  section: "gap-10",
  title: "text-2xl font-medium tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-3xl border border-[var(--glass-border)] bg-[var(--glass-inner)] p-6 gap-3",
  packageItemActive: "border-[var(--brand)] ring-1 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] text-[var(--on-brand)] uppercase tracking-widest",
  packageName: "text-xl font-medium",
  packagePrice: "text-3xl font-medium tracking-tight",
  packageItems: "list-disc pl-5 text-sm text-[var(--muted)]",
  selectButton:
    "w-full cursor-pointer rounded-full border border-[var(--glass-border)] bg-[var(--glass-inner)] py-3 transition-colors hover:bg-[var(--brand)] hover:text-[var(--on-brand)]",
  label: "text-sm text-[var(--muted)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-400",
  hint: "text-[var(--muted)]",
  packageCard: "rounded-2xl bg-[var(--glass-inner)] text-[var(--muted)]",
  alert: "rounded-2xl bg-red-500/15 text-red-400",
  button:
    "cursor-pointer rounded-full bg-[var(--brand)] px-8 text-[var(--on-brand)]",
  success:
    "rounded-3xl border border-[var(--glass-border)] bg-[var(--glass-inner)] text-[var(--fg)]",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#9db4c9";

// dua nuansa: gelap (kaca putih tipis di atas latar gelap) dan terang (kaca putih pekat di atas latar pucat)
const TONES = {
  dark: {
    "--fg": "#f1f0ed",
    "--muted": "rgb(241 240 237 / 0.66)",
    "--glass": "rgb(255 255 255 / 0.07)",
    "--glass-inner": "rgb(255 255 255 / 0.06)",
    "--glass-border": "rgb(255 255 255 / 0.15)",
    "--shine": "rgb(255 255 255 / 0.18)",
    "--base": "#0e1013",
    "--veil": "rgb(8 10 14 / 0.58)",
    colorScheme: "dark",
  },
  light: {
    "--fg": "#1c1d20",
    "--muted": "rgb(28 29 32 / 0.64)",
    "--glass": "rgb(255 255 255 / 0.55)",
    "--glass-inner": "rgb(255 255 255 / 0.5)",
    "--glass-border": "rgb(255 255 255 / 0.85)",
    "--shine": "rgb(255 255 255 / 0.9)",
    "--base": "#e7e4df",
    "--veil": "rgb(244 242 238 / 0.45)",
    colorScheme: "light",
  },
};

// animasi muncul saat discroll, murni CSS (browser yang belum mendukung tampil tanpa animasi)
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .gl-muncul { animation: gl-muncul linear both; animation-timeline: view(); animation-range: entry 0% entry 35%; }
  }
}
@keyframes gl-muncul { from { opacity: 0; transform: translateY(24px); } }
`;

const text = (v) => (typeof v === "string" ? v.trim() : "");
const list = (v) => (Array.isArray(v) ? v : []);

// "+62 812-3456-7890" / "0812 3456 7890" -> "628123456789" untuk wa.me
function whatsappDigits(phone) {
  const digits = text(phone).replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

// cuma izinkan link http/https, biar isian aneh (mis. "javascript:") tidak jadi link
const safeUrl = (v) => (/^https?:\/\//i.test(text(v)) ? text(v) : "");

// luminansi 0-255
function lightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000;
}

// Peta: user boleh menempel seluruh kode <iframe ...> dari Google Maps atau cuma link src-nya.
// Hanya alamat embed Google Maps yang diterima (iframe adalah pintu masuk konten luar).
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

const GLASS =
  "gl-muncul rounded-[2rem] border border-[var(--glass-border)] bg-[var(--glass)] shadow-[inset_0_1px_0_var(--shine),0_28px_70px_-30px_rgb(0_0_0/0.55)] backdrop-blur-xl";
const KICKER =
  "text-xs font-medium uppercase tracking-[0.24em] text-[var(--accent)]";

function Panel({ id, kicker, title, className = "", children }) {
  return (
    <section
      id={id}
      className={`${GLASS} scroll-mt-24 p-6 md:p-10 ${className}`}
    >
      <div className="mb-8 flex flex-col gap-3">
        <p className={KICKER}>{kicker}</p>
        {title && (
          <h2 className="max-w-2xl text-3xl font-medium leading-tight tracking-tight md:text-5xl">
            {title}
          </h2>
        )}
      </div>
      {children}
    </section>
  );
}

export default function GlassProfile({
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
  const tone = theme.tone === "light" ? "light" : "dark";
  const l = lightness(color);
  // aksen untuk tulisan: disesuaikan agar tetap terbaca di nuansa gelap maupun terang
  const accent =
    tone === "dark" && l < 120
      ? `color-mix(in srgb, ${color} 50%, white)`
      : tone === "light" && l > 140
        ? `color-mix(in srgb, ${color} 50%, black)`
        : color;
  const onBrand = l > 150 ? "#14171a" : "#ffffff";

  const logo = theme.logo ? assets[theme.logo] : null;
  const cover = hero.cover ? assets[hero.cover] : null;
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

  const pill =
    "rounded-full px-6 py-3 text-sm font-medium transition-opacity hover:opacity-85";
  const pillGlass =
    "rounded-full border border-[var(--glass-border)] bg-[var(--glass-inner)] px-6 py-3 text-sm font-medium transition-colors hover:bg-[var(--glass)]";

  return (
    <main
      className="relative isolate min-h-screen overflow-x-clip bg-[var(--base)] text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--brand": color,
        "--on-brand": onBrand,
        "--accent": accent,
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* LATAR: foto sampul diburamkan dan diredupkan. Tanpa foto, dipakai bercak warna lembut.
          Sengaja BUKAN "fixed": fixed menutupi seluruh layar (termasuk sidebar dashboard di editor).
          Pakai sticky di dalam kotak halaman ini, jadi tetap diam saat discroll tapi tidak keluar dari template. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="sticky top-0 h-svh overflow-hidden">
          {cover ? (
            <img
              src={cover}
              alt=""
              className="h-full w-full scale-110 object-cover blur-2xl saturate-[.85]"
            />
          ) : (
            <>
              <div
                className="absolute -left-1/4 -top-1/4 h-[70vmax] w-[70vmax] rounded-full opacity-40 blur-3xl"
                style={{ backgroundColor: color }}
              />
              <div
                className="absolute -bottom-1/3 -right-1/4 h-[60vmax] w-[60vmax] rounded-full opacity-25 blur-3xl"
                style={{ backgroundColor: color }}
              />
            </>
          )}
          <div className="absolute inset-0 bg-[var(--veil)]" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pb-16 pt-4 md:gap-6 md:px-6 md:pt-6">
        {/* BAR ATAS */}
        <header
          className={`${GLASS} sticky top-4 z-30 flex items-center justify-between gap-4 rounded-full px-4 py-2.5 md:px-6`}
        >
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
              <p className="truncate font-medium tracking-tight">{title}</p>
            )}
          </div>
          <nav className="hidden gap-1 text-sm md:flex">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full px-4 py-1.5 transition-colors hover:bg-[var(--glass-inner)]"
              >
                {label}
              </a>
            ))}
          </nav>
          {bookingForm && (
            <a
              href="#paket"
              className="shrink-0 rounded-full bg-[var(--brand)] px-5 py-2 text-sm font-medium text-[var(--on-brand)] transition-opacity hover:opacity-85"
            >
              Booking
            </a>
          )}
        </header>

        {/* HERO */}
        <div
          className={`${GLASS} grid items-center gap-8 p-5 md:grid-cols-[1.15fr_1fr] md:gap-12 md:p-10`}
        >
          <div className="flex flex-col gap-6 md:py-6">
            <EText
              as="h1"
              path="hero.title"
              value={hero.title}
              label="Judul"
              placeholder="Nama studio kamu, mis. Studio Senja Foto"
              className="text-5xl font-medium leading-[1.02] tracking-tight break-words md:text-7xl"
            />
            <EText
              as="p"
              path="hero.subtitle"
              value={hero.subtitle}
              label="Subjudul"
              placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
              className="max-w-md whitespace-pre-line text-lg text-[var(--muted)]"
            />
            <div className="flex flex-wrap gap-3">
              {bookingForm && (
                <a
                  href="#paket"
                  className={`${pill} bg-[var(--brand)] text-[var(--on-brand)]`}
                >
                  Booking sekarang
                </a>
              )}
              {wa && (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={pillGlass}
                >
                  Chat WhatsApp
                </a>
              )}
            </div>
          </div>
          {/* foto dibingkai kaca */}
          <div className="rounded-[1.6rem] border border-[var(--glass-border)] bg-[var(--glass-inner)] p-2">
            <EImage
              path="hero.cover"
              value={hero.cover}
              assets={assets}
              alt={title}
              label="Foto sampul (tegak 4:5 paling pas, juga jadi latar buram)"
              className="aspect-[4/5] w-full rounded-[1.2rem] object-cover"
              emptyClassName="aspect-[4/5]"
            />
          </div>
        </div>

        {/* TENTANG + ANGKA */}
        <ESection show={Boolean(text(about.body)) || highlights.length > 0}>
          <Panel kicker="Tentang kami">
            <div className="flex flex-col gap-10">
              <EText
                as="p"
                path="about.body"
                value={about.body}
                label="Tentang kami"
                placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                className="max-w-3xl whitespace-pre-line text-2xl font-light leading-snug tracking-tight md:text-4xl"
              />
              <EBlock
                path="about.highlights"
                label="Angka singkat"
                empty={highlights.length === 0}
                emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
              >
                {highlights.length > 0 && (
                  <dl
                    className="grid grid-cols-2 gap-3 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                    style={{ "--n": Math.min(highlights.length, 3) }}
                  >
                    {highlights.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-inner)] p-5"
                      >
                        <dt className="text-3xl font-medium tracking-tight md:text-4xl">
                          {text(item.value)}
                        </dt>
                        <dd className="mt-1 text-sm text-[var(--muted)]">
                          {text(item.label)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </EBlock>
            </div>
          </Panel>
        </ESection>

        {/* KARYA: foto dalam bingkai kaca */}
        <ESection show={gallery.length > 0}>
          <Panel id="karya" kicker="Karya" title="Beberapa hasil sesi terbaru">
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 md:pb-8">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className="group rounded-[1.6rem] border border-[var(--glass-border)] bg-[var(--glass-inner)] p-1.5 md:p-2 md:nth-[3n+2]:translate-y-8"
                  >
                    <div className="overflow-hidden rounded-[1.2rem]">
                      <img
                        src={assets[item.image]}
                        alt={text(item.caption)}
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                    {text(item.caption) && (
                      <p className="px-2 pb-1.5 pt-2.5 text-sm text-[var(--muted)]">
                        {text(item.caption)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* CARA KERJA */}
        <ESection show={steps.length > 0}>
          <Panel
            id="proses"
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
                className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(steps.length, 4) }}
              >
                {steps.map((item, i) => (
                  <li
                    key={i}
                    className="flex flex-col gap-6 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-inner)] p-6"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full border border-[var(--accent)] text-sm tabular-nums text-[var(--accent)]">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-lg font-medium leading-snug tracking-tight">
                        {text(item.title)}
                      </h3>
                      {text(item.text) && (
                        <p className="mt-2 whitespace-pre-line text-sm text-[var(--muted)]">
                          {text(item.text)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </EBlock>
          </Panel>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <Panel kicker="Testimoni" title="Kata mereka">
            <EBlock
              path="testimonials.items"
              label="Testimoni"
              empty={testimonials.length === 0}
              emptyText="Belum ada testimoni. Klik untuk menambah."
            >
              <ul
                className="grid gap-3 md:gap-4 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
                style={{ "--n": Math.min(testimonials.length, 3) }}
              >
                {testimonials.map((item, i) => (
                  <li
                    key={i}
                    className="flex flex-col justify-between gap-8 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-inner)] p-6"
                  >
                    <blockquote className="whitespace-pre-line text-lg font-light leading-relaxed">
                      “{text(item.quote)}”
                    </blockquote>
                    <p className="text-sm text-[var(--muted)]">
                      {text(item.name)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </Panel>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form, bukan diisi di sini */}
        <ESection show={hasBooking}>
          <Panel
            id="paket"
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
        <ESection show={hasContact}>
          <Panel id="kontak" kicker="Kontak" title="Datang atau hubungi kami">
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div
                className={`grid gap-6 ${mapSrc ? "lg:grid-cols-[1fr_1.4fr]" : ""}`}
              >
                <div className="flex flex-col gap-6">
                  <div className="flex flex-wrap gap-3">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${pill} bg-[var(--brand)] text-[var(--on-brand)]`}
                      >
                        WhatsApp
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={pillGlass}
                      >
                        Instagram
                      </a>
                    )}
                  </div>
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-lg underline decoration-[var(--glass-border)] underline-offset-8 hover:decoration-[var(--accent)]"
                    >
                      {email}
                    </a>
                  )}
                  {address && (
                    <p className="max-w-xs whitespace-pre-line text-[var(--muted)]">
                      {address}
                    </p>
                  )}
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-fit text-sm font-medium text-[var(--accent)] underline underline-offset-4"
                    >
                      Buka di Google Maps
                    </a>
                  )}
                </div>
                {mapSrc && (
                  <div className="rounded-[1.6rem] border border-[var(--glass-border)] bg-[var(--glass-inner)] p-1.5">
                    <iframe
                      src={mapSrc}
                      title={`Peta lokasi ${title}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      className="aspect-[4/3] w-full rounded-[1.2rem] border-0"
                    />
                  </div>
                )}
              </div>
            </EBlock>
          </Panel>
        </ESection>

        <footer className="pt-6 text-center text-sm text-[var(--muted)]">
          {title}
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
GlassProfile.inlineEditable = true;
