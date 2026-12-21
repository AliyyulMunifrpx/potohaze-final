// Template "polos": sederhana dan ringan untuk pengguna gratis. Satu file, tanpa komponen klien, tanpa animasi, tanpa font khusus.
// Header tidak menempel dan halaman dikurung di z-0 supaya tidak menimpa navbar web induk.
// Jangan pasang overflow-hidden di pembungkus template.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const DEFAULT_COLOR = "#2563eb";
const FONT =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

// hitam atau putih, mana yang lebih terbaca di atas warna utama (kontras WCAG)
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}

const WRAP = "mx-auto w-full px-5 md:px-8";
const BTN =
  "inline-flex items-center justify-center rounded-lg px-6 py-3 text-sm font-semibold transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]";
const FIELD =
  "rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/30";

const BOOKING_CLASSES = {
  section: "gap-10",
  title: "text-2xl font-bold",
  packagesTitle: "sr-only",
  packageItem: "rounded-xl border border-neutral-200 bg-white p-6 gap-3",
  packageItemActive: "!border-[var(--brand)] ring-2 ring-[var(--brand)]",
  packageTag:
    "rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-semibold text-[var(--on-brand)]",
  packageName: "text-lg font-semibold",
  packagePrice: "text-3xl font-bold text-[var(--brand)]",
  packageItems: "list-disc pl-5 text-sm leading-7 text-neutral-600",
  selectButton: `${BTN} w-full border border-neutral-300 bg-white text-neutral-900 cursor-pointer`,
  label: "text-sm font-medium text-neutral-700",
  input: FIELD,
  select: FIELD,
  textarea: `${FIELD} min-h-28`,
  error: "text-red-600",
  hint: "text-neutral-500",
  packageCard: "rounded-lg border border-[var(--brand)] text-neutral-900",
  alert: "rounded-lg bg-red-50 text-red-700",
  button: `${BTN} bg-[var(--brand)] text-[var(--on-brand)] cursor-pointer`,
  success: "rounded-lg border border-neutral-200 bg-white text-neutral-900",
};

const CSS = `
.pl-foto:popover-open { display: grid; }
.pl-foto::backdrop { background: rgb(0 0 0 / .88); }
`;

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

function Lightbox({ id, src, caption }) {
  return (
    <div
      id={id}
      popover="auto"
      className="pl-foto fixed inset-0 m-auto h-fit w-fit max-w-[92vw] place-items-center gap-3 border-0 bg-transparent p-0 text-white"
    >
      <img
        src={src}
        alt={caption}
        loading="lazy"
        className="max-h-[78svh] w-auto max-w-full rounded-lg"
      />
      {caption && <p className="text-center text-sm">{caption}</p>}
      <button
        type="button"
        popoverTarget={id}
        popoverTargetAction="hide"
        className="cursor-pointer rounded-lg bg-white px-5 py-2 text-sm font-semibold text-black"
      >
        Tutup
      </button>
    </div>
  );
}

function Title({ children }) {
  return (
    <h2 className="mb-8 text-2xl font-bold tracking-tight md:text-3xl">
      {children}
    </h2>
  );
}

export default function PolosProfile({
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
  const logo = theme.logo ? assets[theme.logo] : null;
  const studio = text(hero.studio_name);
  const title = text(hero.title);

  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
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
  const hasAbout = Boolean(text(about.heading) || text(about.body));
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
    hasBooking ? ["#paket", "Paket"] : null,
    hasContact ? ["#kontak", "Kontak"] : null,
  ].filter(Boolean);

  return (
    <main
      className="relative isolate z-0 min-h-screen overflow-x-clip bg-white text-neutral-900"
      style={{
        "--brand": color,
        "--on-brand": inkOn(color),
        colorScheme: "light",
        fontFamily: FONT,
      }}
    >
      <style>{CSS}</style>

      <header className="border-b border-neutral-200">
        <div className={`${WRAP} flex items-center justify-between gap-4 py-4`}>
          <div className="flex min-w-0 items-center gap-3">
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo (PNG transparan)"
              className="h-8 w-auto object-contain"
              emptyClassName="h-8 w-16"
            />
            {!logo && (
              <p className="truncate text-lg font-bold">{studio || title}</p>
            )}
          </div>
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="hover:text-[var(--brand)]">
                {label}
              </a>
            ))}
          </nav>
        </div>
        {nav.length > 0 && (
          <nav
            className={`${WRAP} flex gap-5 overflow-x-auto pb-3 text-sm font-medium md:hidden`}
          >
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="shrink-0">
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO */}
      <section
        className={`${WRAP} grid items-center gap-8 py-12 md:grid-cols-2 md:gap-12 md:py-20`}
      >
        <div className="flex flex-col items-start gap-5">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
            <EText
              as="span"
              path="hero.title"
              value={hero.title}
              label="Judul"
              placeholder="Mis. Foto yang bercerita"
              className=""
            />
          </h1>
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Satu atau dua kalimat: kamu motret apa dan gayanya seperti apa"
            className="whitespace-pre-line text-lg leading-relaxed text-neutral-600"
          />
          <a
            href={ctaHref}
            {...(ctaExternal
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className={`${BTN} bg-[var(--brand)] text-[var(--on-brand)]`}
          >
            {hasBooking ? "Lihat paket" : "Hubungi kami"}
          </a>
        </div>
        <div className="aspect-[4/3] overflow-clip rounded-2xl bg-neutral-100">
          <EImage
            path="hero.cover"
            value={hero.cover}
            assets={assets}
            alt={title || studio}
            label="Foto sampul"
            className="size-full object-cover"
            emptyClassName="h-full w-full"
          />
        </div>
      </section>

      {/* TENTANG */}
      <ESection show={hasAbout}>
        <section
          id="tentang"
          className={`${WRAP} scroll-mt-6 border-t border-neutral-200 py-12 md:py-16`}
        >
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
            <div className="aspect-[4/3] overflow-clip rounded-2xl bg-neutral-100">
              <EImage
                path="about.photo"
                value={about.photo}
                assets={assets}
                alt="Tentang kami"
                label="Foto tentang"
                className="size-full object-cover"
                emptyClassName="h-full w-full"
              />
            </div>
            <div>
              <h2 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">
                <EText
                  as="span"
                  path="about.heading"
                  value={about.heading}
                  label="Judul tentang"
                  placeholder="Mis. Tentang kami"
                  className=""
                />
              </h2>
              <EText
                as="p"
                path="about.body"
                value={about.body}
                label="Tentang kami"
                placeholder="Ceritakan studiomu: sejak kapan, gaya motretnya, dan kenapa klien harus memilihmu"
                className="whitespace-pre-line leading-relaxed text-neutral-600"
              />
            </div>
          </div>
        </section>
      </ESection>

      {/* KARYA */}
      <ESection show={gallery.length > 0}>
        <section
          id="karya"
          className={`${WRAP} scroll-mt-6 border-t border-neutral-200 py-12 md:py-16`}
        >
          <Title>Karya</Title>
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri."
          >
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {gallery.map((item, i) => (
                <li key={`${item.image}-${i}`}>
                  <button
                    type="button"
                    popoverTarget={`polos-foto-${i}`}
                    aria-label={`Perbesar foto ${text(item.caption) || i + 1}`}
                    className="block aspect-square w-full cursor-zoom-in overflow-clip rounded-xl bg-neutral-100"
                  >
                    <img
                      src={assets[item.image]}
                      alt={text(item.caption)}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 hover:scale-105 motion-reduce:transform-none"
                    />
                  </button>
                  <Lightbox
                    id={`polos-foto-${i}`}
                    src={assets[item.image]}
                    caption={text(item.caption)}
                  />
                </li>
              ))}
            </ul>
          </EBlock>
        </section>
      </ESection>

      {/* TESTIMONI */}
      <ESection show={testimonials.length > 0}>
        <section
          className={`${WRAP} border-t border-neutral-200 py-12 md:py-16`}
        >
          <Title>Kata klien</Title>
          <EBlock
            path="testimonials.items"
            label="Testimoni"
            empty={testimonials.length === 0}
            emptyText="Belum ada testimoni. Klik untuk menambah."
          >
            <ul className="grid gap-4 md:grid-cols-3">
              {testimonials.map((item, i) => (
                <li key={i}>
                  <figure className="h-full rounded-xl border border-neutral-200 p-6">
                    <blockquote className="whitespace-pre-line leading-relaxed text-neutral-700">
                      “{text(item.quote)}”
                    </blockquote>
                    <figcaption className="mt-4 text-sm font-semibold">
                      {text(item.name)}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </EBlock>
        </section>
      </ESection>

      {/* PAKET + BOOKING */}
      <ESection show={hasBooking}>
        <section
          id="paket"
          className={`${WRAP} scroll-mt-6 border-t border-neutral-200 py-12 md:py-16`}
        >
          <Title>{bookingForm ? "Booking" : "Paket"}</Title>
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
              <p className="text-neutral-500">Belum ada paket publik.</p>
            )}
          </ELocked>
        </section>
      </ESection>

      {/* KONTAK */}
      <ESection show={hasContact}>
        <section
          id="kontak"
          className={`${WRAP} scroll-mt-6 border-t border-neutral-200 py-12 md:py-16`}
        >
          <Title>Kontak</Title>
          <EBlock
            path="contact"
            label="Kontak dan peta"
            empty={!hasContact}
            emptyText="Belum ada kontak. Klik untuk mengisi WhatsApp, email, alamat, dan peta."
          >
            <div className={`grid gap-8 ${mapSrc ? "md:grid-cols-2" : ""}`}>
              <div className="flex flex-col items-start gap-3">
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="break-all font-semibold text-[var(--brand)] underline underline-offset-4"
                  >
                    {email}
                  </a>
                )}
                {address && (
                  <p className="whitespace-pre-line text-neutral-600">
                    {address}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-3">
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${BTN} bg-[var(--brand)] text-[var(--on-brand)]`}
                    >
                      Chat WhatsApp
                    </a>
                  )}
                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${BTN} border border-neutral-300`}
                    >
                      Instagram
                    </a>
                  )}
                </div>
                {mapLink && (
                  <a
                    href={mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-neutral-500 underline underline-offset-4"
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
                  className="aspect-[4/3] w-full rounded-xl border-0"
                />
              )}
            </div>
          </EBlock>
        </section>
      </ESection>

      <footer className="border-t border-neutral-200 py-8 text-center text-sm text-neutral-500">
        © {new Date().getFullYear()} {studio || title}
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
PolosProfile.inlineEditable = true;
