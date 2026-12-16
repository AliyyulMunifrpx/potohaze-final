import Image from "next/image";
import Link from "next/link";
import {
  IoCallOutline,
  IoLocationOutline,
  IoMailOutline,
} from "react-icons/io5";
import GridBackground from "./grid-background.jsx";
import { appData } from "../../data/app.js";

const MENU = [
  {
    judul: "Navigasi",
    links: [
      { label: "Fitur unggulan", href: "/#features" },
      { label: "Harga", href: "/#price" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    judul: "Legal",
    links: [
      { label: "Kebijakan privasi", href: "/privacy-policy" },
      { label: "Syarat dan ketentuan", href: "/terms-and-condition" },
      {
        label: "Pembayaran dan pengembalian",
        href: "/payment-policy",
      },
    ],
  },
];

const KONTAK = [
  {
    label: appData.email,
    href: `mailto:${appData.email}`,
    Icon: IoMailOutline,
  },
  {
    label: appData.whatsapp,
    href: `https://wa.me/${appData.whatsapp_chat}`,
    Icon: IoCallOutline,
  },
  { label: appData.address, Icon: IoLocationOutline },
];

const LINK = "text-secondary hover:text-accent transition-colors";

export default function Footer() {
  return (
    <footer className="w-full min-h-[50dvh] md:pt-24 flex flex-col bg-landing">
      <div className="w-full max-w-6xl mx-auto px-8 py-16 grid gap-10 md:grid-cols-3 lg:grid-cols-4">
        {" "}
        <Link
          href="#top"
          className="flex items-center gap-1 self-start md:row-span-2 lg:row-span-1"
        >
          {" "}
          <Image src={appData.logo_url} alt="" width={56} height={56} />
          <span className="text-lg text-secondary">{appData.name}</span>
        </Link>
        {MENU.map((grup) => (
          <nav key={grup.judul} aria-label={grup.judul}>
            <p className="mb-4 font-light uppercase text-secondary/70">
              {grup.judul}
            </p>
            <ul className="flex flex-col gap-3 text-sm">
              {grup.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="md:col-span-2 lg:col-span-1">
          {" "}
          <p className="mb-4 font-light uppercase text-secondary/70">Kontak</p>
          <ul className="flex flex-col gap-3 text-sm">
            {KONTAK.map(({ label, href, Icon }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="shrink-0 text-accent" aria-hidden="true" />
                {href ? (
                  <a href={href} className={LINK}>
                    {label}
                  </a>
                ) : (
                  <span className="text-secondary/70">{label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-auto py-6 text-center text-xs text-secondary/50">
        © 2026 {appData.name}
      </p>
    </footer>
  );
}
