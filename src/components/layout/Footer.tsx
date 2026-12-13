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
      <div className="relative mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-6 shadow-xl sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
              Vrei un automat de lapte sau echipamente de răcire?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
              Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
            </p>
          </div>
          <Link
            href={ctaLink.href}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 sm:w-auto"
          >
            {ctaLink.label} →
          </Link>
        </div>
      </div>

      {/* Zona principală: Brand + Coloane navigare */}
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Coloana Brand & Contact */}
        <div className="lg:col-span-5">
          <Link href="/" aria-label={brand.name} className="inline-block">
            <Logo variant="dark" />
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            {brand.description}
          </p>

          <address className="mt-6 space-y-2 text-sm not-italic text-slate-400">
            <p>
              <a
                href={brand.contact.phoneHref}
                className="font-medium text-slate-200 transition hover:text-cyan-400"
              >
                {brand.contact.phone}
              </a>
            </p>
            <div className="space-y-0.5">
              <p>{brand.contact.address}</p>
              <p className="text-xs text-slate-500">{brand.contact.schedule}</p>
            </div>
          </address>
        </div>

        {/* Coloane navigare */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="inline-block text-sm text-slate-400 transition hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* Bara de jos: Plăți Corporate + Linkuri legale & ANPC + Copyright */}
      <div className="border-t border-slate-800/80 bg-slate-950/60">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          {/* Rândul 1: Logo-uri Plăți (stânga) & Linkuri legale + ANPC (dreapta) */}
          <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-800/60 pb-5 md:flex-row md:items-center">
            {/* Metode de plată corporate (monocrom alb/albastru fără contur) */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 select-none">
              <span className="text-sm font-extrabold tracking-tight text-sky-400/90">
                viva<span className="font-normal text-slate-400">.com</span>
              </span>
              <span className="text-sm font-black italic tracking-wider text-slate-300">
                VISA
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight text-slate-300">
                <span className="inline-flex -space-x-1.5 opacity-80">
                  <span className="h-3 w-3 rounded-full bg-sky-400" />
                  <span className="h-3 w-3 rounded-full bg-slate-400" />
                </span>
                mastercard
              </span>
              <span className="text-xs font-bold tracking-tight text-slate-300">
                 Pay
              </span>
              <span className="text-xs font-bold tracking-tight text-slate-300">
                <span className="text-sky-400">G</span> Pay
              </span>
            </div>

            {/* Linkuri legale & ANPC */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {legalLinks.map((link) => (
                <Link key={link.label} href={link.href} className="transition hover:text-slate-300">
                  {link.label}
                </Link>
              ))}
              <a
                href="https://anpc.ro"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="transition hover:text-sky-400"
              >
                ANPC – SAL
              </a>
              <a
                href="https://europa.eu"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="transition hover:text-sky-400"
              >
                Soluționarea Litigiilor
              </a>
            </div>
          </div>

          {/* Rândul 2: Copyright */}
          <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
            <p>
              © <CurrentYear /> <strong className="font-medium text-slate-400">{brand.name}</strong>. All rights reserved BM • Vendor Milk Ltd.
            </p>
            <p className="text-[11px] text-slate-600">
              Sisteme automate de distribuție lapte proaspăt
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
