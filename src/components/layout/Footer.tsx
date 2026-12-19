/**
 * src/components/layout/Footer.tsx
 * Componentă de server: nu mai are stare, deci nu mai e nevoie de 'use client'.
 */
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

// Telefonul publicat pe site. Când vrei un singur loc pentru date, mută-l în brand.contact.phone.
const PHONE = { label: '+40 765 332 178', href: 'tel:+40765332178' };

const ring =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400';

// Pe mobil linkurile au înălțime de ~44 px (ușor de atins), pe desktop sunt mai dense
const navLink = `inline-flex items-center rounded-sm py-3 text-sm text-neutral-300 transition-colors hover:text-white hover:underline hover:underline-offset-4 lg:py-1.5 ${ring}`;

const smallLink = `rounded-sm py-1 transition-colors hover:text-white hover:underline hover:underline-offset-4 ${ring}`;

export default function Footer() {
  return (
    <footer className="bg-black text-neutral-400">
      <div className="h-px w-full bg-cyan-500/30" />

      {/* Apel la acțiune: singurul element evidențiat din subsol */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <section
          aria-labelledby="footer-cta"
          className="rounded-xl border border-neutral-800 bg-neutral-950 p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:p-10"
        >
          <div className="max-w-xl">
            <h2 id="footer-cta" className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Vrei un automat de lapte sau echipamente de răcire?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
            <Link
              href={ctaLink.href}
              className={`inline-flex min-h-12 items-center justify-center rounded-lg bg-cyan-500 px-6 text-sm font-semibold text-black transition-colors hover:bg-cyan-400 ${ring}`}
            >
              {ctaLink.label}
            </Link>
            <a
              href={PHONE.href}
              className={`inline-flex min-h-12 items-center justify-center rounded-lg border border-neutral-700 px-6 text-sm font-semibold text-white transition-colors hover:border-neutral-500 ${ring}`}
            >
              Sună {PHONE.label}
            </a>
          </div>
        </section>
      </div>

      {/* Conținut principal */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
        <div className="lg:col-span-4">
          <Link href="/" aria-label={brand.name} className={`inline-block rounded-sm ${ring}`}>
            <Logo variant="dark" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">{brand.description}</p>
          <address className="mt-6 space-y-1.5 text-sm not-italic text-neutral-400">
            <p>{brand.contact.address}</p>
            <p>
              <a href={PHONE.href} className={`text-neutral-200 ${smallLink}`}>
                {PHONE.label}
              </a>
            </p>
          </address>
        </div>

        {/*
          O singură structură pentru toate ecranele: pe mobil două coloane, fără acordeon,
          deci toate linkurile se văd dintr-o privire și nu mai există linkuri ascunse
          care se pot atinge cu tastatura. Dacă numărul de coloane e impar, ultima ocupă tot rândul.
        */}
        <nav
          aria-label="Navigare subsol"
          className="grid grid-cols-2 gap-x-6 gap-y-8 border-t border-neutral-800 pt-8 sm:grid-cols-3 lg:col-span-8 lg:border-t-0 lg:pl-8 lg:pt-0"
        >
          {footerColumns.map((col) => (
            <div
              key={col.title}
              className="[&:last-child:nth-child(odd)]:col-span-2 sm:[&:last-child:nth-child(odd)]:col-span-1"
            >
              <h3 className="text-sm font-semibold text-white">{col.title}</h3>
              <ul className="mt-1 lg:mt-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={navLink}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Partea de jos */}
      <div className="border-t border-neutral-800 bg-neutral-950">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-xs leading-relaxed sm:px-6 lg:px-8">
          <p>
            Plată online securizată prin Viva.com: Visa, Mastercard, Apple Pay și Google Pay. Infrastructură cloud:
            Vercel și Neon.
          </p>

          <div className="flex flex-col gap-5 border-t border-neutral-800 pt-5 sm:flex-row sm:items-start sm:justify-between">
            <nav aria-label="Informații legale">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {legalLinks.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={smallLink}>
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a href="https://anpc.ro" target="_blank" rel="noopener noreferrer nofollow" className={smallLink}>
                    ANPC – SAL<span className="sr-only"> (se deschide într-o filă nouă)</span>
                  </a>
                </li>
                <li>
                  <a href="https://europa.eu" target="_blank" rel="noopener noreferrer nofollow" className={smallLink}>
                    Soluționarea Litigiilor<span className="sr-only"> (se deschide într-o filă nouă)</span>
                  </a>
                </li>
              </ul>
            </nav>

            <div className="sm:text-right">
              <p>
                © <CurrentYear /> <strong className="font-medium text-neutral-200">{brand.name}</strong>. Toate
                drepturile rezervate.
              </p>
              <p className="mt-1">Realizat de BM, Vendor Milk Ltd. Sisteme automate de distribuție lapte proaspăt.</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}