/**
 * src/app/(kiosk)/layout.tsx
 * Layout full-screen dedicat tabletelor montate pe automatele de lapte.
 * authorȘ BM 26
 */
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Kiosk Automat Lapte | Vendor Milk',
  robots: { index: false, follow: false }, // Nu indexăm ecranele tabletelor în Google
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // 
};

export default function KioskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full select-none overflow-hidden bg-[#060B14] text-white antialiased">
      {children}
    </div>
  );
}
