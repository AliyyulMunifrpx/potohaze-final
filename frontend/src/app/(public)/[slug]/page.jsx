// Taruh sebagai app/[slug]/page.jsx  (halaman publik company profile, komponen server)
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan.
//
// Catatan:
//  - Route statis yang sudah ada (admin, login, dll.) tetap menang atas [slug] di Next, jadi tidak bentrok.
//    Backend juga melarang slug yang dicadangkan (SLUG_RESERVED), tapi cocokkan daftarnya dengan folder
//    di app/ kalau kamu menambah halaman baru.
//  - Fetch dilakukan di server, jadi perlu alamat API yang absolut. Isi env API_BASE_URL
//    (mis. https://api.domainmu.com); kalau FE dan API satu domain lewat rewrite, pakai alamat FE itu.
//  - Cache memakai revalidate 60 detik, sama dengan Cache-Control backend.

import { notFound } from "next/navigation";
import { COMPRO_TEMPLATES } from "../../../components/compro/templates/index.js";

const API_BASE =
  process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "";
const REVALIDATE_SECONDS = 60;

async function getProfile(slug) {
  const res = await fetch(
    `${API_BASE}/api/public/company-profiles/${encodeURIComponent(slug)}`,
    { next: { revalidate: REVALIDATE_SECONDS } },
  );

  // 404 dipakai backend untuk semua alasan "tidak tampil" (belum publish, di-unpublish, PRO habis, dll.)
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gagal memuat company profile (${res.status})`);

  const body = await res.json();
  return body?.data ?? null;
}

export async function generateMetadata({ params }) {
  const { slug } = await params; // di Next 15 `params` berupa Promise; await juga aman di versi lama
  const profile = await getProfile(slug).catch(() => null);
  if (!profile) return { title: "Tidak ditemukan" };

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

export default async function PublicComproPage({ params }) {
  const { slug } = await params;
  const profile = await getProfile(slug);
  if (!profile) notFound();

  // Komponen tampilan dipilih dari template yang dipakai SAAT PUBLISH.
  const Template = COMPRO_TEMPLATES[profile.template?.key];
  if (!Template) {
    // Key sudah ada di backend tapi komponen FE-nya belum didaftarkan.
    console.error(
      `Template compro "${profile.template?.key}" belum didaftarkan di COMPRO_TEMPLATES`,
    );
    notFound();
  }

  return <Template content={profile.content} assets={profile.assets ?? {}} />;
}
