/**
 * src/components/layout/Footer.tsx
 */
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-black text-neutral-300">
      <div className="h-1 w-full bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600" />

      {/* Secțiunea CTA */}
      <div className="relative mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-900/70 p-6 shadow-2xl sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
              Vrei un automat de lapte sau echipamente de răcire?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400 sm:text-base">
              Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
            </p>
          </div>
          <Link
            href={ctaLink.href}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-black shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 sm:w-auto"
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
          <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">
            {brand.description}
          </p>

          {/* Secțiunea de Telefon & Contact refăcută */}
          <address className="mt-6 not-italic">
            <div className="rounded-xl border border-neutral-800 bg-neutral-950/90 p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-500/20 bg-cyan-500/10 text-cyan-400">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                    />
                  </svg>
                </div>
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Telefon Suport & Vânzări
                  </span>
                  <a
                    href={brand.contact.phoneHref}
                    className="mt-0.5 inline-block text-base font-bold tracking-tight text-white transition hover:text-cyan-400"
                  >
                    {brand.contact.phone}
                  </a>
                </div>
              </div>

              <div className="mt-3.5 space-y-1 border-t border-neutral-800/80 pt-3 text-sm text-neutral-400">
                <p>{brand.contact.address}</p>
                <p className="text-xs text-neutral-500">{brand.contact.schedule}</p>
              </div>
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
                      className="inline-block text-sm text-neutral-400 transition hover:text-white"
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
      <div className="border-t border-neutral-800/90 bg-neutral-950">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-xs text-neutral-500 sm:px-6 lg:px-8">
          {/* Rândul 1: Logo-uri Plăți (stânga) & Linkuri legale + ANPC (dreapta) */}
          <div className="flex flex-col items-start justify-between gap-4 border-b border-neutral-800/70 pb-5 md:flex-row md:items-center">
            {/* Metode de plată corporate (monocrom alb/albastru fără contur) */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 select-none">
              <span className="text-sm font-extrabold tracking-tight text-sky-400">
                viva<span className="font-normal text-neutral-400">.com</span>
              </span>
              <span className="text-sm font-black italic tracking-wider text-neutral-200">
                VISA
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight text-neutral-200">
                <span className="inline-flex -space-x-1.5 opacity-90">
                  <span className="h-3 w-3 rounded-full bg-sky-400" />
                  <span className="h-3 w-3 rounded-full bg-neutral-400" />
                </span>
                mastercard
              </span>
              <span className="text-xs font-bold tracking-tight text-neutral-200">
                 Pay
              </span>
              <span className="text-xs font-bold tracking-tight text-neutral-200">
                <span className="text-sky-400">G</span> Pay
              </span>
            </div>

            {/* Linkuri legale & ANPC */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {legalLinks.map((link) => (
                <Link key={link.label} href={link.href} className="transition hover:text-neutral-200">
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
              © <CurrentYear /> <strong className="font-medium text-neutral-300">{brand.name}</strong>. All rights reserved BM • Vendor Milk Ltd.
            </p>
            <p className="text-[11px] text-neutral-600">
              Sisteme automate de distribuție lapte proaspăt
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
