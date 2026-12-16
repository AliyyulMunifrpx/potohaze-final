// Taruh sebagai app/[slug]/page.jsx  (halaman publik per slug akun, komponen server)
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan.
//
// SATU slug untuk semuanya (slug akun, diatur di halaman Bisnis):
//   1. GET /api/public/company-profiles/:slug  -> 200: tampilkan company profile (paket + form ada di dalamnya)
//   2. 404 -> tampilkan form booking standalone (PublicBookingFormPage memuat GET /api/public/booking-forms/:slug
//      di browser; 404 di sana = halaman "tidak ditemukan")
// Compro yang di-unpublish / terkunci otomatis jatuh ke form standalone.
//
// Catatan:
//  - Route statis yang sudah ada (admin, login, dll.) tetap menang atas [slug] di Next, jadi tidak bentrok.
//    Backend juga melarang slug yang dicadangkan (SLUG_RESERVED), tapi cocokkan daftarnya dengan folder
//    di app/ kalau kamu menambah halaman baru.
//  - Fetch compro dilakukan di server, jadi perlu alamat API yang absolut. Isi env API_BASE_URL
//    (mis. https://api.domainmu.com); kalau FE dan API satu domain lewat rewrite, pakai alamat FE itu.
//  - Cache memakai revalidate 60 detik, sama dengan Cache-Control backend.
//  - Form standalone dimuat di browser (bukan di server) supaya batas 120/menit per IP dihitung per pengunjung.
//    Akibatnya slug yang tidak ada tampil sebagai halaman "tidak ditemukan" dengan status HTTP 200 (soft 404).

import { COMPRO_TEMPLATES } from "../../components/compro/templates/index.js";
import PublicBookingFormPage from "../../components/public/booking-form/public-booking-form-page.jsx";

const API_BASE =
  process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "";
const REVALIDATE_SECONDS = 3600;

async function getProfile(slug) {
  const res = await fetch(
    `${API_BASE}/api/public/company-profiles/${encodeURIComponent(slug)}`,
    { next: { revalidate: REVALIDATE_SECONDS } },
  );

  // 404 dipakai backend untuk semua alasan "tidak tampil" (belum publish, di-unpublish, PRO habis, dll.)
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gagal memuat company profile (${res.status})`);

  const body = await res.json();
  console.log(body);
  return body?.data ?? null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params; // di Next 15 `params` berupa Promise; await juga aman di versi lama
  const profile = await getProfile(slug).catch(() => null);
  if (!profile) return { title: "Booking" };

  const hero = profile.content?.sections?.hero ?? {};
  const cover = hero.cover ? profile.assets?.[hero.cover] : null;
  const title =
    typeof hero.title === "string" && hero.title.trim()
      ? hero.title.trim()
      : slug;
  const description =
    typeof hero.subtitle === "string"
      ? hero.subtitle.trim().slice(0, 160)
      : undefined;

  return {
    title,
    description,
    openGraph: { title, description, ...(cover && { images: [cover] }) },
  };
}

export default async function PublicSlugPage({ params }) {
  const { slug } = await params;
  const profile = await getProfile(slug);
  console.log(profile);
  // Tidak ada compro tayang: form booking standalone (atau "tidak ditemukan" kalau form-nya juga tidak ada).
  if (!profile) return <PublicBookingFormPage slug={slug} />;

  // Komponen tampilan dipilih dari template yang dipakai SAAT PUBLISH.
  const Template = COMPRO_TEMPLATES[profile.template?.key];
  if (!Template) {
    // Key sudah ada di backend tapi komponen FE-nya belum didaftarkan.
    console.error(
      `Template compro "${profile.template?.key}" belum didaftarkan di COMPRO_TEMPLATES`,
    );
    return <PublicBookingFormPage slug={slug} />;
  }

  // packages = paket publik (urut harga termurah, [] kalau tidak ada); booking_form = { slug } atau null.
  // Template boleh memakai keduanya lewat <BookingSection /> (components/public/booking-form/booking-section.jsx).
  return (
    <Template
      content={profile.content}
      assets={profile.assets ?? {}}
      publicPackages={profile.packages ?? []}
      bookingForm={profile.booking_form ?? null}
    />
  );
}
