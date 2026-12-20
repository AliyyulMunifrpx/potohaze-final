export const PAGES = {
  "/dashboard": {
    title: (user) => `Selamat datang ${user?.name ?? ""}`,
    action: { key: "booking", label: "Booking" },
  },
  "/booking": {
    title: () => "Booking",
    action: { key: "booking", label: "Booking" },
  },
  "/client": {
    title: () => "Klien",
    action: { key: "customer", label: "Klien" },
  },
  "/calendar": {
    title: () => "Kalender",
    action: { key: "booking", label: "Booking" },
  },
  "/checklist": {
    title: () => "Ceklis",
    action: { key: "checklist", label: "Ceklis" },
  },
  "/additional-cost": {
    title: () => "Biaya Tambahan",
    action: { key: "additional-cost", label: "Biaya" },
  },
  "/modal-template": {
    title: () => "Template Modal",
    action: { key: "modal-template", label: "Template" },
  },
  "/workflow": {
    title: () => "Workflow",
    action: { key: "workflow", label: "Tahap" },
  },
  "/booking-requests": {
    title: () => "Permintaan Booking",
    action: { key: "requests", label: "Atur Form" },
  },
  "/pipeline": {
    title: () => "Pipeline",
  },
  "/chat-template": {
    title: () => "Template Chat",
    action: { key: "chat-template", label: "Template" },
  },
  // BARU. Ganti "/packages" kalau halaman paket di proyekmu ada di path lain (mis. "/package").
  "/packages": {
    title: () => "Paket",
    action: { key: "package", label: "Paket" },
  },
  "/payments": {
    title: () => "Rekening Pembayaran",
    action: { key: "bank-accounts", label: "Rekening" },
  },
  "/business": {
    title: () => "Pengaturan Bisnis",
  },
  "/collages": {
    title: () => "Kolase Instagram",
  },
  "/profile": {
    title: () => "Profil",
  },
  "/account": {
    title: () => "Pengaturan AKun",
  },
  "/settings": {
    title: () => "Pengaturan",
  },
  "/report": {
    title: () => "Laporan",
  },
  "/company-profile": {
    title: () => "Website",
  },
  "/admin/collage-templates": {
    title: () => "Kolase Instagram",
    action: {
      key: "collages",
      label: "Kolase Instagram",
      href: "/admin/collage-templates/create",
    },
  },
  "/admin/company-profile": {
    title: () => "Tempalte Landing Page",
    action: {
      key: "compro",
      label: "Landing Page",
      href: "/admin/company-profile/create",
    },
  },
  "/admin/users": {
    title: () => "Kelola Pengguna",
  },
  "/admin": {
    title: (user) => `Selamat datang ${user?.name ?? ""}`,
  },
  "/admin/help": {
    title: () => "Bantuan",
    action: { key: "help", label: "Bantuan", href: "/admin/help/create" },
  },
};

// Cocok terpanjang, jadi /dashboard/booking/123 tetap memakai /dashboard/booking.
export function getPage(pathname) {
  const match = Object.keys(PAGES)
    .filter((p) => pathname === p || pathname.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0];

  return match ? PAGES[match] : null;
}
