/**
 * src/app/(site)/page.tsx
 * Prima pagină (Home). Conținut static, fără apeluri la baza de date.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { brand, ctaLink } from '@/lib/brand';
import { Icon, type IconName } from '@/components/site/icons';
import HeroMachine from '@/components/site/HeroMachine';

export const metadata: Metadata = {
  title: 'Vender-MLK | Automate de lapte pentru fermieri',
  description:
    'Automate de lapte cu răcire controlată, plată cu cardul și monitorizare în timp real. Vinde lapte proaspăt direct din fermă, non-stop. Cere o ofertă.',
  openGraph: {
    title: 'Vender-MLK | Automate de lapte pentru fermieri',
    description: brand.tagline,
    type: 'website',
    locale: 'ro_RO',
  },
};

const features: { icon: IconName; title: string; text: string }[] = [
  { icon: 'thermo', title: 'Răcire controlată', text: 'Laptele stă la temperatura potrivită până la vânzare, iar temperatura e măsurată continuu.' },
  { icon: 'card', title: 'Plată simplă', text: 'Clienții plătesc cu cardul, în numerar sau cu vouchere, direct la automat.' },
  { icon: 'pulse', title: 'Monitorizare în timp real', text: 'Vezi temperatura, nivelul din tanc și starea automatului de pe telefon sau calculator.' },
  { icon: 'bell', title: 'Alerte la timp', text: 'Primești semnal când temperatura crește, ușa rămâne deschisă sau stocul se termină.' },
  { icon: 'shield', title: 'Igienizare evidențiată', text: 'Ținem evidența ultimei igienizări, utilă la controalele sanitar-veterinare.' },
  { icon: 'users', title: 'Echipa ta, în același cont', text: 'Îți inviți angajații. Ei văd partea tehnică, iar veniturile rămân doar la tine.' },
];

const steps: { n: string; title: string; text: string }[] = [
  { n: '1', title: 'Ne spui ce ai nevoie', text: 'Completezi o cerere de ofertă: câte automate, unde și ce capacitate vrei.' },
  { n: '2', title: 'Instalăm și conectăm', text: 'Automatul ajunge la fermă, este pus în funcțiune și apare în contul tău.' },
  { n: '3', title: 'Vinzi și urmărești', text: 'Clienții cumpără non-stop, iar tu vezi vânzările și starea aparatului în portal.' },
];

const categories: { icon: IconName; title: string; text: string }[] = [
  { icon: 'machine', title: 'Automate de lapte', text: 'Pentru interior sau exterior, cu răcire și plată cu cardul.' },
  { icon: 'tank', title: 'Tancuri de răcire', text: 'Tancuri pentru păstrarea și schimbul laptelui.' },
  { icon: 'box', title: 'Consumabile', text: 'Sticle, capace și soluții de igienizare.' },
  { icon: 'wrench', title: 'Piese de schimb', text: 'Pompe, electrovalve, senzori și plăci de comandă.' },
];

const faqs: { q: string; a: string }[] = [
  {
    q: 'Cum plătesc clienții laptele?',
    a: 'Automatul acceptă plata cu cardul, în numerar sau cu vouchere. Vânzările apar apoi în contul tău, pe fiecare aparat.',
  },
  {
    q: 'Pot închiria automatul, în loc să îl cumpăr?',
    a: 'Da. Spune-ne în cererea de ofertă dacă preferi închirierea sau cumpărarea, iar condițiile le stabilim împreună în ofertă.',
  },
  {
    q: 'Cum urmăresc automatul când nu sunt la fermă?',
    a: 'Din contul tău vezi temperatura, nivelul din tanc, starea aparatului și alertele, de pe telefon sau calculator.',
  },
  {
    q: 'Pot da acces angajaților mei?',
    a: 'Da. Îți inviți angajații din cont. Ei văd doar partea tehnică a aparatelor, fără venituri, facturi sau echipă.',
  },
  {
    q: 'Cum primesc o ofertă?',
    a: 'Completează formularul de cerere de ofertă cu ce ai nevoie, iar echipa noastră îți răspunde cu o propunere personalizată.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

const portalDevices = [
  { name: 'Dozator Piața Centrală', temp: '3,8 °C', level: 71, ok: true },
  { name: 'Automat Ferma Nord', temp: '4,1 °C', level: 38, ok: true },
  { name: 'Automat Gara', temp: '6,9 °C', level: 12, ok: false },
];

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/80 to-white" aria-labelledby="hero-title">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-700 shadow-sm">
              <Icon name="drop" className="h-3.5 w-3.5" />
              Pentru fermieri care vând direct
            </p>
            <h1 id="hero-title" className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Lapte proaspăt, vândut direct din fermă, <span className="text-blue-600">non-stop</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Automate de lapte cu răcire controlată, plată cu cardul și monitorizare în timp real. Tu produci, noi ne ocupăm de tehnologie.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={ctaLink.href}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {ctaLink.label}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link
                href="/retea"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Icon name="map" className="h-4 w-4" />
                Vezi rețeaua de automate
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {['Răcire controlată', 'Plată cu cardul', 'Monitorizare 24/7'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <HeroMachine />
        </div>
      </section>

      {/* ============ CUM FUNCȚIONEAZĂ ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8" aria-labelledby="pasi-title">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Simplu</p>
          <h2 id="pasi-title" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            De la cerere la prima vânzare, în trei pași
          </h2>
        </div>

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="relative rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">{s.n}</span>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ============ BENEFICII ============ */}
      <section className="bg-slate-50" aria-labelledby="beneficii-title">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Ce primești</p>
            <h2 id="beneficii-title" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Tot ce ai nevoie ca să vinzi liniștit
            </h2>
            <p className="mt-4 text-slate-600">Un automat gândit pentru fermă, cu un portal în care ții totul sub control.</p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <article key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon name={f.icon} />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PORTAL ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8" aria-labelledby="portal-title">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Contul tău</p>
            <h2 id="portal-title" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Toate automatele fermei, într-un singur loc
            </h2>
            <p className="mt-4 text-slate-600">
              Îți faci cont, îți configurezi ferma și îți inviți angajații. Fiecare vede doar ce are nevoie.
            </p>

            <ul className="mt-6 space-y-4">
              <li className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Icon name="users" className="h-4 w-4" /></span>
                <p className="text-sm text-slate-600"><b className="text-slate-900">Proprietar:</b> vede aparatele, vânzările, comenzile și facturile și își gestionează echipa.</p>
              </li>
              <li className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Icon name="wrench" className="h-4 w-4" /></span>
                <p className="text-sm text-slate-600"><b className="text-slate-900">Angajat:</b> vede doar partea tehnică: stare, nivel, temperatură și alerte.</p>
              </li>
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/inregistrare" className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2">
                Creează cont de fermier
              </Link>
              <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                Am deja cont
              </Link>
            </div>
          </div>

          {/* Mock panou */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm sm:p-6" role="img" aria-label="Exemplu de panou cu automatele unei ferme">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">Automatele fermei</p>
                <span className="text-[10px] text-slate-400">Date de exemplu</span>
              </div>
              <ul className="mt-4 space-y-3">
                {portalDevices.map((d) => (
                  <li key={d.name} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-slate-900">{d.name}</p>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${d.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                        {d.ok ? 'ONLINE' : 'ALERTĂ'}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                      <span>{d.temp}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${d.level < 20 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${d.level}%` }} />
                      </div>
                      <span>{d.level}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PRODUSE ============ */}
      <section className="bg-slate-50" aria-labelledby="produse-title">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Catalog</p>
              <h2 id="produse-title" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Produsele noastre</h2>
            </div>
            <Link href="/produse" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
              Vezi tot catalogul <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.title}
                href="/produse"
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <Icon name={c.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-slate-900">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ REȚEA ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8" aria-labelledby="retea-title">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            aria-hidden="true"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, #94a3b8 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute -right-10 -top-10 hidden h-64 w-64 rounded-full bg-blue-600/30 blur-3xl sm:block" aria-hidden="true" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-300">
                <Icon name="map" className="h-4 w-4" /> Rețeaua Vender-MLK
              </p>
              <h2 id="retea-title" className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Găsește lapte proaspăt lângă tine
              </h2>
              <p className="mt-4 text-slate-300">
                Vezi pe hartă automatele din rețea, cu prețul pe litru și starea lor în timp real.
              </p>
            </div>
            <Link
              href="/retea"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              Deschide harta <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="bg-slate-50" aria-labelledby="faq-title">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Întrebări frecvente</p>
            <h2 id="faq-title" className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Ai nelămuriri?</h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white open:shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-sm font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-open:rotate-45 group-open:bg-blue-600 group-open:text-white">
                    <Icon name="plus" className="h-4 w-4" />
                  </span>
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            Nu ai găsit răspunsul?{' '}
            <Link href="/contact" className="font-semibold text-blue-700 hover:underline">Scrie-ne</Link>
            {' '}sau sună la{' '}
            <a href={brand.contact.phoneHref} className="font-semibold text-blue-700 hover:underline">{brand.contact.phone}</a>.
          </p>
        </div>
      </section>
    </>
  );
}