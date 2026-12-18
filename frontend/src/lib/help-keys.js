// Taruh sebagai lib/help-keys.js
//
// Pemetaan halaman -> key bantuan. Satu key per halaman (bukan path URL). Admin membuat halaman bantuan
// dengan key yang SAMA PERSIS (/admin/help/create). Tombol "?" muncul di halaman itu hanya kalau key-nya
// ada di GET /api/help (halaman bantuan aktif).
//
// `href` = path di sidebar. Pencocokan memakai awalan terpanjang, jadi /client/123 ikut key "client".
// Halaman admin (/admin/...) sengaja tidak ada di sini, jadi admin tidak punya tombol "?".
// Halaman baru: tambah satu baris di sini, lalu buat halaman bantuannya (key sama) lewat admin.

export const HELP_PAGES = [
  { key: "dashboard", href: "/dashboard", name: "Dashboard" },
  { key: "booking", href: "/booking", name: "Booking" },
  {
    key: "booking-requests",
    href: "/booking-requests",
    name: "Permintaan Booking",
  },
  { key: "customers", href: "/client", name: "Klien" },
  { key: "calendar", href: "/calendar", name: "Kalender" },
  { key: "collages", href: "/collages", name: "Kolase Instagram" },
  { key: "company-profile", href: "/company-profile", name: "Website" },
  { key: "pipeline", href: "/pipeline", name: "Pipeline" },
  { key: "workflow", href: "/workflow", name: "Alur Kerja" },
  { key: "checklist", href: "/checklist", name: "Template Ceklis" },
  { key: "chat-template", href: "/chat-template", name: "Template Chat" },
  { key: "packages", href: "/packages", name: "Paket Layanan" },
  { key: "additional-cost", href: "/additional-cost", name: "Biaya Tambahan" },
  {
    key: "booking-requests",
    href: "/booking-requests",
    name: "Permintaan Booking",
  },
  {
    key: "modal-template",
    href: "/modal-template",
    name: "Modal setiap booking",
  },
  { key: "report", href: "/report", name: "Laporan Keuangan" },
];

// Cocok terpanjang: /booking/123 -> entri /booking. Tidak ada kecocokan -> null.
export function getHelpEntry(pathname) {
  if (!pathname) return null;
  return (
    HELP_PAGES.filter(
      (p) => pathname === p.href || pathname.startsWith(`${p.href}/`),
    ).sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
