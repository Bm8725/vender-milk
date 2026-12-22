/**
 * src/app/(site)/despre/page.tsx
 * Pagina Despre Noi: tehnologia din spatele platformei (aparat, conexiune, cloud, portal, AI).
 * Datele firmei vin din src/lib/legal.ts. Conținut static, fără apeluri la baza de date.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Despre Noi | vendormilk.online',
  description:
    'Cum e construită platforma: module electronice proprii, comunicații criptate, cloud în UE, portal de monitorizare, hartă publică și asistent AI pentru automatele de lapte.',
};

// Versiunea afișată pe pagină: o schimbi aici, la fiecare lansare.
const APP_VERSION = 'V0.9.13 BETA';

const stack: { n: string; title: string; text: string; tags: string[] }[] = [
  {
    n: '1',
    title: 'Aparatul',
    text: 'Fiecare automat are un modul electronic cu microcontroler ARM Cortex-M3 și firmware propriu. Măsoară temperatura, nivelul din tanc și starea ușii, și comandă vânzarea.',
    tags: ['ARM Cortex-M3', 'Firmware propriu', 'ARMCC'],
  },
  {
    n: '2',
    title: 'Conexiunea',
    text: 'Un modem SIM767x asigură comunicația prin GSM și Internet, plus poziționarea prin GPS. Datele pleacă de la aparat criptate, ca să nu poată fi citite pe drum.',
    tags: ['GSM / Internet', 'GPS', 'AES-256', 'TLS 1.3'],
  },
  {
    n: '3',
    title: 'Cloudul',
    text: 'Aplicația web este construită cu Next.js, are codul versionat în Git și rulează pe serverele Vercel din Frankfurt, în Uniunea Europeană.',
    tags: ['Next.js', 'Git', 'Vercel · Frankfurt (UE)'],
  },
  {
    n: '4',
    title: 'Portalul și harta',
    text: 'Proprietarii și angajații văd datele în contul lor, iar clienții găsesc cel mai apropiat automat pe harta publică. Plata se face prin QR, procesată de x2pay.online, powered by Viva.com.',
    tags: ['Portal de monitorizare', 'Hartă publică', 'Plată prin QR'],
  },
];

const specs: [string, string][] = [
  ['Microcontroler', 'ARM Cortex-M3'],
  ['Comunicații', 'GSM, Internet și GPS (modul SIM767x)'],
  ['Criptare', 'AES-256 și TLS 1.3'],
  ['Firmware', 'Propriu, compilat cu ARMCC, cu certificate digitale de securitate'],
  ['Aplicație web', 'Next.js, cod versionat în Git'],
  ['Găzduire', 'Vercel, regiunea Frankfurt (UE)'],
  ['Plăți', 'QR, prin x2pay.online powered by Viva.com'],
  ['Stadiu', `Versiune beta, ${APP_VERSION}`],
];

const goodToKnow: { title: string; text: string }[] = [
  {
    title: 'Securitate',
    text: 'Folosim criptare și comunicații securizate, dar nicio transmisie prin Internet nu poate fi garantată ca fiind sigură în mod absolut.',
  },
  {
    title: 'Conexiunea aparatelor',
    text: 'Monitorizarea depinde de semnalul GSM și de conexiunea la Internet a fiecărui aparat. Nu putem garanta o funcționare neîntreruptă a acestora.',
  },
  {
    title: 'Plățile',
    text: 'Nu avem acces la datele cardurilor. Plata merge direct către comerciant, prin procesatorul de plăți.',
  },
  {
    title: 'Datele tale',
    text: 'Datele personale sunt prelucrate conform GDPR și nu le folosim în scopuri comerciale sau de marketing fără acordul tău explicit.',
  },
];

export default function DesprePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-slate-800 sm:px-6 lg:px-8">
      {/* Hero */}
      <header className="border-b border-slate-200 pb-10">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Despre {LEGAL.brand}</p>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            Versiune beta
          </span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Tehnologie proprie, de la modulul din aparat până la ecranul fermierului
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
          <strong>vendormilk.online</strong> este platforma digitală operată de <strong>{LEGAL.companyName}</strong>.
          Dezvoltăm infrastructura tehnică din spatele rețelelor de automate de lapte proaspăt: electronica din aparat,
          sistemul de monitorizare, magazinul online și harta publică. Comercianții parteneri se ocupă de echipamente,
          consumabile și piese de schimb.
        </p>
      </header>

      {/* Cum e construită platforma */}
      <section className="py-12" aria-labelledby="stack-title">
        <h2 id="stack-title" className="text-xl font-semibold text-slate-900">
          Cum e construită platforma
        </h2>
        <p className="mt-2 max-w-3xl text-slate-600">
          Patru straturi care lucrează împreună. Datele pornesc din aparat și ajung în contul tău, criptate pe tot
          drumul.
        </p>

        <ol className="mt-8 space-y-0">
          {stack.map((s, i) => (
            <li key={s.n} className="relative flex gap-5 pb-8 last:pb-0">
              {/* Linia care leagă straturile */}
              {i < stack.length - 1 && (
                <span aria-hidden="true" className="absolute left-5 top-11 h-[calc(100%-2.75rem)] w-px bg-slate-200" />
              )}
              <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                {s.n}
              </span>
              <div className="min-w-0 pt-1">
                <h3 className="text-base font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">{s.text}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {s.tags.map((t) => (
                    <li
                      key={t}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Fișa tehnică */}
      <section className="pb-12" aria-labelledby="specs-title">
        <h2 id="specs-title" className="text-xl font-semibold text-slate-900">
          Fișa tehnică, pe scurt
        </h2>
        <dl className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {specs.map(([k, v]) => (
            <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <dt className="text-sm font-medium text-slate-500">{k}</dt>
              <dd className="text-sm font-medium text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Asistentul AI */}
      <section className="pb-12" aria-labelledby="ai-title">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Inteligență artificială</p>
          <h2 id="ai-title" className="mt-2 text-xl font-semibold text-slate-900">
            Un asistent care răspunde la întrebări despre produse și servicii
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
            <p>
              Asistentul AI îi ajută pe operatorii de automate și pe clienții finali să obțină rapid informații despre
              produsele și serviciile VendorMilk. Rulează pe modelul <strong>openai/gpt-oss-120b</strong>, pe procesoare
              dedicate <strong>LPU</strong> de la <strong>Groq</strong>, ceea ce înseamnă răspunsuri rapide.
            </p>
            <p>
              Filtrarea răspunsurilor și integrarea în platformă sunt dezvoltate de noi. Răspunsurile sunt generate
              automat și <strong>nu înlocuiesc consultanța directă</strong> a specialiștilor noștri. Pentru o decizie
              importantă, scrie-ne sau sună-ne.
            </p>
          </div>
        </div>
      </section>

      {/* Bine de știut */}
      <section className="pb-12" aria-labelledby="stiut-title">
        <h2 id="stiut-title" className="text-xl font-semibold text-slate-900">
          Bine de știut
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {goodToKnow.map((g) => (
            <li key={g.title} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">{g.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{g.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-slate-600">
          Detalii despre datele personale găsești în{' '}
          <Link href="/politica-confidentialitate" className="font-medium text-emerald-700 underline underline-offset-2">
            Politica de confidențialitate
          </Link>{' '}
          și în{' '}
          <Link href="/politica-cookie" className="font-medium text-emerald-700 underline underline-offset-2">
            Politica cookie
          </Link>
          .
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