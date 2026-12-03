/**
 * src/components/layout/Footer.tsx
 */
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      {/* Banda de apel la acțiune */}
      <div className="border-b border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">Vrei un automat de lapte la ferma ta?</h2>
            <p className="mt-1 text-sm text-slate-400">Spune-ne ce ai nevoie și îți pregătim o ofertă personalizată.</p>
          </div>
          <Link
            href={ctaLink.href}
            className="shrink-0 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            {ctaLink.label}
          </Link>
        </div>
      </div>

      {/* Coloane */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <Link href="/" aria-label="Vender-MLK, pagina principală" className="inline-block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
            <Logo variant="dark" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{brand.description}</p>

          <address className="mt-6 space-y-1.5 text-sm not-italic text-slate-400">
            <p>
              <a href={brand.contact.phoneHref} className="transition hover:text-white">{brand.contact.phone}</a>
            </p>
            <p>
              <a href={`mailto:${brand.contact.email}`} className="transition hover:text-white">{brand.contact.email}</a>
            </p>
            <p>{brand.contact.address}</p>
            <p>{brand.contact.schedule}</p>
          </address>
        </div>

        {footerColumns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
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

      {/* Bara de jos */}
      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:px-6 md:flex-row md:items-center lg:px-8">
          <p>
            © <CurrentYear /> {brand.name}. Toate drepturile rezervate. {brand.legalName} · CUI {brand.cui}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-white">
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