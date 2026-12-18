/**
 * src/app/(site)/despre/page.tsx
 * Pagina Despre Noi. Datele firmei vin din src/lib/legal.ts.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Despre Noi | vendormilk.online',
  description:
    'Infrastructura completă pentru vânzarea directă a laptelui proaspăt: automate inteligente, telemetrie 24/7 și platformă e-commerce.',
};

const PILLARS = [
  {
    title: 'Echipamente & Infrastructură',
    description:
      'Punem la dispoziție automate moderne de lapte și tancuri de răcire din inox alimentar, pregătite pentru operare continuă, atât prin achiziție, cât și prin închiriere.',
  },
  {
    title: 'Telemetrie & Portal Cloud',
    description:
      'Monitorizare în timp real a temperaturii, stocului, vânzărilor și jurnalului de igienizare, cu acces dedicat pentru proprietari și echipele din teren.',
  },
  {
    title: 'Ecosistem E-Commerce & Rețea',
    description:
      'Platformă integrată pentru comandarea rapidă a consumabilelor și pieselor de schimb de la comercianții parteneri, plus hartă interactivă pentru clienții finali.',
  },
];

export default function DesprePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 text-slate-800">
      {/* Hero */}
      <header className="border-b border-slate-200 pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Despre {LEGAL.brand}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Tehnologie care scurtează drumul de la fermă la consumator
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          <strong>vendormilk.online</strong> este platforma digitală și operațională operată de{' '}
          <strong>{LEGAL.companyName}</strong>, creată pentru a digitaliza și simplifica rețelele de
          automate de lapte proaspăt.
        </p>
      </header>

      {/* Ce facem concret */}
      <section className="py-10">
        <h2 className="text-xl font-semibold text-slate-900">Ce oferim</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {PILLARS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cum funcționează ecosistemul */}
      <section className="border-t border-slate-200 py-10 space-y-4 leading-relaxed text-slate-700">
        <h2 className="text-xl font-semibold text-slate-900">Cum funcționează platforma</h2>
        <p>
          Acționăm ca liant tehnologic între producătorii locali, comercianții de echipamente și
          consumatori. Noi dezvoltăm și operăm infrastructura software, sistemul de telemetrie IoT
          și magazinul online, în timp ce comercianții parteneri asigură furnizarea echipamentelor,
          consumabilelor și pieselor de schimb. Practic digitalim afacerile din aceasta nisa.
        </p>
        <p>
          Astfel, fermierii au control total asupra automatelor din telefon sau browser, iar
          clienții pot găsi rapid cel mai apropiat automat activ pe harta publică a rețelei.
        </p>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-slate-200 bg-slate-900 px-6 py-8 text-white sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Vrei să îți conectezi sau să extinzi rețeaua?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Explorează catalogul sau trimite-ne o cerere de ofertă pentru automate și telemetrie.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/produse"
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Vezi Catalogul
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Contactează-ne
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
