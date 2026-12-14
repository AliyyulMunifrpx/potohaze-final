// Taruh di components/compro/templates/minimalis-profile.jsx
// Tampilan untuk template dengan key "minimalis" (schema: example-template-minimalis.json).
// Komponen server biasa (tanpa hook), jadi bisa dirender langsung oleh app/[slug]/page.jsx.
//
// props:
//  - content: { theme, sections } dari API publik. Semua nilai boleh kosong / null.
//  - assets: peta { idFoto: url }. Id yang tidak ada di sini = foto sudah hilang: tampil tanpa gambar.
//
// Pakai <img> biasa (bukan next/image) supaya tidak perlu mendaftarkan domain storage di next.config.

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

export default function MinimalisProfile({ content, assets = {} }) {
  const theme = content?.theme ?? {};
  const s = content?.sections ?? {};
  const hero = s.hero ?? {};
  const about = s.about ?? {};
  const contact = s.contact ?? {};

  const color = /^#[0-9a-fA-F]{6}$/.test(theme.primary_color ?? "")
    ? theme.primary_color
    : "#111111";
  const logo = theme.logo ? assets[theme.logo] : null;
  const cover = hero.cover ? assets[hero.cover] : null;

  const gallery = list(s.gallery?.items).filter(
    (i) => i?.image && assets[i.image],
  );
  const packages = list(s.packages?.items).filter((p) => text(p?.name));
  const wa = whatsappDigits(contact.whatsapp);
  const email = text(contact.email);
  const instagram = text(contact.instagram);
  const address = text(contact.address);
  const hasContact = wa || email || instagram || address;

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
        {logo && (
          <img
            src={logo}
            alt="Logo"
            className="h-12 w-auto self-start object-contain"
          />
        )}
        <div className="flex flex-col gap-3">
          <h1
            className="text-4xl font-semibold tracking-tight sm:text-6xl"
            style={{ color }}
          >
            {text(hero.title)}
          </h1>
          {text(hero.subtitle) && (
            <p className="max-w-2xl whitespace-pre-line text-lg text-neutral-600">
              {text(hero.subtitle)}
            </p>
          )}
        </div>
        {cover && (
          <img
            src={cover}
            alt={text(hero.title)}
            className="aspect-[16/9] w-full rounded-2xl object-cover"
          />
        )}
      </header>

      {/* TENTANG */}
      {text(about.body) && (
        <Section title="Tentang kami">
          <p className="max-w-3xl whitespace-pre-line leading-relaxed text-neutral-700">
            {text(about.body)}
          </p>
        </Section>
      )}

      {/* GALERI */}
      {gallery.length > 0 && (
        <Section title="Galeri">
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
        </Section>
      )}

      {/* PAKET */}
      {packages.length > 0 && (
        <Section title="Paket">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((p, i) => (
              <li
                key={`${p.name}-${i}`}
                className="flex flex-col gap-2 rounded-2xl border border-neutral-200 p-5"
              >
                <p className="text-lg font-semibold">{text(p.name)}</p>
                {text(p.price_text) && (
                  <p className="text-xl font-semibold" style={{ color }}>
                    {text(p.price_text)}
                  </p>
                )}
                {text(p.description) && (
                  <p className="whitespace-pre-line text-sm text-neutral-600">
                    {text(p.description)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* KONTAK */}
      {hasContact && (
        <Section title="Kontak">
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
        </Section>
      )}

      <footer className="px-6 py-10 text-center text-sm text-neutral-400">
        {text(hero.title)}
      </footer>
    </main>
  );
}
