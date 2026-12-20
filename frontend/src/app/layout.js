import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers.js";
import { appData } from "../data/app.js";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.potomanager.com";

const TITLE = `${appData.name} | Aplikasi Manajemen Booking & Klien untuk Fotografer`;
const DESCRIPTION =
  "Kelola booking, klien, alur kerja, template ceklis dan chat, paket layanan, sampai laporan keuangan studio foto kamu dalam satu aplikasi. Coba gratis 7 hari.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: `%s | ${appData.name}`,
  },
  description: DESCRIPTION,
  applicationName: appData.name,
  keywords: [
    "aplikasi fotografer",
    "manajemen booking fotografer",
    "aplikasi booking studio foto",
    "manajemen klien fotografer",
    "workflow fotografer",
    "laporan keuangan fotografer",
    "paket foto",
    "kolase instagram",
    appData.name,
  ],
  authors: [{ name: appData.founder }],
  creator: appData.founder,
  publisher: appData.name,
  category: "business",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: appData.name,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/assets/og-image.png", // 1200x630, buat file ini
        width: 1200,
        height: 630,
        alt: `${appData.name} - manajemen bisnis fotografer`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/assets/og-image.png"],
  },
  icons: {
    icon: appData.logo_url,
    shortcut: appData.logo_url,
    apple: appData.logo_url,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  verification: {
    google: "wT0Ml1QryzZzgy8H9ytBvTLYujvC34l9KjNj6kuk3HE",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

// Data terstruktur untuk Google (info bisnis dari appData)
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: appData.name,
      url: SITE_URL,
      logo: `${SITE_URL}${appData.logo_url}`,
      email: appData.email,
      telephone: appData.whatsapp,
      founder: { "@type": "Person", name: appData.founder },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Magelang",
        addressCountry: "ID",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: appData.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: DESCRIPTION,
      url: SITE_URL,
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "IDR" },
        {
          "@type": "Offer",
          name: "PRO 30 hari",
          price: "20000",
          priceCurrency: "IDR",
        },
        {
          "@type": "Offer",
          name: "PRO 365 hari",
          price: "200000",
          priceCurrency: "IDR",
        },
      ],
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
