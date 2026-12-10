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
      {/* Linie fină de accent cyan/albastru în partea de sus */}
      <div className="h-1 w-full bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600" />

      {/* Efect discret de lumină în fundal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 opacity-15 blur-3xl"
      >
        <div className="h-64 w-[44rem] rounded-full bg-gradient-to-r from-cyan-400 to-blue-600" />
      </div>

      {/* Secțiunea CTA (Card corporate cu gradient subtil) */}
      <div className="relative mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/60 p-8 shadow-xl sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-400">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              Soluții profesionale de vending & răcire
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Vrei un automat de lapte sau echipamente de răcire?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
              Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              href={ctaLink.href}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {ctaLink.label}
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Zona principală cu informații brand + coloane de navigare */}
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Coloana Brand & Contact (5 coloane pe desktop) */}
        <div className="sm:col-span-2 lg:col-span-5">
          <Link
            href="/"
            aria-label={`${brand.name}, pagina principală`}
            className="inline-block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Logo variant="dark" />
          </Link>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            {brand.description}
          </p>

          {/* Date de contact cu iconițe */}
          <address className="mt-6 space-y-3 text-sm not-italic text-slate-400">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-cyan-400">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <a href={brand.contact.phoneHref} className="font-medium text-slate-200 transition hover:text-cyan-400">
                {brand.contact.phone}
              </a>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-cyan-400">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
                  <path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
                </svg>
              </span>
              <a href={`mailto:${brand.contact.email}`} className="transition hover:text-cyan-400">
                {brand.contact.email}
              </a>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-cyan-400">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <div>
                <p>{brand.contact.address}</p>
                <p className="mt-0.5 text-xs text-slate-500">{brand.contact.schedule}</p>
              </div>
            </div>
          </address>
        </div>

        {/* Coloanele de navigare (7 coloane pe desktop, împărțite egal) */}
        <div className="grid grid-cols-2 gap-8 sm:col-span-2 sm:grid-cols-3 lg:col-span-7">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="group inline-flex items-center text-sm text-slate-400 transition-colors hover:text-white"
                    >
                      <span className="mr-0 h-1 w-0 rounded-full bg-cyan-400 transition-all duration-200 group-hover:mr-2 group-hover:w-1.5" />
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
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              © <CurrentYear /> <strong className="font-medium text-slate-400">{brand.name}</strong>. Toate drepturile rezervate.
            </span>
            <span className="hidden text-slate-700 sm:inline">•</span>
            <span>
              {brand.legalName} · CUI {brand.cui}
            </span>
          </div>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-slate-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
