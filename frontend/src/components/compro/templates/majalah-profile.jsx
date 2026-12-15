// Taruh di components/compro/templates/majalah-profile.jsx
// Template dengan key "majalah". Komponen server biasa (tanpa hook), dipakai halaman publik DAN editor visual.
// <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik,
// tapi di editor memberi pensil dan kotak pengisi untuk bagian yang kosong.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const BOOKING_CLASSES = {
  title: "text-2xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem: "border border-neutral-300 bg-white p-6",
  packageItemActive: "border-[var(--primary)] ring-2 ring-[var(--primary)]",
  packageTag:
    "bg-[var(--primary)] text-[var(--on-primary)] uppercase tracking-widest",
  packageName: "text-2xl",
  packagePrice: "text-[var(--primary)]",
  packageItems: "list-disc pl-5 text-sm text-neutral-600",
  selectButton:
    "border border-neutral-900 cursor-pointer transition-colors hover:bg-neutral-900 hover:text-white",
  label: "text-sm text-neutral-600",
  input:
    "border-b border-neutral-400 bg-transparent py-2 text-neutral-900 focus:border-[var(--primary)]",
  select:
    "border-b border-neutral-400 bg-transparent py-2 text-neutral-900 focus:border-[var(--primary)]",
  textarea:
    "min-h-24 border border-neutral-400 bg-transparent p-2 text-neutral-900 focus:border-[var(--primary)]",
  error: "text-red-700",
  hint: "text-neutral-500",
  packageCard: "bg-neutral-900/5 text-neutral-700",
  alert: "bg-red-50 text-red-700",
  button: "bg-[var(--primary)] text-[var(--on-primary)] cursor-pointer",
  success: "border border-neutral-300 bg-white text-neutral-800",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#8a3b12";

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

// warna teks di atas warna utama: hitam kalau warnanya terang, putih kalau gelap
function onColor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
}

// nomor bagian pakai CSS counter, jadi otomatis urut walaupun ada bagian yang disembunyikan
function Section({ id, title, children }) {
  return (
    <section
      id={id}
      className="mx-auto w-full max-w-6xl scroll-mt-6 px-6 py-16 [counter-increment:bagian] md:py-24"
    >
      <div className="mb-10 flex items-baseline gap-4 border-t border-neutral-900 pt-4">
        <span
          aria-hidden="true"
          className="text-sm text-[var(--primary)] before:content-[counter(bagian,decimal-leading-zero)]"
        />
        <h2 className="text-3xl tracking-tight md:text-5xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function MajalahProfile({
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
  const cover = hero.cover ? assets[hero.cover] : null;

  const title = text(hero.title);
  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const hasContact = Boolean(wa || email || instagram || address);

  const nav = [
    gallery.length > 0 && ["#galeri", "Galeri"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  return (
    <main
      className="min-h-screen bg-[#f7f4ee] text-neutral-900 [counter-reset:bagian]"
      style={{
        "--primary": color,
        "--on-primary": onColor(color),
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.serif,
      }}
    >
      {/* KEPALA */}
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-3">
          <EImage
            path="theme.logo"
            value={theme.logo}
            assets={assets}
            alt="Logo"
            label="Logo"
            className="h-10 w-auto object-contain"
            emptyClassName="h-10 w-24"
          />
          {!logo && <p className="text-lg font-semibold">{title}</p>}
        </div>
        <nav className="flex gap-6 text-sm uppercase tracking-widest">
          {nav.map(([href, label]) => (
            <a key={href} href={href} className="hover:text-[var(--primary)]">
              {label}
            </a>
          ))}
        </nav>
      </div>

      {/* HERO */}
      <header
        className={`mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-8 md:py-16 ${
          cover ? "md:grid-cols-2" : ""
        }`}
      >
        <div className="flex flex-col items-start gap-6">
          <EText
            as="h1"
            path="hero.title"
            value={hero.title}
            label="Judul"
            placeholder="Nama studio atau judul"
            className="text-5xl leading-[1.05] tracking-tight break-words md:text-7xl"
          />
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Kalimat singkat tentang studiomu"
            className="max-w-md whitespace-pre-line text-lg text-neutral-600"
          />
          {bookingForm && (
            <a
              href="#paket"
              className="bg-[var(--primary)] px-7 py-3 text-[var(--on-primary)] transition-opacity hover:opacity-85"
            >
              Booking sekarang
            </a>
          )}
        </div>
        {/* blok warna di belakang foto dibuat pakai bayangan */}
        <EImage
          path="hero.cover"
          value={hero.cover}
          assets={assets}
          alt={title}
          label="Foto sampul"
          className="aspect-[4/5] w-full object-cover shadow-[12px_12px_0_var(--primary)]"
          wrapperClassName="mr-3 mb-3"
          emptyClassName="aspect-[4/5]"
        />
      </header>

      {/* TENTANG */}
      <ESection show={Boolean(text(about.body))}>
        <Section title="Tentang kami">
          <EText
            as="p"
            path="about.body"
            value={about.body}
            label="Tentang kami"
            placeholder="Ceritakan tentang studiomu"
            className="max-w-3xl whitespace-pre-line text-xl leading-relaxed text-neutral-700 md:ml-auto md:text-2xl"
          />
        </Section>
      </ESection>

      {/* GALERI: foto ke-1, 6, 11 dibikin besar */}
      <ESection show={gallery.length > 0}>
        <Section id="galeri" title="Galeri">
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri."
          >
            <ul className="grid grid-flow-dense auto-rows-[10rem] grid-cols-2 gap-2 md:auto-rows-[15rem] md:grid-cols-4">
              {gallery.map((item, i) => (
                <li
                  key={`${item.image}-${i}`}
                  className={`group relative overflow-hidden ${i % 5 === 0 ? "col-span-2 row-span-2" : ""}`}
                >
                  <img
                    src={assets[item.image]}
                    alt={text(item.caption)}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                  />
                  {text(item.caption) && (
                    <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 text-sm text-white">
                      {text(item.caption)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </EBlock>
        </Section>
      </ESection>

      {/* PAKET + BOOKING: diambil dari halaman Paket dan Pengaturan Form, bukan diisi di sini */}
      <ESection show={hasBooking}>
        <Section id="paket" title={bookingForm ? "Paket & booking" : "Paket"}>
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
        </Section>
      </ESection>

      {/* KONTAK */}
      <ESection show={hasContact}>
        <section
          id="kontak"
          className="bg-[var(--primary)] text-[var(--on-primary)]"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-20">
            <h2 className="text-4xl tracking-tight md:text-7xl">
              Mari ngobrol.
            </h2>
            <EBlock
              path="contact"
              label="Kontak"
              empty={!hasContact}
              emptyText="Belum ada kontak. Klik untuk mengisi."
            >
              <div className="flex flex-col gap-8">
                <div className="flex flex-wrap gap-x-10 gap-y-4 text-lg">
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-8"
                    >
                      WhatsApp
                    </a>
                  )}
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="break-all underline underline-offset-8"
                    >
                      {email}
                    </a>
                  )}
                  {instagram && (
                    <a
                      href={instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-8"
                    >
                      Instagram
                    </a>
                  )}
                </div>
                {address && (
                  <p className="max-w-md whitespace-pre-line opacity-80">
                    {address}
                  </p>
                )}
              </div>
            </EBlock>
          </div>
        </section>
      </ESection>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
MajalahProfile.inlineEditable = true;
