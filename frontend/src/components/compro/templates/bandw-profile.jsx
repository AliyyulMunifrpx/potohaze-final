// Taruh di components/compro/templates/fotografer-profile.jsx
// Template dengan key "fotografer". Komponen server biasa (tanpa hook), dipakai halaman publik DAN editor visual.
// Semua animasi murni CSS (keyframes + scroll-driven animation), tanpa JS di sisi klien.
// Kalau browser tidak mendukung scroll-driven animation, bagian itu tampil biasa tanpa efek (tidak ada yang hilang).
// Kalau user mengaktifkan "reduce motion", semua animasi dimatikan.

import BookingSection from "../../public/booking-form/booking-section.jsx";
import { EBlock, EImage, ELocked, ESection, EText } from "../editable.jsx";

const BOOKING_CLASSES = {
  title: "text-2xl font-semibold tracking-tight",
  packagesTitle: "sr-only",
  packageItem:
    "rounded-2xl border border-neutral-200 bg-white p-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.35)]",
  packageItemActive: "border-[var(--primary)] ring-2 ring-[var(--primary)]",
  packageTag:
    "rounded-full bg-[var(--primary)] text-[var(--on-primary)] tracking-wide",
  packageName: "text-2xl",
  packagePrice: "text-[var(--primary)]",
  packageItems: "list-disc pl-5 text-sm text-neutral-600",
  selectButton:
    "rounded-xl border border-neutral-900 cursor-pointer transition-colors hover:bg-neutral-900 hover:text-white",
  label: "text-sm text-neutral-600",
  input:
    "rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-neutral-900 focus:border-[var(--primary)]",
  select:
    "rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-neutral-900 focus:border-[var(--primary)]",
  textarea:
    "min-h-24 rounded-lg border border-neutral-300 bg-white p-3 text-neutral-900 focus:border-[var(--primary)]",
  error: "text-red-700",
  hint: "text-neutral-500",
  packageCard: "rounded-2xl bg-neutral-900/5 text-neutral-700",
  alert: "rounded-lg bg-red-50 text-red-700",
  button:
    "rounded-xl bg-[var(--primary)] text-[var(--on-primary)] cursor-pointer",
  success: "rounded-2xl border border-neutral-200 bg-white text-neutral-800",
};

const FONT_STACK = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
};

const DEFAULT_COLOR = "#18181b";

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

// "120+" -> { pre: "", num: 120, post: "+" }; kalau tidak ada angka, kembalikan null
function parseStat(v) {
  const m = text(v).match(/^(\D*?)(\d{1,6})(\D*)$/);
  return m ? { pre: m[1], num: Number(m[2]), post: m[3] } : null;
}

// semua animasi di sini. Nama kelas diawali "sv-" supaya tidak bentrok.
const CSS = `
@property --n{syntax:'<integer>';inherits:false;initial-value:0}

.sv{--ink:#111113;--mute:#8d8d95;scroll-behavior:smooth}
.sv-display{font-family:var(--display)}
.sv-bg{background-image:repeating-linear-gradient(135deg,rgba(0,0,0,.028) 0 1px,transparent 1px 6px)}

/* judul hero: baris pertama gelap, sisanya abu-abu (ikut membungkus otomatis) */
.sv-title::first-line{color:var(--ink)}

/* angka statistik: hitung naik. Tanpa dukungan @property, angka akhir tetap tampil */
.sv-count{--n:var(--to);counter-reset:sv-n var(--n)}
.sv-count::after{content:counter(sv-n)}

/* kilau di tombol utama */
.sv-shine{position:relative;overflow:hidden}
.sv-shine::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(-120%);transition:transform .9s cubic-bezier(.2,.7,.2,1);pointer-events:none}
.sv-shine:hover::after{transform:translateX(120%)}

/* panah diagonal geser saat hover */
.sv-arrow{transition:transform .35s cubic-bezier(.2,.7,.2,1)}
a:hover > .sv-arrow,a:hover .sv-arrow{transform:translate(2px,-2px)}

/* marquee klien */
.sv-marquee{overflow:hidden;-webkit-mask-image:linear-gradient(to right,transparent,#000 10%,#000 90%,transparent);mask-image:linear-gradient(to right,transparent,#000 10%,#000 90%,transparent)}
.sv-track{display:flex;width:max-content}
.sv-marquee:hover .sv-track{animation-play-state:paused}

@keyframes sv-up{from{opacity:0;transform:translateY(28px);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
@keyframes sv-img{from{clip-path:inset(100% 0 0 0);scale:1.18}to{clip-path:inset(0 0 0 0);scale:1}}
@keyframes sv-card{from{opacity:0;transform:translateY(44px) scale(.96)}to{opacity:1;transform:none}}
@keyframes sv-float{0%,100%{translate:0 0}50%{translate:0 -7px}}
@keyframes sv-drift{0%{transform:translate(0,0) scale(1)}100%{transform:translate(40px,-30px) scale(1.15)}}
@keyframes sv-hdr{from{opacity:0;transform:translateY(-100%)}to{opacity:1;transform:none}}
@keyframes sv-num{from{--n:0}to{--n:var(--to)}}
@keyframes sv-marq{to{transform:translateX(-50%)}}
@keyframes sv-rise{from{opacity:0;transform:translateY(48px)}to{opacity:1;transform:none}}
@keyframes sv-pop{from{opacity:0;scale:.9}to{opacity:1;scale:1}}
@keyframes sv-draw{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes sv-par{from{translate:0 -5%}to{translate:0 5%}}
@keyframes sv-fillk{to{background-position:0 0}}
@keyframes sv-bar{from{background-color:rgba(247,247,249,0);box-shadow:0 1px 0 rgba(0,0,0,0)}to{background-color:rgba(247,247,249,.82);box-shadow:0 1px 0 rgba(0,0,0,.07);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}}

@media (prefers-reduced-motion:no-preference){
  .sv-in{animation:sv-up 1s cubic-bezier(.2,.7,.2,1) var(--d,0s) both}
  .sv-hdr-in{animation:sv-hdr .9s cubic-bezier(.2,.7,.2,1) both}
  .sv-cover{animation:sv-img 1.5s cubic-bezier(.7,0,.2,1) .15s both}
  .sv-glass{animation:sv-card 1s cubic-bezier(.2,.7,.2,1) 1.1s both,sv-float 6s ease-in-out 2.3s infinite}
  .sv-blob{animation:sv-drift 16s ease-in-out infinite alternate}
  .sv-blob-2{animation-duration:22s;animation-direction:alternate-reverse}
  .sv-count{animation:sv-num 2.2s cubic-bezier(.2,.7,.2,1) 1s both}
  .sv-track{animation:sv-marq 32s linear infinite}
}
@media (prefers-reduced-motion:reduce){
  .sv-marquee{overflow-x:auto}
}

/* animasi yang mengikuti scroll: hanya aktif kalau browser mendukung */
@supports (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    .sv-reveal{animation:sv-rise linear both;animation-timeline:view();animation-range:entry 0% cover 30%}
    .sv-pop{animation:sv-pop linear both;animation-timeline:view();animation-range:entry 0% cover 32%}
    .sv-line{transform-origin:left;animation:sv-draw linear both;animation-timeline:view();animation-range:entry 0% entry 90%}
    .sv-parallax{animation:sv-par linear both;animation-timeline:view()}
    .sv-fill{color:transparent;caret-color:var(--ink);background-image:linear-gradient(to bottom,var(--ink) 50%,rgba(17,17,19,.18) 50%);background-size:100% 200%;background-position:0 100%;-webkit-background-clip:text;background-clip:text;animation:sv-fillk linear both;animation-timeline:view();animation-range:entry 40% cover 55%}
  }
}
@supports (animation-timeline:scroll()){
  @media (prefers-reduced-motion:no-preference){
    .sv-bar{animation:sv-bar linear both;animation-timeline:scroll(root);animation-range:0 140px}
  }
}
`;

function Arrow({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`sv-arrow h-4 w-4 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

function Spark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-neutral-400"
      fill="currentColor"
    >
      <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z" />
    </svg>
  );
}

function Section({ id, title, children }) {
  return (
    <section
      id={id}
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 md:px-6 md:py-28"
    >
      <div className="mb-12 md:mb-16">
        <h2 className="sv-display sv-reveal text-4xl tracking-tight md:text-6xl">
          {title}
        </h2>
        <div className="sv-line mt-6 h-px w-full bg-neutral-900/80" />
      </div>
      {children}
    </section>
  );
}

export default function FotograferProfile({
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
  const stats = list(hero.stats).filter(
    (i) => text(i?.value) || text(i?.label),
  );
  const hasCard = Boolean(text(hero.card_title) || text(hero.card_text));

  const clients = list(s.clients?.items).filter((i) => text(i?.name));
  const marqueeReps = Math.max(1, Math.ceil(8 / Math.max(clients.length, 1)));
  const marqueeGroup = Array.from({ length: marqueeReps }).flatMap(() =>
    clients.map((c) => text(c.name)),
  );

  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const hasBooking = publicPackages.length > 0 || Boolean(bookingForm);

  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = safeUrl(contact.instagram);
  const address = text(contact.address);
  const hasContact = Boolean(wa || email || instagram || address);
  const hasAbout = Boolean(text(about.body));

  const nav = [
    hasAbout && ["#tentang", "Tentang"],
    gallery.length > 0 && ["#galeri", "Galeri"],
    hasBooking && ["#paket", "Paket"],
    hasContact && ["#kontak", "Kontak"],
  ].filter(Boolean);

  // tombol di pojok kanan atas
  const topCta = bookingForm
    ? { href: "#paket", label: "Booking sekarang" }
    : wa
      ? { href: `https://wa.me/${wa}`, label: "Hubungi kami", external: true }
      : hasBooking
        ? { href: "#paket", label: "Lihat paket" }
        : null;

  const cardHref = hasBooking ? "#paket" : hasContact ? "#kontak" : "#";

  return (
    <main
      id="atas"
      className="sv sv-bg min-h-screen bg-[#f7f7f9] text-[var(--ink)]"
      style={{
        "--primary": color,
        "--on-primary": onColor(color),
        "--display": FONT_STACK[theme.font] ?? FONT_STACK.serif,
        fontFamily: FONT_STACK.sans,
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* KEPALA */}
      <div className="sv-bar sticky top-0 z-50">
        <div className="sv-hdr-in mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <EImage
              path="theme.logo"
              value={theme.logo}
              assets={assets}
              alt="Logo"
              label="Logo"
              className="h-9 w-auto object-contain"
              emptyClassName="h-9 w-24"
            />
            {!logo && (
              <p className="sv-display text-xl font-semibold tracking-tight">
                {title}
              </p>
            )}
          </div>
          <nav className="hidden gap-8 text-sm md:flex">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-neutral-900 after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {label}
              </a>
            ))}
          </nav>
          {topCta ? (
            <a
              href={topCta.href}
              {...(topCta.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="sv-shine rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm text-[var(--on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_18px_-10px_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5"
            >
              {topCta.label}
            </a>
          ) : (
            <span />
          )}
        </div>
      </div>

      {/* HERO */}
      <header className="mx-auto w-full max-w-6xl px-4 pt-2 md:px-6 md:pt-14">
        <div className="relative rounded-[2rem] bg-[#ececf0] md:min-h-[33rem]">
          {/* gumpalan cahaya yang pelan-pelan bergeser */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
            <div className="sv-blob absolute -left-16 top-10 h-72 w-72 rounded-full bg-white/80 blur-3xl" />
            <div className="sv-blob sv-blob-2 absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-neutral-300/60 blur-3xl" />
          </div>

          <div
            className={`relative z-10 flex flex-col items-start gap-6 px-6 py-12 md:justify-center md:px-14 md:py-20 ${
              cover ? "md:w-[56%]" : "md:w-full"
            }`}
          >
            <EText
              as="h1"
              path="hero.title"
              value={hero.title}
              label="Judul"
              placeholder="Menangkap momen, menjaga cerita"
              className="sv-display sv-title sv-in text-5xl leading-[1.05] tracking-tight text-[var(--mute)] break-words [--d:0.15s] md:text-7xl"
            />
            <EText
              as="p"
              path="hero.subtitle"
              value={hero.subtitle}
              label="Subjudul"
              placeholder="Kalimat singkat tentang gaya fotomu"
              className="sv-in max-w-md whitespace-pre-line text-lg text-neutral-600 [--d:0.35s]"
            />

            <div className="sv-in flex flex-wrap gap-3 [--d:0.5s]">
              {gallery.length > 0 && (
                <a
                  href="#galeri"
                  className="sv-shine rounded-xl bg-[var(--primary)] px-5 py-3 text-[var(--on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_22px_-12px_rgba(0,0,0,0.7)] transition-transform hover:-translate-y-0.5"
                >
                  Lihat karya
                </a>
              )}
              {hasContact && (
                <a
                  href="#kontak"
                  className="rounded-xl border border-neutral-300 bg-white/60 px-5 py-3 transition-all hover:-translate-y-0.5 hover:bg-white"
                >
                  Hubungi kami
                </a>
              )}
            </div>

            <EBlock
              path="hero.stats"
              label="Angka"
              empty={stats.length === 0}
              emptyText="Belum ada angka. Klik untuk menambah (mis. 300+ sesi)."
            >
              <dl className="flex flex-wrap gap-x-10 gap-y-4 pt-2">
                {stats.map((st, i) => {
                  const parsed = parseStat(st.value);
                  return (
                    <div
                      key={`${text(st.label)}-${i}`}
                      className="sv-in"
                      style={{ "--d": `${0.75 + i * 0.12}s` }}
                    >
                      <dt className="sv-display text-4xl tracking-tight md:text-5xl">
                        {parsed ? (
                          <>
                            <span className="sr-only">{text(st.value)}</span>
                            <span aria-hidden="true">
                              {parsed.pre}
                              <span
                                className="sv-count"
                                style={{ "--to": parsed.num }}
                              />
                              {parsed.post}
                            </span>
                          </>
                        ) : (
                          text(st.value)
                        )}
                      </dt>
                      <dd className="text-neutral-500">{text(st.label)}</dd>
                    </div>
                  );
                })}
              </dl>
            </EBlock>
          </div>

          {/* foto keluar sedikit dari atas kartu, seperti di referensi */}
          <EImage
            path="hero.cover"
            value={hero.cover}
            assets={assets}
            alt={title}
            label="Foto sampul"
            className="sv-cover h-full w-full rounded-t-[1.5rem] object-cover object-top md:rounded-t-[2.5rem] md:rounded-bl-none md:rounded-br-[2rem]"
            wrapperClassName="relative h-[28rem] overflow-hidden rounded-b-[2rem] md:absolute md:bottom-0 md:right-0 md:top-[-2.5rem] md:h-auto md:w-[44%] md:overflow-visible"
            emptyClassName="h-[28rem]"
          />

          {/* kartu kaca */}
          <ESection show={hasCard}>
            <div className="sv-glass relative z-20 -mt-24 mb-4 ml-4 mr-4 flex items-end justify-between gap-4 rounded-3xl border border-white/20 bg-neutral-900/55 p-5 text-white shadow-[0_24px_50px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl md:absolute md:bottom-8 md:right-8 md:m-0 md:w-[24rem]">
              <div className="flex flex-col gap-2">
                <EText
                  as="p"
                  path="hero.card_title"
                  value={hero.card_title}
                  label="Judul kartu"
                  placeholder="Terima sesi baru"
                  className="text-lg font-medium"
                />
                <EText
                  as="p"
                  path="hero.card_text"
                  value={hero.card_text}
                  label="Teks kartu"
                  placeholder="Ceritakan kebutuhanmu, nanti kami balas dengan konsep yang jelas."
                  className="whitespace-pre-line text-sm text-white/75"
                />
              </div>
              <a
                href={cardHref}
                aria-label="Lanjut"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-neutral-900 transition-transform hover:scale-110"
              >
                <Arrow />
              </a>
            </div>
          </ESection>
        </div>
      </header>

      {/* KLIEN: berjalan terus */}
      <ESection show={clients.length > 0}>
        <section className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6 md:py-16">
          <EBlock
            path="clients.items"
            label="Klien"
            empty={clients.length === 0}
            emptyText="Belum ada nama klien. Klik untuk menambah."
          >
            <div className="sv-marquee" aria-label="Klien kami">
              <div className="sv-track">
                {[0, 1].map((copy) => (
                  <ul
                    key={copy}
                    aria-hidden={copy === 1 ? "true" : undefined}
                    className="flex shrink-0 items-center gap-14 pr-14"
                  >
                    {marqueeGroup.map((name, i) => (
                      <li
                        key={`${name}-${i}`}
                        className="flex items-center gap-3 whitespace-nowrap text-xl font-semibold tracking-tight text-neutral-700"
                      >
                        <Spark />
                        {name}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </EBlock>
        </section>
      </ESection>

      {/* TENTANG: teks terisi pelan-pelan saat di-scroll */}
      <ESection show={hasAbout}>
        <Section id="tentang" title="Tentang kami">
          <EText
            as="p"
            path="about.body"
            value={about.body}
            label="Tentang kami"
            placeholder="Ceritakan tentang studiomu"
            className="sv-fill max-w-4xl whitespace-pre-line text-2xl leading-relaxed md:ml-auto md:text-4xl md:leading-snug"
          />
        </Section>
      </ESection>

      {/* GALERI: foto ke-1, 6, 11 dibikin besar. Tiap foto bergeser pelan saat di-scroll */}
      <ESection show={gallery.length > 0}>
        <Section id="galeri" title="Galeri">
          <EBlock
            path="gallery.items"
            label="Galeri"
            empty={gallery.length === 0}
            emptyText="Belum ada foto. Klik untuk menambah foto galeri."
          >
            <ul className="grid grid-flow-dense auto-rows-[10rem] grid-cols-2 gap-3 md:auto-rows-[15rem] md:grid-cols-4">
              {gallery.map((item, i) => (
                <li
                  key={`${item.image}-${i}`}
                  className={`sv-pop group relative overflow-hidden rounded-2xl bg-neutral-200 ${
                    i % 5 === 0 ? "col-span-2 row-span-2" : ""
                  }`}
                >
                  <img
                    src={assets[item.image]}
                    alt={text(item.caption)}
                    loading="lazy"
                    className="sv-parallax h-full w-full scale-[1.15] object-cover transition-[scale] duration-700 ease-out group-hover:scale-[1.24] motion-reduce:transition-none"
                  />
                  {text(item.caption) && (
                    <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 pt-10 text-sm text-white transition-transform duration-500 md:translate-y-full md:group-hover:translate-y-0">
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
            <div className="sv-reveal">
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
            </div>
          </ELocked>
        </Section>
      </ESection>

      {/* KONTAK */}
      <ESection show={hasContact}>
        <section
          id="kontak"
          className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pb-6 pt-10 md:px-6"
        >
          <div className="sv-reveal relative overflow-hidden rounded-[2rem] bg-[var(--primary)] px-6 py-16 text-[var(--on-primary)] md:px-16 md:py-24">
            <div className="sv-blob pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
            <div className="sv-blob sv-blob-2 pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div className="relative flex flex-col gap-10">
              <h2 className="sv-display max-w-3xl text-4xl leading-[1.05] tracking-tight md:text-7xl">
                Punya momen yang ingin diabadikan? Ceritakan ke kami.
              </h2>
              <EBlock
                path="contact"
                label="Kontak"
                empty={!hasContact}
                emptyText="Belum ada kontak. Klik untuk mengisi."
              >
                <div className="flex flex-col gap-8">
                  <div className="flex flex-wrap gap-3 text-lg">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-current/30 px-6 py-3 transition-colors duration-300 hover:bg-[var(--on-primary)] hover:text-[var(--primary)]"
                      >
                        WhatsApp
                        <Arrow />
                      </a>
                    )}
                    {email && (
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex items-center gap-2 break-all rounded-full border border-current/30 px-6 py-3 transition-colors duration-300 hover:bg-[var(--on-primary)] hover:text-[var(--primary)]"
                      >
                        {email}
                        <Arrow />
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-current/30 px-6 py-3 transition-colors duration-300 hover:bg-[var(--on-primary)] hover:text-[var(--primary)]"
                      >
                        Instagram
                        <Arrow />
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
          </div>
        </section>
      </ESection>

      {/* KAKI */}
      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-8 text-sm text-neutral-500 md:px-6">
        <p>
          © {new Date().getFullYear()} {title}
        </p>
        <a href="#atas" className="transition-colors hover:text-neutral-900">
          Kembali ke atas
        </a>
      </footer>
    </main>
  );
}

// Penanda untuk editor: template ini sudah memakai komponen E* (bisa diedit visual).
FotograferProfile.inlineEditable = true;
