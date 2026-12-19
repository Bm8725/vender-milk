/**
 * src/app/retea/page.tsx
 * (sau src/app/(retea)/retea/page.tsx, funcționează la fel)
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import PublicNetworkMap from '@/components/site/PublicNetworkMap';
import SiteAnimations from '@/components/site/animations';

// ISR: se regenerează cel mult o dată pe minut. Dacă `next build` pică din cauza bazei de date,
// revino la: export const dynamic = 'force-dynamic';
export const revalidate = 60;

const SITE = 'https://www.vendormilk.online';

export const metadata: Metadata = {
  // `absolute` evită dublarea sufixului din title.template al layout-ului
  title: { absolute: 'Automate de lapte proaspăt: locații și prețuri | Vendor Milk' },
  description:
    'Găsește cel mai apropiat automat de lapte proaspăt: locații pe orașe, preț pe litru și disponibilitate actualizată în timp real.',
  alternates: { canonical: '/retea' }, // cere metadataBase în app/layout.tsx
  openGraph: {
    type: 'website',
    url: '/retea',
    siteName: 'Vendor Milk',
    locale: 'ro_RO',
    title: 'Automate de lapte proaspăt: locații și prețuri',
    description: 'Vezi pe hartă automatele din rețea, cu preț pe litru și disponibilitate în timp real.',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Rețeaua de automate de lapte Vendor Milk' }],
  },
  twitter: { card: 'summary_large_image' },
};

/* ---------- Constante ---------- */

const LEGEND: { label: string; dot: string }[] = [
  { label: 'Disponibil', dot: 'bg-emerald-500' },
  { label: 'Igienizare', dot: 'bg-amber-500' },
  { label: 'Stoc epuizat', dot: 'bg-orange-500' },
  { label: 'Indisponibil', dot: 'bg-slate-500' },
];

// Același conținut e afișat în pagină și trimis ca FAQPage în JSON-LD.
const FAQ: { q: string; a: string }[] = [
  {
    q: 'Cum plătesc laptele la automat?',
    a: 'Plata se face direct la automat, cu cardul, în numerar sau cu vouchere.',
  },
  {
    q: 'Cum aflu dacă un automat are lapte?',
    a: 'Fiecare automat trimite date în timp real. Pe această pagină vezi dacă este disponibil, în igienizare sau cu stocul epuizat. Un automat oprit sau care nu raportează apare ca indisponibil.',
  },
  {
    q: 'Cum este păstrat laptele din automat?',
    a: 'Automatele au răcire controlată. Temperatura este monitorizată continuu, iar fermierul primește alertă imediat ce valorile ies din parametri.',
  },
  {
    q: 'Cum îmi pun automatul în rețea?',
    a: 'Dacă ai o fermă și vrei să vinzi direct, completează o cerere de ofertă. Echipa Vendor Milk îți răspunde cu o propunere de cumpărare sau de închiriere.',
  },
];

const priceFmt = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- Helpers ---------- */

const CITY_NAMES: Record<string, string> = {
  targoviste: 'Târgoviște',
  zimnicea: 'Zimnicea',
  // adaugă aici orașele cu diacritice pe măsură ce rețeaua crește
};

function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function prettyCity(raw: string) {
  const known = CITY_NAMES[slugify(raw)];
  if (known) return known;
  return raw
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// ["A"] -> "A"; ["A","B"] -> "A și B"; ["A","B","C"] -> "A, B și C"
function joinRo(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} și ${items[items.length - 1]}`;
}

// Același format ca ancorele din PublicNetworkMap (id pe fiecare automat din listă)
const anchorOf = (id: string) => `automat-${id.slice(0, 8)}`;

/* ---------- Pagina ---------- */

export default async function ReteaPage() {
  const [raw, platform] = await Promise.all([
    db.device.findMany({
      where: { isPublicOnMap: true },
      include: { organization: true },
      orderBy: [{ city: 'asc' }, { publicName: 'asc' }],
    }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
  ]);
  const platformStopped = platform?.allDevicesStopped ?? false;

  const devices = raw.map((d) => {
    // Un automat oprit de administrator (automat, fermă sau platformă) apare public ca indisponibil
    const stopped = platformStopped || d.organization?.isSuspended || !d.masterEnabled;
    return {
      id: d.id,
      publicName: d.publicName,
      city: d.city?.trim() ? prettyCity(d.city) : null, // „targoviste” devine „Târgoviște”
      address: d.address ?? null,
      farmName: d.organization?.name ?? null,
      status: stopped ? 'OFFLINE' : d.status,
      milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
    };
  });

  const total = devices.length;
  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const prices = devices.map((d) => d.milkPricePerLiter).filter((p): p is number => p != null);
  const avgPrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const cityNames = [...new Set(devices.map((d) => d.city).filter((c): c is string => !!c))].sort((a, b) =>
    a.localeCompare(b, 'ro')
  );

  const now = new Date();
  const updatedLabel = now.toLocaleTimeString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    minute: '2-digit',
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Acasă', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Rețea automate', item: `${SITE}/retea` },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Automate de lapte din rețeaua Vendor Milk',
        numberOfItems: total,
        itemListElement: devices.map((d, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'LocalBusiness',
            '@id': `${SITE}/retea#${anchorOf(d.id)}`,
            url: `${SITE}/retea#${anchorOf(d.id)}`,
            name: d.publicName,
            ...(d.address || d.city
              ? {
                  address: {
                    '@type': 'PostalAddress',
                    ...(d.address ? { streetAddress: d.address } : {}),
                    ...(d.city ? { addressLocality: d.city } : {}),
                    addressCountry: 'RO',
                  },
                }
              : {}),
            ...(d.latitude != null && d.longitude != null
              ? { geo: { '@type': 'GeoCoordinates', latitude: d.latitude, longitude: d.longitude } }
              : {}),
            ...(d.milkPricePerLiter != null ? { priceRange: `${priceFmt.format(d.milkPricePerLiter)} RON/litru` } : {}),
          },
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  const focus =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

  return (
    <>
      <SiteAnimations />
      <script
        type="application/ld+json"
        // `<` escapat ca să nu poată închide tagul script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
          <nav aria-label="Navigare" className="mb-6 text-sm text-slate-500">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className={`hover:text-slate-900 ${focus}`}>
                  Acasă
                </Link>
              </li>
              <li aria-hidden="true" className="text-slate-300">
                /
              </li>
              <li aria-current="page" className="text-slate-900">
                Rețea automate
              </li>
            </ol>
          </nav>

          {/* Antet: o propoziție vie în loc de patru casete cu indicatori */}
          <header className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Automate de lapte proaspăt, lângă tine
            </h1>
            {total > 0 ? (
              <p className="mt-4 text-lg leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {online} din {total}
                </strong>{' '}
                {plural(total, 'automat disponibil', 'automate disponibile')} acum.
                {cityNames.length > 0 && <> Găsești lapte proaspăt în {joinRo(cityNames)}.</>}
                {avgPrice != null && (
                  <>
                    {' '}
                    Prețul mediu este de{' '}
                    <strong className="font-semibold text-slate-900">{priceFmt.format(avgPrice)} RON</strong> pe litru.
                  </>
                )}
              </p>
            ) : (
              <p className="mt-4 text-lg leading-relaxed text-slate-600">
                Rețeaua se extinde. Revino curând sau cere o ofertă dacă vrei un automat la ferma ta.
              </p>
            )}
            <p className="mt-2 text-sm text-slate-500">
              Date actualizate la <time dateTime={now.toISOString()}>{updatedLabel}</time>
            </p>
          </header>

          {/* Harta și lista de automate (filtre, GPS, traseu) */}
          <section aria-labelledby="gaseste" className="mt-8">
            <h2 id="gaseste" className="sr-only">
              Găsește un automat
            </h2>
            <ul className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Legenda hărții">
              {LEGEND.map((l) => (
                <li key={l.label} className="flex items-center gap-2 text-sm text-slate-600">
                  <span className={`h-2.5 w-2.5 rounded-full ${l.dot}`} aria-hidden="true" />
                  {l.label}
                </li>
              ))}
            </ul>
            <PublicNetworkMap devices={devices} />
          </section>

          {/* Text util pentru utilizatori și motoare de căutare */}
          <section aria-labelledby="cum-functioneaza" className="mt-16 max-w-3xl">
            <h2 id="cum-functioneaza" className="text-2xl font-semibold tracking-tight text-slate-900">
              Cum cumperi lapte de la un automat
            </h2>
            <div className="mt-4 space-y-4 leading-relaxed text-slate-700">
              <p>
                Alegi un automat de pe hartă sau din listă și pornești la drum cu butonul Navighează. Aduci o sticlă
                sau cumperi una la automat, apoi plătești cu cardul, în numerar sau cu voucher.
              </p>
              <p>
                Laptele este păstrat la temperatură controlată până la vânzare, iar fiecare automat își raportează
                starea continuu. Dacă un automat intră în igienizare sau rămâne fără lapte, vezi asta aici înainte să
                pleci de acasă.
              </p>
            </div>
          </section>

          {/* Întrebări frecvente: <details> nativ, accesibil fără JS */}
          <section aria-labelledby="intrebari" className="mt-14 max-w-3xl">
            <h2 id="intrebari" className="text-2xl font-semibold tracking-tight text-slate-900">
              Întrebări frecvente
            </h2>
            <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary
                    className={`flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-900 [&::-webkit-details-marker]:hidden ${focus}`}
                  >
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="text-xl leading-none text-slate-400 transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Apel pentru fermieri */}
          <section aria-labelledby="fermieri" className="mt-16 rounded-lg bg-slate-900 px-6 py-8 sm:px-10">
            <h2 id="fermieri" className="text-xl font-semibold text-white sm:text-2xl">
              Ai o fermă și vrei să vinzi direct?
            </h2>
            <p className="mt-2 max-w-xl text-slate-300">
              Spune-ne câte automate ai nevoie și unde. Primești o ofertă pentru cumpărare sau închiriere, iar
              automatul apare în rețea.
            </p>
            <Link
              href="/cerere-oferta"
              className="mt-5 inline-block rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Cere ofertă
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}