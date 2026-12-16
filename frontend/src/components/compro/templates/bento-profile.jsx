// Taruh di components/compro/templates/bento-profile.jsx
// Template PRO dengan key "bento". Komponen server biasa (tanpa hook dan tanpa JS tambahan).
// Semua konten disusun sebagai kotak (tile) ber-ukuran beda dalam grid. Nuansa gelap atau terang dipilih user.
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const FIELD =
  "rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-[var(--fg)] focus:border-[var(--accent)]";

const BOOKING_CLASSES = {
  section: "gap-10",
  title: "text-2xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-3xl border border-[var(--line)] bg-[var(--bg)] p-6 gap-3",
  packageItemActive: "border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] text-[var(--on-accent)] uppercase tracking-widest",
  packageName: "text-xl font-semibold",
  packagePrice: "text-3xl font-semibold tracking-tight",
  packageItems: "list-disc pl-5 text-sm text-[var(--muted)]",
  selectButton:
    "w-full cursor-pointer rounded-full bg-[var(--fg)] py-3 text-[var(--bg)] transition-opacity hover:opacity-80",
  label: "text-sm text-[var(--muted)]",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-500",
  hint: "text-[var(--muted)]",
  packageCard: "rounded-2xl bg-[var(--bg)] text-[var(--muted)]",
  alert: "rounded-2xl bg-red-500/10 text-red-500",
  button:
    "cursor-pointer rounded-full bg-[var(--brand)] px-8 text-[var(--on-accent)]",
  success:
    "rounded-3xl border border-[var(--line)] bg-[var(--bg)] text-[var(--fg)]",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#4338ca";

const TONES = {
  light: {
    "--bg": "#ecebe7",
    "--tile": "#ffffff",
    "--fg": "#17171a",
    colorScheme: "light",
  },
  dark: {
    "--bg": "#09090b",
    "--tile": "#151518",
    "--fg": "#f5f5f4",
    colorScheme: "dark",
  },
};

// animasi muncul saat discroll, murni CSS (browser yang belum mendukung tampil tanpa animasi)
const MOTION_CSS = `
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .bn-muncul { animation: bn-muncul linear both; animation-timeline: view(); animation-range: entry 0% entry 35%; }
  }
}
@keyframes bn-muncul { from { opacity: 0; transform: translateY(28px) scale(.98); } }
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

// pola galeri berulang tiap 6 foto, memenuhi blok 4 kolom x 3 baris tanpa lubang
const GALLERY_SPANS = [
  "col-span-2 row-span-2",
  "",
  "row-span-2",
  "",
  "col-span-2",
  "col-span-2",
];

const TILE =
  "bn-muncul relative overflow-hidden rounded-[1.75rem] border border-[var(--line)] bg-[var(--tile)] p-6 md:p-8";
const KICKER =
  "text-xs font-medium uppercase tracking-[0.22em] text-[var(--muted)]";

function Group({ id, kicker, title, children }) {
  return (
    <section id={id} className="scroll-mt-20 pt-16 md:pt-24">
      <div className="mb-6 flex flex-col gap-2 md:mb-8">
        <p className={KICKER}>{kicker}</p>
        {title && (
          <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
            {title}
          </h2>
        )}
      </div>
      {children}
    </section>
  );
}

export default function BentoProfile({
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
  // aksen untuk tulisan di atas latar: disesuaikan agar tetap terbaca di nuansa terang maupun gelap
  const l = lightness(color);
  const accent =
    tone === "dark" && l < 90
      ? `color-mix(in srgb, ${color} 55%, white)`
      : tone === "light" && l > 170
        ? `color-mix(in srgb, ${color} 55%, black)`
        : color;
  const onAccent = lightness(color) > 150 ? "#111111" : "#ffffff";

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

  const statCount = highlights.length + (wa ? 1 : 0);
  const pill =
    "rounded-full px-6 py-3 text-sm font-medium transition-opacity hover:opacity-85";

  return (
    <main
      className="min-h-screen bg-[var(--bg)] pt-4 text-[var(--fg)]"
      style={{
        ...TONES[tone],
        "--accent": accent,
        "--brand": color,
        "--on-accent": onAccent,
        "--muted": "color-mix(in srgb, var(--fg) 62%, transparent)",
        "--line": "color-mix(in srgb, var(--fg) 10%, transparent)",
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      <style>{MOTION_CSS}</style>

      {/* menu melayang */}
      {nav.length > 0 && (
        <nav className="sticky top-4 z-30 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap justify-center gap-x-1 rounded-full border border-[var(--line)] bg-[var(--tile)]/80 px-2 py-1.5 text-sm shadow-lg shadow-black/5 backdrop-blur-xl">
          {nav.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-4 py-1.5 transition-colors hover:bg-[var(--bg)]"
            >
              {label}
            </a>
          ))}
        </nav>
      )}

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 md:px-6">
        {/* HERO: kotak judul, foto, cerita, dan angka */}
        <div className="grid grid-cols-2 gap-3 pt-6 md:grid-cols-4 md:gap-4 md:pt-10">
          {/* judul */}
          <div
            className={`${TILE} col-span-2 flex min-h-[26rem] flex-col justify-between gap-10 border-0 md:row-span-2`}
            style={{ backgroundColor: color, color: onAccent }}
          >
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo (PNG transparan)"
              className="h-10 w-auto object-contain"
              emptyClassName="h-10 w-24"
            />
            <div className="flex flex-col gap-5">
              {!logo && (
                <p className="text-sm font-medium opacity-80">{title}</p>
              )}
              <EText
                as="h1"
                path="hero.title"
                value={hero.title}
                label="Judul"
                placeholder="Nama studio kamu, mis. Studio Senja Foto"
                className="text-4xl font-semibold leading-[1.02] tracking-tight break-words md:text-6xl"
              />
              <EText
                as="p"
                path="hero.subtitle"
                value={hero.subtitle}
                label="Subjudul"
                placeholder="Satu kalimat: kamu motret apa dan gayanya seperti apa"
                className="max-w-md whitespace-pre-line text-base opacity-85"
              />
              {bookingForm && (
                <a
                  href="#paket"
                  className={`${pill} w-fit`}
                  style={{ backgroundColor: onAccent, color }}
                >
                  Booking sekarang
                </a>
              )}
            </div>
          </div>

          {/* foto sampul */}
          <div className="bn-muncul relative col-span-2 min-h-[22rem] overflow-hidden rounded-[1.75rem] bg-[var(--tile)] md:row-span-3">
            <div className="absolute inset-0">
              <EImage
                path="hero.cover"
                value={hero.cover}
                assets={assets}
                alt={title}
                label="Foto sampul (tegak 4:5 paling pas)"
                className="h-full w-full object-cover"
                wrapperClassName="h-full w-full"
                emptyClassName="h-full w-full"
              />
            </div>
          </div>

          {/* cerita */}
          <ESection show={Boolean(text(about.body))}>
            <div className={`${TILE} col-span-2 flex flex-col gap-4`}>
              <p className={KICKER}>Tentang kami</p>
              <EText
                as="p"
                path="about.body"
                value={about.body}
                label="Tentang kami"
                placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                className="whitespace-pre-line text-lg leading-relaxed md:text-xl"
              />
            </div>
          </ESection>

          {/* angka + ajakan chat, selebar grid */}
          <ESection show={statCount > 0}>
            <div
              className="col-span-2 grid grid-cols-2 gap-3 md:col-span-4 md:gap-4 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
              style={{ "--n": statCount }}
            >
              <EBlock
                path="about.highlights"
                label="Angka singkat"
                empty={highlights.length === 0}
                emptyText="Tambah angka singkat, mis. 8 tahun, 500+ sesi."
              >
                {highlights.map((item, i) => (
                  <div
                    key={i}
                    className={`${TILE} flex flex-col justify-between gap-6 p-5 md:p-6`}
                  >
                    <p className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
                      {text(item.value)}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {text(item.label)}
                    </p>
                  </div>
                ))}
              </EBlock>
              {wa && (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${TILE} group flex flex-col justify-between gap-6 border-0 p-5 md:p-6`}
                  style={{
                    backgroundColor: "var(--brand)",
                    color: "var(--on-accent)",
                  }}
                >
                  <span className="text-2xl transition-transform group-hover:translate-x-1 group-hover:-translate-y-1">
                    ↗
                  </span>
                  <span className="text-lg font-semibold leading-tight">
                    Chat lewat WhatsApp
                  </span>
                </a>
              )}
            </div>
          </ESection>
        </div>

        {/* KARYA: galeri bento */}
        <ESection show={gallery.length > 0}>
          <Group id="karya" kicker="Karya" title="Beberapa hasil sesi terbaru">
            <EBlock
              path="gallery.items"
              label="Galeri"
              empty={gallery.length === 0}
              emptyText="Belum ada foto. Klik untuk menambah foto galeri."
            >
              <ul className="grid grid-flow-dense auto-rows-[9rem] grid-cols-2 gap-3 md:auto-rows-[13rem] md:grid-cols-4 md:gap-4">
                {gallery.map((item, i) => (
                  <li
                    key={`${item.image}-${i}`}
                    className={`bn-muncul group relative overflow-hidden rounded-[1.75rem] bg-[var(--tile)] ${GALLERY_SPANS[i % 6]}`}
                  >
                    <img
                      src={assets[item.image]}
                      alt={text(item.caption)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                    />
                    {text(item.caption) && (
                      <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-sm text-white">
                        {text(item.caption)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </EBlock>
          </Group>
        </ESection>

        {/* CARA KERJA */}
        <ESection show={steps.length > 0}>
          <Group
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
                    className={`${TILE} flex min-h-52 flex-col justify-between gap-8 p-6`}
                  >
                    <span className="text-5xl font-semibold tabular-nums tracking-tight text-[var(--accent)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold leading-snug tracking-tight">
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
          </Group>
        </ESection>

        {/* TESTIMONI */}
        <ESection show={testimonials.length > 0}>
          <Group kicker="Testimoni" title="Kata mereka">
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
                    className={`${TILE} flex flex-col justify-between gap-8 ${i === 0 ? "border-0" : ""}`}
                    style={
                      i === 0
                        ? { backgroundColor: color, color: onAccent }
                        : undefined
                    }
                  >
                    <blockquote className="whitespace-pre-line text-lg leading-relaxed">
                      “{text(item.quote)}”
                    </blockquote>
                    <p
                      className={`text-sm ${i === 0 ? "opacity-80" : "text-[var(--muted)]"}`}
                    >
                      {text(item.name)}
                    </p>
                  </li>
                ))}
              </ul>
            </EBlock>
          </Group>
        </ESection>

        {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form, bukan diisi di sini */}
        <ESection show={hasBooking}>
          <Group
            id="paket"
            kicker={bookingForm ? "Paket & booking" : "Paket"}
            title="Pilih paket yang sesuai"
          >
            <div className={`${TILE} md:p-10`}>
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
          </Group>
        </ESection>

        {/* KONTAK: peta dan tombol sebagai kotak */}
        <ESection show={hasContact}>
          <Group id="kontak" kicker="Kontak" title="Datang atau hubungi kami">
            <EBlock
              path="contact"
              label="Kontak dan peta"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
            >
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {mapSrc ? (
                  <div className="bn-muncul relative col-span-2 min-h-80 overflow-hidden rounded-[1.75rem] border border-[var(--line)] bg-[var(--tile)] md:row-span-2">
                    <iframe
                      src={mapSrc}
                      title={`Peta lokasi ${title}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                    {address && (
                      <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3 rounded-2xl bg-[var(--tile)]/90 p-4 text-sm shadow-lg backdrop-blur-md">
                        <p className="whitespace-pre-line">{address}</p>
                        <a
                          href={mapLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 font-medium text-[var(--accent)] underline underline-offset-4"
                        >
                          Buka peta
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  address && (
                    <div className={`${TILE} col-span-2 md:row-span-2`}>
                      <p className={KICKER}>Alamat</p>
                      <p className="mt-3 whitespace-pre-line text-xl">
                        {address}
                      </p>
                    </div>
                  )
                )}

                {wa && (
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${TILE} group col-span-2 flex min-h-40 flex-col justify-between border-0`}
                    style={{
                      backgroundColor: "var(--brand)",
                      color: "var(--on-accent)",
                    }}
                  >
                    <span className="text-3xl transition-transform group-hover:translate-x-1 group-hover:-translate-y-1">
                      ↗
                    </span>
                    <span className="text-2xl font-semibold leading-tight">
                      Chat lewat WhatsApp
                    </span>
                  </a>
                )}
                {instagram && (
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${TILE} group flex min-h-36 flex-col justify-between p-5`}
                  >
                    <span className="text-2xl transition-transform group-hover:translate-x-1 group-hover:-translate-y-1">
                      ↗
                    </span>
                    <span className="font-semibold">Instagram</span>
                  </a>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className={`${TILE} group flex min-h-36 flex-col justify-between p-5`}
                  >
                    <span className="text-2xl transition-transform group-hover:translate-x-1 group-hover:-translate-y-1">
                      ↗
                    </span>
                    <span className="break-all text-sm font-semibold">
                      {email}
                    </span>
                  </a>
                )}
              </div>
            </EBlock>
          </Group>
        </ESection>

        <footer className="pt-16 text-center text-sm text-[var(--muted)]">
          {title}
        </footer>
      </div>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
BentoProfile.inlineEditable = true;
