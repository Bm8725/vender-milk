/**
 * src/app/(site)/page.tsx
 * Prima pagină (Home), cu ilustrațiile din /public/images și animații CSS.
 * Conținut static, în afară de secțiunea „Produsele noastre” (definită mai jos în acest fișier), care citește câteva produse din magazin.
 * Pagina se reîmprospătează singură la 2 ore (revalidate).
 */
import type { Metadata } from 'next';
import { cache } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { brand, ctaLink } from '@/lib/brand';
import { Icon, type IconName } from '@/components/site/icons';
import SiteAnimations from '@/components/site/animations';
import Reveal from '@/components/site/Reveal';
import HeroLive from '@/components/site/HeroLive';
import { db } from '@/lib/db';

// Produsele și rețeaua de automate se actualizează la fiecare 2 ore (pagina e servită din cache).
export const revalidate = 7200;

export const metadata: Metadata = {
  title: 'vendormilk.online | Automate de lapte pentru fermieri. Solutii de automatizare',
  description:
    'Automate de lapte cu răcire controlată, plată cu cardul și monitorizare în timp real. Vinde lapte proaspăt direct din fermă, non-stop. Cere o ofertă.',
  openGraph: {
    title: 'vendormilk.online | Automate de lapte pentru fermieri. Solutii de automatizare ',
    description: brand.tagline,
    type: 'website',
    locale: 'ro_RO',
    images: [{ url: '/images/farm-morning.png', width: 1600, height: 1067, alt: 'Fermier lângă o vacă, cu o tabletă în mână' }],
  },
};

const marquee = [
  'Răcire controlată',
  'Plată cu cardul',
  'Monitorizare 24/7',
  'Alerte în timp real',
  'Igienizare evidențiată',
  'Portal pentru fermieri',
  'Angajați cu acces limitat',
];

const steps = [
  { n: '1', title: 'Ne spui ce ai nevoie', text: 'Completezi o cerere de ofertă: câte automate, unde și ce capacitate vrei.' },
  { n: '2', title: 'Instalăm și conectăm', text: 'Automatul ajunge la fermă, este pus în funcțiune și apare în contul tău.' },
  { n: '3', title: 'Vinzi și urmărești', text: 'Clienții cumpără non-stop, iar tu vezi vânzările și starea aparatului în portal.' },
];

const iotPoints: { icon: IconName; title: string; text: string }[] = [
  { icon: 'thermo', title: 'Temperatura, măsurată continuu', text: 'Vezi cum se comportă răcirea și ce s-a întâmplat în ultimele 24 de ore.' },
  { icon: 'drop', title: 'Nivelul din tanc', text: 'Știi cât lapte a mai rămas și când trebuie să reumpli.' },
  { icon: 'bell', title: 'Alerte când ceva nu e în regulă', text: 'Ușă deschisă prea mult, temperatură ridicată sau stoc epuizat: afli imediat.' },
];

const features: { icon: IconName; title: string; text: string }[] = [
  { icon: 'thermo', title: 'Răcire controlată', text: 'Laptele stă la temperatura potrivită până la vânzare.' },
  { icon: 'card', title: 'Plată simplă', text: 'Card, numerar sau vouchere, direct la automat.' },
  { icon: 'pulse', title: 'Monitorizare live', text: 'Starea aparatului, de pe telefon sau calculator.' },
  { icon: 'bell', title: 'Alerte la timp', text: 'Primești semnal când apare o problemă.' },
  { icon: 'shield', title: 'Igienizare evidențiată', text: 'Ținem evidența ultimei igienizări.' },
  { icon: 'users', title: 'Echipa ta în cont', text: 'Angajații văd doar partea tehnică.' },
];

const hygiene: { title: string; text: string }[] = [
  { title: 'Evidența ultimei igienizări', text: 'Vezi oricând când a fost igienizat fiecare automat.' },
  { title: 'Temperatura înregistrată', text: 'Istoricul rămâne în portal, la îndemână.' },
  { title: 'Alerte când ies valorile din parametri', text: 'Nu afli de problemă de la client, ci de la sistem.' },
];

const faqs = [
  { q: 'Cum plătesc clienții laptele?', a: 'Automatul acceptă plata cu cardul, în numerar sau cu vouchere. Vânzările apar apoi în contul tău, pe fiecare aparat.' },
  { q: 'Pot închiria automatul, în loc să îl cumpăr?', a: 'Da. Spune-ne în cererea de ofertă dacă preferi închirierea sau cumpărarea, iar condițiile le stabilim împreună în ofertă.' },
  { q: 'Cum urmăresc automatul când nu sunt la fermă?', a: 'Din contul tău vezi temperatura, nivelul din tanc, starea aparatului și alertele, de pe telefon sau calculator.' },
  { q: 'Pot da acces angajaților mei?', a: 'Da. Îți inviți angajații din cont. Ei văd doar partea tehnică a aparatelor, fără venituri, facturi sau echipă.' },
  { q: 'Cum primesc o ofertă?', a: 'Completează formularul de cerere de ofertă cu ce ai nevoie, iar echipa noastră îți răspunde cu o propunere personalizată.' },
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

const eyebrow = 'text-sm font-semibold uppercase tracking-wider text-blue-600';
const h2 = 'mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl';

/* ---------- Secțiunea „Produsele noastre” (produse reale din magazin) ---------- */

const CATEGORIES: { icon: IconName; title: string; text: string; href: string }[] = [
  { icon: 'machine', title: 'Automate de lapte', text: 'Pentru interior sau exterior, cu răcire și plată cu cardul.', href: '/produse?categorie=automate' },
  { icon: 'tank', title: 'Tancuri de răcire', text: 'Tancuri pentru păstrarea și schimbul laptelui.', href: '/produse?categorie=tancuri' },
  { icon: 'box', title: 'Consumabile', text: 'Sticle, capace și soluții de igienizare.', href: '/produse?categorie=consumabile' },
  { icon: 'wrench', title: 'Piese de schimb', text: 'Pompe, electrovalve, senzori și plăci de comandă.', href: '/produse?categorie=piese' },
];

const HOW_MANY = 4;

type Featured = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  price: number;
  currency: string;
  image: string | null;
  category: string | null;
};

async function getFeatured(): Promise<Featured[]> {
  try {
    const rows = await db.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        basePrice: true,
        currency: true,
        images: true,
        category: { select: { name: true } },
      },
    });

    // Întâi produsele care au poză, ca secțiunea să arate bine.
    const sorted = [...rows].sort((a, b) => Number(b.images.length > 0) - Number(a.images.length > 0));

    return sorted.slice(0, HOW_MANY).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      price: Number(p.basePrice),
      currency: p.currency || 'RON',
      image: p.images[0] ?? null,
      category: p.category?.name ?? null,
    }));
  } catch {
    return [];
  }
}

function formatPrice(value: number, currency: string) {
  try {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

async function FeaturedProducts() {
  const products = await getFeatured();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8" aria-labelledby="produse-title">
      <Reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className={eyebrow}>Catalog</p>
          <h2 id="produse-title" className={h2}>Produsele noastre</h2>
        </div>
        <Link href="/produse" className="group inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
          Vezi tot catalogul <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      </Reveal>

      {products.length > 0 ? (
        <>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <li key={p.id}>
                <Reveal delay={i * 100} className="h-full">
                  <Link
                    href={`/produse/${p.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <div className="relative aspect-[4/3] bg-gradient-to-b from-slate-50 to-slate-100">
                      {p.image ? (
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          unoptimized
                          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                          className="object-contain p-6 transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-slate-300">
                          <Icon name="machine" className="h-14 w-14" />
                        </span>
                      )}
                      {p.category && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
                          {p.category}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      {p.brand && (
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{p.brand}</p>
                      )}
                      <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-slate-900">{p.name}</h3>

                      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                        <p className="text-lg font-bold tracking-tight text-slate-900">{formatPrice(p.price, p.currency)}</p>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700">
                          Detalii
                          <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>

          {/* Scurtături pe categorii */}
          <Reveal delay={200}>
            <nav aria-label="Categorii de produse" className="mt-8 flex flex-wrap items-center gap-2.5">
              <span className="text-sm text-slate-500">Caută după categorie:</span>
              {CATEGORIES.map((c) => (
                <Link
                  key={c.title}
                  href={c.href}
                  className="inline-flex min-h-10 items-center rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {c.title}
                </Link>
              ))}
            </nav>
          </Reveal>
        </>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.title} delay={i * 100}>
              <Link
                href={c.href}
                className="group block h-full rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <Icon name={c.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-slate-900">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------- Secțiunea „Rețeaua” (hartă Mapbox în fundal + automate reale, la 2 ore) ---------- */

// Aceleași valori ca în src/app/api/retea-fundal/route.ts (altfel punctele nu cad pe hartă)
const MAP_VIEW = { lng: 24.95, lat: 45.9, zoom: 5.85, w: 1000, h: 640 };

/** Proiecția Web Mercator folosită de Mapbox (lumea are 512 px la zoom 0) */
function mercator(lng: number, lat: number, zoom: number) {
  const size = 512 * 2 ** zoom;
  const x = ((lng + 180) / 360) * size;
  const sin = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size;
  return { x, y };
}

/** Poziția unui automat pe imaginea hărții, în procente */
function toPercent(lng: number, lat: number) {
  const c = mercator(MAP_VIEW.lng, MAP_VIEW.lat, MAP_VIEW.zoom);
  const p = mercator(lng, lat, MAP_VIEW.zoom);
  return {
    left: ((p.x - c.x + MAP_VIEW.w / 2) / MAP_VIEW.w) * 100,
    top: ((p.y - c.y + MAP_VIEW.h / 2) / MAP_VIEW.h) * 100,
  };
}

const safeId = (id: string) => id.replace(/[^a-zA-Z0-9-]/g, '');

type NetDevice = {
  id: string;
  name: string;
  city: string | null;
  price: number | null;
  online: boolean;
  left: number;
  top: number;
};

const getNetwork = cache(async (): Promise<NetDevice[]> => {
  try {
    const [rows, platform] = await Promise.all([
      db.device.findMany({
        where: { isPublicOnMap: true, latitude: { not: null }, longitude: { not: null } },
        orderBy: { createdAt: 'desc' },
        take: 60,
        select: {
          id: true,
          publicName: true,
          city: true,
          latitude: true,
          longitude: true,
          milkPricePerLiter: true,
          status: true,
          masterEnabled: true,
          organization: { select: { isSuspended: true } },
        },
      }),
      db.platformSetting.findUnique({ where: { id: 'global' }, select: { allDevicesStopped: true } }),
    ]);
    const platformStopped = platform?.allDevicesStopped ?? false;

    return rows.map((d) => ({
      id: safeId(d.id),
      name: d.publicName,
      city: d.city,
      price: d.milkPricePerLiter != null ? Number(d.milkPricePerLiter) : null,
      online: !platformStopped && !d.organization?.isSuspended && d.masterEnabled && d.status === 'ONLINE',
      ...toPercent(d.longitude as number, d.latitude as number),
    }));
  } catch {
    return [];
  }
});

const fmtPriceL = (n: number) =>
  `${n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} lei/l`;

async function NetworkSection() {
  const devices = await getNetwork();
  const online = devices.filter((d) => d.online);
  const cities = new Set(devices.map((d) => d.city).filter(Boolean)).size;
  const shown = [...online].sort((a, b) => (a.price ?? 9999) - (b.price ?? 9999)).slice(0, 3);
  const updated = new Intl.DateTimeFormat('ro-RO', {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
  const hasMap = Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN);

  // Marginile hărții se topesc în fundalul paginii (fără chenar). Pe desktop harta se topește mai mult spre text.
  const fadeMobile =
    'linear-gradient(to right,transparent,#000 10%,#000 90%,transparent),linear-gradient(to bottom,transparent,#000 16%,#000 84%,transparent)';
  const fadeDesktop =
    'linear-gradient(to right,transparent,#000 32%,#000 90%,transparent),linear-gradient(to bottom,transparent,#000 12%,#000 88%,transparent)';

  // Când treci cu mouse-ul (sau atingi) un automat din listă, punctul lui de pe hartă se mărește. Doar CSS.
  const hoverCss = devices
    .map(
      (d) =>
        `#net:has(#nrow-${d.id}:hover) #pin-${d.id},#net:has(#nrow-${d.id}:focus-visible) #pin-${d.id}{transform:scale(1.9);z-index:5}`,
    )
    .join('');

  const css =
    `.vm-netmap{-webkit-mask-image:${fadeMobile};-webkit-mask-composite:source-in;mask-image:${fadeMobile};mask-composite:intersect}` +
    `@media (min-width:1024px){.vm-netmap{-webkit-mask-image:${fadeDesktop};mask-image:${fadeDesktop}}}` +
    hoverCss;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8" aria-labelledby="retea-title">
      <Reveal dir="scale">
        <div id="net" className="relative lg:min-h-[32rem]">
          <style dangerouslySetInnerHTML={{ __html: css }} />

          {/* Text */}
          <div className="relative z-10 lg:flex lg:min-h-[32rem] lg:w-[44%] lg:flex-col lg:justify-center">
            <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-pink-600">
              <Icon name="map" className="h-4 w-4" /> Rețeaua Vendormilk.online
            </p>
            <h2 id="retea-title" className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Găsește lapte proaspăt lângă tine
            </h2>
            <p className="mt-4 max-w-md text-slate-600">
              Vezi pe hartă automatele din rețea, cu prețul pe litru. Harta live arată starea lor în timp real.
            </p>

            {devices.length > 0 && (
              <>
                <p className="mt-5 text-sm text-slate-500">
                  <span className="font-semibold text-slate-900">{devices.length}</span> automate
                  {cities > 0 && (
                    <>
                      {' · '}
                      <span className="font-semibold text-slate-900">{cities}</span> {cities === 1 ? 'oraș' : 'orașe'}
                    </>
                  )}
                  {' · '}
                  <span className="font-semibold text-slate-900">{online.length}</span> online la {updated}
                </p>

                {shown.length > 0 && (
                  <ul className="mt-5 grid gap-2.5 sm:grid-cols-3 lg:max-w-md lg:grid-cols-1">
                    {shown.map((d) => (
                      <li key={d.id} className="min-w-0">
                        <Link
                          id={`nrow-${d.id}`}
                          href={`/retea#automat-${d.id.slice(0, 8)}`}
                          className="group flex h-full items-center justify-between gap-3 rounded-xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-pink-100 backdrop-blur transition hover:-translate-y-0.5 hover:ring-pink-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" aria-hidden="true" />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-slate-900">{d.name}</span>
                              {d.city && <span className="block truncate text-xs text-slate-500">{d.city}</span>}
                            </span>
                          </span>
                          {d.price != null && (
                            <span className="shrink-0 text-sm font-bold text-slate-900">{fmtPriceL(d.price)}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            <Link
              href="/retea"
              className="group mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-pink-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 sm:w-fit"
            >
              Deschide harta live <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Harta: pe mobil sub text, pe desktop în dreapta, topită în fundalul paginii */}
          <div
            aria-hidden="true"
            className="relative mt-6 aspect-[1000/640] w-full sm:mx-auto sm:max-w-3xl lg:absolute lg:right-0 lg:top-1/2 lg:mx-0 lg:mt-0 lg:w-[68%] lg:max-w-none lg:-translate-y-1/2"
          >
            {/* Imaginea hărții, cu marginile topite */}
            <div className="vm-netmap absolute inset-0">
              {hasMap ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/api/retea-fundal"
                  alt=""
                  width={1000}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full select-none object-fill grayscale"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-pink-50 to-white" />
              )}
              {/* Tentă roz foarte ușoară peste harta alb-gri */}
              <div className="pointer-events-none absolute inset-0 bg-pink-300/25 mix-blend-multiply" />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: 'radial-gradient(60% 60% at 62% 45%, rgba(244,114,182,0.14), transparent 70%)' }}
              />
            </div>

            {/* Automatele reale: strat separat, ca să nu fie topite de margini */}
            <div className="absolute inset-0">
              {devices.slice(0, 40).map((d, i) => (
                <span
                  key={d.id}
                  id={`pin-${d.id}`}
                  className="absolute -ml-1.5 -mt-1.5 h-3 w-3 transition-transform duration-300 sm:-ml-2 sm:-mt-2 sm:h-4 sm:w-4"
                  style={{ left: `${d.left}%`, top: `${d.top}%` }}
                >
                  {d.online && i < 12 && (
                    <span className="vm-ring absolute -inset-2 rounded-full bg-blue-400/50" style={{ animationDelay: `${i * 280}ms` }} />
                  )}
                  <span
                    className={`relative block h-full w-full rounded-full ring-[3px] ring-white ${
                      d.online ? 'bg-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.22)]' : 'bg-slate-400'
                    }`}
                  />
                </span>
              ))}
            </div>
          </div>

          {hasMap && (
            <p className="absolute bottom-0 right-1 z-10 text-[10px] text-slate-500">
              <a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener noreferrer" className="hover:underline">
                © Mapbox
              </a>{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="hover:underline">
                © OpenStreetMap
              </a>
            </p>
          )}
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Hero: harta în fundal + ultima vânzare din rețea (date reale, actualizate la 2 ore) ---------- */

const getLastSale = cache(async () => {
  try {
    const r = await db.saleLog.findFirst({
      where: { device: { isPublicOnMap: true, latitude: { not: null }, longitude: { not: null } } },
      orderBy: { soldAt: 'desc' },
      select: {
        litersDispensed: true,
        amountPaid: true,
        soldAt: true,
        device: { select: { id: true, publicName: true, city: true, latitude: true, longitude: true } },
      },
    });
    if (!r) return null;
    // O vânzare veche de câteva zile nu mai spune nimic: o arătăm doar dacă e din ultimele 48 de ore.
    if (Date.now() - r.soldAt.getTime() > 48 * 60 * 60 * 1000) return null;
    return {
      id: safeId(r.device.id),
      name: r.device.publicName,
      city: r.device.city,
      liters: r.litersDispensed,
      amount: Number(r.amountPaid),
      at: r.soldAt,
      ...toPercent(r.device.longitude as number, r.device.latitude as number),
    };
  } catch {
    return null;
  }
});

const HERO_MAP_CSS = `
.vm-herobg{-webkit-mask-image:linear-gradient(to bottom,transparent,#000 32%,#000 84%,transparent);mask-image:linear-gradient(to bottom,transparent,#000 32%,#000 84%,transparent)}
@media (min-width:1024px){.vm-herobg{-webkit-mask-image:radial-gradient(ellipse 64% 80% at 66% 50%,#000 36%,transparent 100%);mask-image:radial-gradient(ellipse 64% 80% at 66% 50%,#000 36%,transparent 100%)}}
`;

/** Harta Mapbox (aceeași imagine din cache) ca fundal al hero-ului, cu automatele reale ca puncte albastre */
async function HeroMapBackdrop() {
  const [devices, sale] = await Promise.all([getNetwork(), getLastSale()]);
  const hasMap = Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN);
  if (!hasMap && devices.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="vm-herobg pointer-events-none absolute inset-x-0 bottom-0 aspect-[1000/640] w-full opacity-70 lg:inset-x-auto lg:bottom-auto lg:right-[-3%] lg:top-1/2 lg:w-[64%] lg:-translate-y-1/2 lg:opacity-80"
    >
      <style dangerouslySetInnerHTML={{ __html: HERO_MAP_CSS }} />
      {hasMap && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/api/retea-fundal"
          alt=""
          width={1000}
          height={640}
          decoding="async"
          className="absolute inset-0 h-full w-full select-none object-fill grayscale"
        />
      )}
      <div className="absolute inset-0 bg-pink-300/25 mix-blend-multiply" />

      {devices.slice(0, 40).map((d, i) => (
        <span
          key={d.id}
          className="absolute -ml-1 -mt-1 h-2 w-2 sm:-ml-1.5 sm:-mt-1.5 sm:h-3 sm:w-3"
          style={{ left: `${d.left}%`, top: `${d.top}%` }}
        >
          {d.online && i < 10 && (
            <span className="vm-ring absolute -inset-2 rounded-full bg-blue-400/45" style={{ animationDelay: `${i * 320}ms` }} />
          )}
          <span
            className={`relative block h-full w-full rounded-full ring-2 ring-white ${
              d.online ? 'bg-blue-500' : 'bg-slate-400'
            }`}
          />
        </span>
      ))}

      {/* Locul ultimei vânzări: ondulație mai mare și numele orașului */}
      {sale && (
        <span className="absolute" style={{ left: `${sale.left}%`, top: `${sale.top}%` }}>
          <span className="vm-ring absolute -left-6 -top-6 h-12 w-12 rounded-full bg-blue-500/30" />
          <span className="vm-ring absolute -left-6 -top-6 h-12 w-12 rounded-full bg-blue-500/20" style={{ animationDelay: '700ms' }} />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-blue-700 shadow-sm ring-1 ring-blue-100">
            {sale.city ?? sale.name}
          </span>
        </span>
      )}
    </div>
  );
}

const dayKey = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(d); // AAAA-LL-ZZ

/** Cardul plutitor cu ultima vânzare: aceeași locație pulsează pe harta din fundal */
async function HeroSaleToast() {
  const sale = await getLastSale();
  if (!sale) return null;

  const now = new Date();
  const time = new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit' }).format(sale.at);
  const when = dayKey(sale.at) === dayKey(now) ? `azi, ${time}` : `ieri, ${time}`;
  const liters = `${sale.liters.toLocaleString('ro-RO', { maximumFractionDigits: 2 })} L`;
  const amount = `${sale.amount.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} lei`;

  return (
    <div className="vm-fade-up max-sm:mt-14 sm:absolute sm:-bottom-7 sm:-right-4" style={{ '--d': '1200ms' } as React.CSSProperties}>
      <div className="vm-float flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur max-sm:ml-auto max-sm:w-fit">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <span className="vm-ring absolute inset-0 rounded-xl bg-blue-400/30" />
          <Icon name="drop" className="relative h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Ultima vânzare din rețea</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900">
            {liters} · {amount}
          </p>
          <p className="text-[11px] text-slate-500">
            {sale.city ?? sale.name} · {when}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <SiteAnimations />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white" aria-labelledby="hero-title">
        <div className="vm-blob pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-blue-200/50 blur-3xl" aria-hidden="true" />
        <div className="vm-blob pointer-events-none absolute -right-20 top-40 h-96 w-96 rounded-full bg-amber-100/60 blur-3xl [animation-delay:-6s]" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #bfdbfe 1px, transparent 0)', backgroundSize: '28px 28px', maskImage: 'linear-gradient(to bottom, black, transparent 80%)', WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 80%)' }}
        />

        <HeroMapBackdrop />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24">
          <div>

            <h1
              id="hero-title"
              className="vm-fade-up mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
              style={{ '--d': '120ms' } as React.CSSProperties}
            >
              Lapte proaspăt, vândut direct din fermă,{' '}
              <span className="relative inline-block">
                <span className="vm-gradient-text">non-stop</span>
                <svg className="vm-underline absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 8c40-8 100-8 196-2" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p
              className="vm-fade-up mt-6 max-w-xl text-lg leading-relaxed text-slate-600"
              style={{ '--d': '240ms' } as React.CSSProperties}
            >
              Automate de lapte cu răcire controlată, plată cu cardul și monitorizare în timp real bazat pe algoritmi AI. Tu produci, noi ne ocupăm de tehnologie.
            </p>

            <div className="vm-fade-up mt-8 flex flex-col gap-3 sm:flex-row" style={{ '--d': '360ms' } as React.CSSProperties}>
              <Link
                href={ctaLink.href}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {ctaLink.label}
                <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link
                href="/retea"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <Icon name="map" className="h-4 w-4" />
                Vezi rețeaua de automate
              </Link>
            </div>

            <ul className="vm-fade-up mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600" style={{ '--d': '480ms' } as React.CSSProperties}>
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

          {/* Imagine + carduri plutitoare */}
          <div className="vm-fade-up relative mx-auto w-full max-w-xl lg:max-w-none" style={{ '--d': '300ms' } as React.CSSProperties}>
            <div className="vm-float-slow relative overflow-hidden rounded-[2rem] border border-white bg-white shadow-2xl shadow-blue-900/20 ring-1 ring-slate-900/5">
              <Image
                src="/images/farm-morning.svg"
                alt="Fermier cu o tabletă în mână, lângă o vacă, dimineața la fermă"
                width={1200}
                height={800}
                priority
                unoptimized
                className="h-auto w-full"
              />
            </div>

            <div className="vm-fade-up absolute -bottom-10 left-2 w-[16.5rem] sm:-left-10" style={{ '--d': '800ms' } as React.CSSProperties}>
              <div className="vm-float">
                <HeroLive />
              </div>
            </div>

            <div className="vm-fade-up absolute -top-5 right-3 sm:-right-5" style={{ '--d': '1000ms' } as React.CSSProperties}>
              <div className="vm-float-slow flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon name="shield" className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-900">Alertele merg singure</p>
                  <p className="text-[10px] text-slate-500">Temperatură, ușă, stoc</p>
                </div>
              </div>
            </div>

            <HeroSaleToast />
          </div>
        </div>
      </section>

      {/* ============ BANDĂ CU AVANTAJE ============ */}
      <div className="vm-marquee overflow-hidden border-y border-slate-200 bg-white py-4" style={{ maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)' }}>
        <div className="vm-marquee-track">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 ? true : undefined}>
              {marquee.map((m) => (
                <li key={m} className="flex items-center gap-3 px-6 text-sm font-semibold text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  {m}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {/* ============ CUM FUNCȚIONEAZĂ ============ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8" aria-labelledby="pasi-title">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className={eyebrow}>Simplu</p>
          <h2 id="pasi-title" className={h2}>De la cerere la prima vânzare, în trei pași</h2>
        </Reveal>

        <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-[3.1rem] hidden border-t-2 border-dashed border-blue-200 md:block" aria-hidden="true" />
          {steps.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 140} className="relative h-full rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-lg font-bold text-white shadow-md shadow-blue-600/30">{s.n}</span>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* ============ IoT (secțiune întunecată) ============ */}
      <section className="relative overflow-hidden bg-slate-950" aria-labelledby="iot-title">
        <div className="vm-blob pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:px-8">
          <Reveal dir="left">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">Monitorizare în timp real</p>
            <h2 id="iot-title" className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Vezi tot ce se întâmplă, fără să fii acolo
            </h2>
            <p className="mt-4 text-slate-300">
              Fiecare automat trimite continuu date către portalul tău. Tu deschizi contul și știi exact cum stau lucrurile.
            </p>

            <ul className="mt-8 space-y-5">
              {iotPoints.map((p) => (
                <li key={p.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 ring-1 ring-blue-400/20">
                    <Icon name={p.icon} />
                  </span>
                  <div>
                    <p className="font-semibold text-white">{p.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              href="/inregistrare"
              className="group mt-9 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              Creează cont de fermier
              <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </Reveal>

          <Reveal dir="right" delay={120}>
            <div className="vm-float-slow overflow-hidden rounded-3xl shadow-2xl shadow-blue-950/60 ring-1 ring-white/10">
              <Image
                src="/images/iot-monitoring.svg"
                alt="Automate conectate la un panou de monitorizare cu temperatură, nivel și alerte"
                width={1200}
                height={800}
                unoptimized
                className="h-auto w-full"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ BENEFICII + LAPTE ============ */}
      <section className="bg-slate-50" aria-labelledby="beneficii-title">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:px-8">
          <Reveal dir="left" className="order-2 lg:order-1">
            <div className="overflow-hidden rounded-3xl shadow-xl shadow-blue-900/10 ring-1 ring-slate-900/5">
              <Image
                src="/images/vendormilk.jpg"
                alt="Sticlă și pahar cu lapte proaspăt"
                width={1200}
                height={800}
                unoptimized
                className="h-auto w-full transition duration-700 hover:scale-[1.03]"
              />
            </div>
          </Reveal>

          <div className="order-1 lg:order-2">
            <Reveal>
              <p className={eyebrow}>Ce primești</p>
              <h2 id="beneficii-title" className={h2}>Tot ce ai nevoie ca să vinzi liniștit</h2>
              <p className="mt-4 text-slate-600">Un automat gândit pentru fermă, cu un portal în care ții totul sub control.</p>
            </Reveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={i * 80}>
                  <article className="h-full rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon name={f.icon} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">{f.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ IGIENIZARE ============ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8" aria-labelledby="igiena-title">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className={eyebrow}>Igienizare și trasabilitate</p>
            <h2 id="igiena-title" className={h2}>Fii pregătit oricând vine un control</h2>
            <p className="mt-4 text-slate-600">
              Păstrezi la zi igienizarea și temperatura, iar informațiile sunt într-un singur loc, nu pe hârtii risipite.
            </p>

            <ul className="mt-7 space-y-4">
              {hygiene.map((h, i) => (
                <li key={h.title}>
                  <Reveal delay={i * 120} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <Icon name="check" className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{h.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{h.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal dir="right" delay={100}>
            <div className="overflow-hidden rounded-3xl shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5">
              <Image
                src="/images/dairy-tank.svg"
                alt="Fermier care verifică pe tabletă tancul de răcire a laptelui"
                width={1200}
                height={800}
                unoptimized
                className="h-auto w-full transition duration-700 hover:scale-[1.03]"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ PORTAL ============ */}
      <section className="bg-slate-50" aria-labelledby="portal-title">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:px-8">
          <Reveal dir="left">
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-6" role="img" aria-label="Exemplu de panou cu automatele unei ferme">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">Automatele fermei</p>
                <span className="text-[10px] text-slate-400">Date de exemplu</span>
              </div>
              <ul className="mt-4 space-y-3">
                {portalDevices.map((d) => (
                  <li key={d.name} className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/30">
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
          </Reveal>

          <Reveal dir="right" delay={100}>
            <p className={eyebrow}>Contul tău</p>
            <h2 id="portal-title" className={h2}>Toate automatele fermei, într-un singur loc</h2>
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
              <Link href="/inregistrare" className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2">
                Creează cont de fermier
              </Link>
              <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                Am deja cont
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ PRODUSE (produse reale din magazin) ============ */}
      <FeaturedProducts />

      {/* ============ REȚEA (automate reale, actualizată la 2 ore) ============ */}
      <NetworkSection />

      {/* ============ FAQ ============ */}
      <section className="bg-slate-50" aria-labelledby="faq-title">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal className="text-center">
            <p className={eyebrow}>Întrebări frecvente</p>
            <h2 id="faq-title" className={h2}>Ai nelămuriri?</h2>
          </Reveal>

          <div className="mt-10 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 70}>
                <details className="group rounded-2xl border border-slate-200 bg-white open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-sm font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-open:rotate-45 group-open:bg-blue-600 group-open:text-white">
                      <Icon name="plus" className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{f.a}</p>
                </details>
              </Reveal>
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