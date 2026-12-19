/**
 * ============================================================================
 * @file        src/app/layout.tsx
 * @project     Vendor Milk Portal (www.vendormilk.online)
 * @description Root Layout principal: 
 *              metadatele SEO, Open Graph și datele structurate Schema.org.
 * @author      Vendor Milk Ltd. (BM) B Marius 2026-2027
 * @copyright   © 2026 Vendor Milk Ltd. Toate drepturile rezervate.
 * @license     Proprietary - Utilizarea sau distribuirea neautorizată este interzisă.
 * @versions  0.1.13 
 * 
 * ============================================================================
 */

import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import "mapbox-gl/dist/mapbox-gl.css";
import { brand } from "@/lib/brand";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { Analytics } from '@vercel/analytics/next';

const display = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
});

const body = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vendormilk.online"),
  title: {
    default: `${brand.name} | ${brand.tagline}`,
    template: `%s | ${brand.name}`,
  },
  description:
    "Producem și închiriem automate de lapte proaspăt cu răcire, plată contactless cu cardul și telemetrie în timp real. Soluții complete pentru fermieri și afaceri locale.",
  keywords: [
    "automate de lapte",
    "automat lapte proaspat",
    "dozator lapte",
    "tancuri de racire lapte",
    "automat lapte cu plata card",
    "vanzare directa lapte fermieri",
    "Vendor Milk Romania",
  ],
  authors: [{ name: "Vendor Milk Ltd." }],
  creator: brand.name,
  publisher: "Vendor Milk Ltd.",
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },

  openGraph: {
    type: "website",
    locale: "ro_RO",
    url: "https://vendormilk.online",
    siteName: brand.name,
    title: `${brand.name} | Automate de lapte și echipamente de răcire`,
    description:
      "Automate de lapte inteligente cu monitorizare GPS, control temperatură în timp real și plată cu cardul.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: `${brand.name} - Automate de lapte proaspăt`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brand.name} | Automate de lapte cu răcire`,
    description:
      "Producem și închiriem automate de lapte cu monitorizare în timp real pentru fermieri.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand.name,
    legalName: "Vendor Milk Ltd.",
    url: "https://vendormilk.online",
    logo: "https://vendormilk.online",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+40-765-332-178",
      contactType: "sales",
      email: "contact@vendormilk.online",
      areaServed: "RO",
      availableLanguage: "Romanian",
    },
    address: {
      "@type": "PostalAddress",
      addressCountry: "RO",
    },
  };

  return (
    <html lang="ro" className={`${display.variable} ${body.variable}`}>
      <body>
        <PwaRegister />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js');
                });
              }
            `,
          }}
        />
        <Analytics />
      </body>
    </html>
  );
}
//***************************************end of story  *********************************** */