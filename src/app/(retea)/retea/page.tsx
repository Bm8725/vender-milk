/**
 * src/app/retea/page.tsx
 * (sau src/app/(retea)/retea/page.tsx, la fel funcționează)
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import PublicNetworkMap from '@/components/site/PublicNetworkMap';
import SiteAnimations from '@/components/site/animations';

// ISR: pagina se regenerează cel mult o dată pe minut, deci Google primește răspuns rapid din cache.
// Dacă `next build` pică din cauza bazei de date, revino la: export const dynamic = 'force-dynamic';
export const revalidate = 60;

const SITE = 'https://www.vendormilk.online';

export const metadata: Metadata = {
  // `absolute` evită dublarea sufixului din title.template al layout-ului
  title: { absolute: 'Automate de lapte proaspăt: locații și prețuri | Vendor Milk' },
  description:
    'Găsește cel mai apropiat automat de lapte proaspăt: locații pe orașe, preț pe litru și disponibilitate actualizată în timp real.',
  alternates: { canonical: '/retea' }, // necesită metadataBase în app/layout.tsx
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

const STATUS = {
  ONLINE: { label: 'Disponibil', dot: 'bg-emerald-500', text: 'text-emerald-800' },
  MAINTENANCE: { label: 'Igienizare în curs', dot: 'bg-amber-500', text: 'text-amber-800' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', dot: 'bg-orange-500', text: 'text-orange-800' },
  OFFLINE: { label: 'Indisponibil', dot: 'bg-slate-400', text: 'text-slate-600' },
  ALERT: { label: 'Indisponibil', dot: 'bg-slate-400', text: 'text-slate-600' },
} as const;
type StatusKey = keyof typeof STATUS;

const LEGEND: StatusKey[] = ['ONLINE', 'MAINTENANCE', 'OUT_OF_STOCK', 'OFFLINE'];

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

type PublicDevice = {
  id: string;
  publicName: string;
  city: string | null;
  address: string | null;
  farmName: string | null;
  status: StatusKey;
  milkPricePerLiter: number | null;
  latitude: number | null;
  longitude: number | null;
};

const anchorOf = (d: PublicDevice) => `automat-${d.id.slice(0, 8)}`;

function directionsUrl(d: PublicDevice) {
  const dest =
    d.latitude != null && d.longitude != null
      ? `${d.latitude},${d.longitude}`
      : encodeURIComponent([d.address, d.city].filter(Boolean).join(', '));
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
}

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

  const devices: PublicDevice[] = raw.map((d) => {
    // Un automat oprit de administrator (automat, fermă sau platformă) apare public ca indisponibil
    const stopped = platformStopped || d.organization?.isSuspended || !d.masterEnabled;
    return {
      id: d.id,
      publicName: d.publicName,
      city: d.city?.trim() || null,
      address: d.address ?? null,
      farmName: d.organization?.name ?? null,
      status: (stopped ? 'OFFLINE' : d.status) as StatusKey,
      milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
    };
  });

  const total = devices.length;
  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const prices = devices.map((d) => d.milkPricePerLiter).filter((p): p is number => p != null);
  const avgPrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;

  // Grupare pe orașe (server-side, deci vizibilă pentru crawlere)
  const groupMap = new Map<string, { slug: string; name: string; items: PublicDevice[] }>();
  for (const d of devices) {
    const name = d.city ? prettyCity(d.city) : 'Alte locații';
    const slug = slugify(name) || 'alte-locatii';
    const g = groupMap.get(slug) ?? { slug, name, items: [] };
    g.items.push(d);
    groupMap.set(slug, g);
  }
  const groups = [...groupMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  const cityCount = groups.filter((g) => g.slug !== 'alte-locatii').length;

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
            '@id': `${SITE}/retea#${anchorOf(d)}`,
            url: `${SITE}/retea#${anchorOf(d)}`,
            name: d.publicName,
            ...(d.address || d.city
              ? {
                  address: {
                    '@type': 'PostalAddress',
                    ...(d.address ? { streetAddress: d.address } : {}),
                    ...(d.city ? { addressLocality: prettyCity(d.city) } : {}),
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
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';

  return (
    <>
      <SiteAnimations />
      <script
        type="application/ld+json"
        // `<` escapat ca să nu poată închide tagul script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="bg-white">
        <div className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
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

          {/* Antet: o propoziție vie în loc de patru indicatori */}
          <header className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Automate de lapte proaspăt, lângă tine
            </h1>
            {total > 0 ? (
              <p className="mt-4 text-lg leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {online} din {total}
                </strong>{' '}
                {plural(total, 'automat disponibil', 'automate disponibile')} acum
                {cityCount > 0 && (
                  <>
                    , în {cityCount} {plural(cityCount, 'oraș', 'orașe')}
                  </>
                )}
                .{' '}
                {avgPrice != null && (
                  <>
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
              Date actualizate la{' '}
              <time dateTime={now.toISOString()}>{updatedLabel}</time>
            </p>
          </header>

          {/* Hartă */}
          <section aria-label="Harta automatelor" className="mt-8">
            <ul className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Legendă">
              {LEGEND.map((k) => (
                <li key={k} className="flex items-center gap-2 text-sm text-slate-600">
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS[k].dot}`} aria-hidden="true" />
                  {STATUS[k].label}
                </li>
              ))}
            </ul>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <PublicNetworkMap devices={devices} />
            </div>
          </section>

          {/* Lista pe orașe, text indexabil, același conținut ca harta */}
          {total > 0 && (
            <section aria-labelledby="locatii" className="mt-14">
              <h2 id="locatii" className="text-2xl font-semibold tracking-tight text-slate-900">
                Locațiile automatelor
              </h2>

              {groups.length > 1 && (
                <nav aria-label="Sari la un oraș" className="mt-4 flex flex-wrap gap-2">
                  {groups.map((g) => (
                    <a
                      key={g.slug}
                      href={`#${g.slug}`}
                      className={`rounded-full border border-slate-300 px-3.5 py-1.5 text-sm text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 ${focus}`}
                    >
                      {g.name} ({g.items.length})
                    </a>
                  ))}
                </nav>
              )}

              <div className="mt-6 space-y-10">
                {groups.map((g) => (
                  <div key={g.slug} id={g.slug} className="scroll-mt-24">
                    <h3 className="border-b border-slate-200 pb-2 text-lg font-semibold text-slate-900">
                      {g.slug === 'alte-locatii' ? g.name : `Automate de lapte în ${g.name}`}
                    </h3>
                    <ul className="divide-y divide-slate-200">
                      {g.items.map((d) => {
                        const st = STATUS[d.status];
                        return (
                          <li
                            key={d.id}
                            id={anchorOf(d)}
                            className="grid scroll-mt-24 gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8"
                          >
                            <div className="min-w-0">
                              <h4 className="font-medium text-slate-900">{d.publicName}</h4>
                              {d.address && <p className="mt-0.5 text-sm text-slate-600">{d.address}</p>}
                              {d.farmName && <p className="mt-0.5 text-sm text-slate-500">{d.farmName}</p>}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:justify-end">
                              <span className={`flex items-center gap-2 text-sm font-medium ${st.text}`}>
                                <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} aria-hidden="true" />
                                {st.label}
                              </span>
                              <span className="text-sm tabular-nums text-slate-900">
                                {d.milkPricePerLiter != null ? (
                                  <>
                                    <strong className="font-semibold">{priceFmt.format(d.milkPricePerLiter)}</strong> RON/litru
                                  </>
                                ) : (
                                  <span className="text-slate-400">Preț nespecificat</span>
                                )}
                              </span>
                              <a
                                href={directionsUrl(d)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Navighează la ${d.publicName} (se deschide în Google Maps)`}
                                className={`rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-900 ${focus}`}
                              >
                                Navighează
                              </a>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Text util pentru utilizatori și motoare de căutare */}
          <section aria-labelledby="cum-functioneaza" className="mt-16 max-w-3xl">
            <h2 id="cum-functioneaza" className="text-2xl font-semibold tracking-tight text-slate-900">
              Cum cumperi lapte de la un automat
            </h2>
            <div className="mt-4 space-y-4 leading-relaxed text-slate-700">
              <p>
                Alegi un automat de pe hartă sau din listă și pornești la drum cu butonul Navighează. Aduci o sticlă sau
                cumperi una la automat, apoi plătești cu cardul, în numerar sau cu voucher.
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