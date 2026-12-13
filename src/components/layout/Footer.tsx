/**
 * src/components/layout/Footer.tsx
 */
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-slate-950 text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600" />

      {/* Secțiunea CTA */}
      <div className="relative mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-8 shadow-xl sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Vrei un automat de lapte sau echipamente de răcire?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
              Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
            </p>
          </div>
          <Link
            href={ctaLink.href}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
          >
            {ctaLink.label} →
          </Link>
        </div>
      </div>

      {/* Zona principală */}
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="sm:col-span-2 lg:col-span-5">
          <Link href="/" aria-label={brand.name} className="inline-block">
            <Logo variant="dark" />
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            {brand.description}
          </p>

          {/* Contact (fără email) */}
          <address className="mt-6 space-y-2.5 text-sm not-italic text-slate-400">
            <p>
              <a href={brand.contact.phoneHref} className="font-medium text-slate-200 transition hover:text-cyan-400">
                📞 {brand.contact.phone}
              </a>
            </p>
            <div>
              <p>📍 {brand.contact.address}</p>
              <p className="mt-0.5 text-xs text-slate-500">{brand.contact.schedule}</p>
            </div>
          </address>

          {/* Logo-uri procesator & carduri */}
          <div className="mt-6 border-t border-slate-800/70 pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              Plăți contactless & card acceptate
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="flex h-8 items-center rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-extrabold text-white">
                <span className="mr-1.5 h-2 w-2 rounded-full bg-cyan-400" />
                viva<span className="text-cyan-400">.com</span>
              </span>
              <span className="flex h-8 items-center rounded-lg border border-slate-800 bg-slate-900 px-3 text-sm font-black italic text-blue-400">
                VISA
              </span>
              <span className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-slate-200">
                <span className="flex -space-x-1.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-red-500/90" />
                  <span className="h-3.5 w-3.5 rounded-full bg-amber-400/90" />
                </span>
                mastercard
              </span>
              <span className="flex h-8 items-center rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-xs font-bold text-white">
                 Pay
              </span>
              <span className="flex h-8 items-center rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-xs font-bold text-white">
                <span className="text-sky-400">G</span> Pay
              </span>
            </div>
          </div>
        </div>

        {/* Coloane navigare */}
        <div className="grid grid-cols-2 gap-8 sm:col-span-2 sm:grid-cols-3 lg:col-span-7">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm text-slate-400 transition hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* Bara legală & Copyright */}
      <div className="border-t border-slate-800/80 bg-slate-950/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            © <CurrentYear /> <strong className="font-medium text-slate-400">{brand.name}</strong>. All rights reserved BM • Vendor Milk Ltd.
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {legalLinks.map((link) => (
              <Link key={link.label} href={link.href} className="transition hover:text-slate-300">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
