import Link from "next/link";
import {
  IoPerson,
  IoShieldCheckmark,
  IoCard,
  IoOptions,
  IoStorefront,
  IoDiamond,
  IoChevronForward,
} from "react-icons/io5";

// Satu-satunya tempat daftar menu pengaturan. Tambah / ubah di sini saja.
const SECTIONS = [
  {
    href: "/profile",
    label: "Profil",
    description: "Nama, foto, dan zona waktu",
    icon: IoPerson,
  },
  {
    href: "/account",
    label: "Akun",
    description: "Email dan kata sandi",
    icon: IoShieldCheckmark,
  },
  {
    href: "/payments",
    label: "Pembayaran",
    description: "Rekening untuk menerima pembayaran",
    icon: IoCard,
  },
  {
    href: "/preferences",
    label: "Preferensi",
    description: "Tema tampilan",
    icon: IoOptions,
  },
  {
    href: "/business",
    label: "Bisnis",
    description: "Data studio, sosmed, dan logo",
    icon: IoStorefront,
  },
  {
    href: "/subscriptions",
    label: "Langganan",
    description: "Paket, masa aktif, dan pembelian",
    icon: IoDiamond,
  },
];

export default function SettingsPage() {
  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <nav aria-label="Pengaturan" className="rounded-md bg-primary p-2">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map(({ href, label, description, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex items-center gap-3 rounded-2xl border border-secondary/15 bg-surface p-4 outline-none transition-colors duration-200 hover:border-accent focus-visible:ring-1 focus-visible:ring-accent"
              >
                <span className="flex shrink-0 items-center justify-center rounded-full bg-primary p-3 text-secondary transition-colors duration-200 group-hover:bg-accent group-hover:text-primary">
                  <Icon size={20} aria-hidden="true" />
                </span>

                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{label}</span>
                  <span className="truncate text-sm text-secondary/60">
                    {description}
                  </span>
                </span>

                <IoChevronForward
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-secondary/40 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
