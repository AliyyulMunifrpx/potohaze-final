// Taruh sebagai components/compro/templates/minimalis-profile.jsx
// Tampilan untuk template dengan key "minimalis". Komponen server biasa (tanpa hook), jadi bisa dirender langsung
// oleh app/[slug]/page.jsx, dan juga dipakai EDITOR VISUAL (components/user/compro/compro-visual-editor.jsx):
// komponen <EText> <EImage> <EBlock> <ESection> <ELocked> tidak mengubah apa pun di halaman publik, tapi di editor
// memberi pensil dan kotak pengisi untuk bagian yang kosong.
//
// props:
//  - content: { theme, sections }. Semua nilai boleh kosong / null.
//  - assets: peta { idFoto: url }. Id yang tidak ada di sini = foto sudah hilang: tampil tanpa gambar.
//  - publicPackages: paket publik dari data Paket ([] kalau tidak ada); bookingForm: { slug } | null.
//    Paket tidak diisi di compro: selalu diambil dari halaman Paket, dan form booking dari Pengaturan Form.
//
// Pakai <img> biasa (bukan next/image) supaya tidak perlu mendaftarkan domain storage di next.config.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

// Tampilan form mengikuti gaya template ini (unstyled = tanpa warna bawaan FE, semua dari kelas di bawah).
// Warna utama diambil dari CSS variable --primary yang diset di <main>.
const BOOKING_CLASSES = {
  title: "text-2xl font-semibold tracking-tight",
  packagesTitle: "text-2xl font-semibold tracking-tight",
  packageItem: "rounded-2xl border border-neutral-200 p-5",
  packageItemActive: "border-[var(--primary)] ring-2 ring-[var(--primary)]",
  packageTag: "rounded-full bg-neutral-100 text-neutral-700",
  packagePrice: "text-[var(--primary)]",
  packageItems: "list-disc pl-5 text-sm text-neutral-600",
  selectButton:
    "rounded-full border border-neutral-300 hover:border-[var(--primary)]",
  label: "text-sm text-neutral-600",
  input:
    "rounded-xl border border-neutral-300 bg-white p-2 text-neutral-900 focus:border-[var(--primary)]",
  select:
    "rounded-xl border border-neutral-300 bg-white p-2 text-neutral-900 focus:border-[var(--primary)]",
  textarea:
    "min-h-24 rounded-xl border border-neutral-300 bg-white p-2 text-neutral-900 focus:border-[var(--primary)]",
  error: "text-red-600",
  hint: "text-neutral-500",
  packageCard: "rounded-xl bg-neutral-50 text-neutral-700",
  alert: "rounded-xl bg-red-50 text-red-700",
  button: "rounded-full bg-[var(--primary)] text-white",
  success: "rounded-2xl bg-neutral-50 text-neutral-800",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const text = (v) => (typeof v === "string" ? v.trim() : "");
const list = (v) => (Array.isArray(v) ? v : []);

// "+62 812-3456-7890" / "0812 3456 7890" -> "628123456789" untuk wa.me
function whatsappDigits(phone) {
  const digits = text(phone).replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

function Section({ title, children }) {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-14">
      <h2 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function MinimalisProfile({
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
    : "#111111";

  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = text(contact.instagram);
  const address = text(contact.address);
  const hasContact = wa || email || instagram || address;
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);

  return (
    <main
      className="min-h-screen bg-white text-neutral-900"
      style={{
        "--primary": color,
        fontFamily: FONT_STACK[theme.font] ?? FONT_STACK.sans,
      }}
    >
      {/* HERO */}
      <header className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 pb-10 pt-8">
        <EImage
          path="theme.logo"
          value={theme.logo}
          assets={assets}
          alt="Logo"
          label="Logo"
          className="h-12 w-auto object-contain"
          wrapperClassName="self-start"
          emptyClassName="h-12 w-28"
        />
        <div className="flex flex-col gap-3">
          <EText
            as="h1"
            path="hero.title"
            value={hero.title}
            label="Judul"
            placeholder="Nama studio atau judul"
            className="text-4xl font-semibold tracking-tight sm:text-6xl"
            style={{ color }}
          />
          <EText
            as="p"
            path="hero.subtitle"
            value={hero.subtitle}
            label="Subjudul"
            placeholder="Kalimat singkat tentang studiomu"
            className="max-w-2xl whitespace-pre-line text-lg text-neutral-600"
          />
        </div>
        <EImage
          path="hero.cover"
          value={hero.cover}
          assets={assets}
          alt={text(hero.title)}
          label="Foto sampul"
          className="aspect-[16/9] w-full rounded-2xl object-cover"
          emptyClassName="aspect-[16/9]"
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
            className="max-w-3xl whitespace-pre-line leading-relaxed text-neutral-700"
          />
        </Section>
      </ESection>

      {/* GALERI */}
      <ESection show={gallery.length > 0}>
        <Section title="Galeri">
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri."
          >
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gallery.map((item, i) => (
                <li key={`${item.image}-${i}`} className="flex flex-col gap-1">
                  <img
                    src={assets[item.image]}
                    alt={text(item.caption)}
                    loading="lazy"
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                  {text(item.caption) && (
                    <p className="text-sm text-neutral-500">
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
        <Section title={bookingForm ? "Paket & booking" : "Paket"}>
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
      <ESection show={Boolean(hasContact)}>
        <Section title="Kontak">
          <EBlock
            path="contact"
            label="Kontak"
            empty={!hasContact}
            emptyText="Belum ada kontak. Klik untuk mengisi."
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3">
                {wa && (
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full px-5 py-2 text-white"
                    style={{ backgroundColor: color }}
                  >
                    WhatsApp
                  </a>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="rounded-full border border-neutral-300 px-5 py-2"
                  >
                    {email}
                  </a>
                )}
                {instagram && (
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-neutral-300 px-5 py-2"
                  >
                    Instagram
                  </a>
                )}
              </div>
              {address && (
                <p className="max-w-md whitespace-pre-line text-neutral-600">
                  {address}
                </p>
              )}
            </div>
          </EBlock>
        </Section>
      </ESection>

      <footer className="px-6 py-10 text-center text-sm text-neutral-400">
        {text(hero.title)}
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
// Template tanpa penanda ini tetap diedit lewat formulir.
MinimalisProfile.inlineEditable = true;
