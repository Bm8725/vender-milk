/**
 * src/app/retea/page.tsx (sau calea ta)
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import PublicNetworkMap from '@/components/site/PublicNetworkMap';
import SiteAnimations from '@/components/site/animations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rețea automate de lapte | vendormilk.online',
  description: 'Găsește cel mai apropiat automat de lapte proaspăt din rețeaua vendormilk.online.',
};

const LEGEND: [string, string][] = [
  ['Disponibil', 'bg-emerald-500'],
  ['Igienizare', 'bg-amber-500'],
  ['Stoc epuizat', 'bg-orange-500'],
  ['Indisponibil', 'bg-slate-500'],
];

const STEPS: [string, string][] = [
  ['Găsește', 'Caută după oraș sau stradă, ori lasă harta să găsească automatul cel mai apropiat de tine.'],
  ['Navighează', 'Primești traseul cu mașina și timpul estimat, direct pe hartă sau în aplicația de navigație.'],
  ['Alimentează', 'Prețul pe litru și starea automatului sunt afișate înainte să pornești la drum.'],
];

const price = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function ReteaPage() {
  const [raw, platform] = await Promise.all([
    db.device.findMany({
      where: { isPublicOnMap: true },
      include: { organization: true },
      orderBy: [{ status: 'asc' }, { city: 'asc' }],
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
      city: d.city ?? null,
      address: d.address ?? null,
      farmName: d.organization?.name ?? null,
      status: stopped ? 'OFFLINE' : d.status,
      milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
    };
  });

  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const cityCount = new Set(devices.map((d) => d.city?.trim()).filter(Boolean)).size;
  const prices = devices.map((d) => d.milkPricePerLiter).filter((p): p is number => p != null);
  const avgPrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const updatedAt = new Date().toLocaleTimeString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    minute: '2-digit',
  });

  const kpis: [string, string, string][] = [
    ['Locații în rețea', String(devices.length), 'text-slate-900'],
    ['Disponibile acum', String(online), 'text-emerald-700'],
    ['Orașe acoperite', String(cityCount), 'text-slate-900'],
    ['Preț mediu pe litru', avgPrice != null ? `${price.format(avgPrice)} RON` : '—', 'text-slate-900'],
  ];

  return (
    <>
      <SiteAnimations />

      <section className="bg-white pb-16 pt-8 sm:pb-20 sm:pt-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Navigare" className="text-sm text-slate-500">
            <Link href="/" className="hover:text-slate-900">
              Acasă
            </Link>
            <span className="mx-2 text-slate-300">/</span>
            <span className="font-medium text-slate-700">Rețea automate</span>
          </nav>

          {/* Antet */}
          <div className="mt-6 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Rețeaua vendormilk.online</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Găsește un automat de lapte lângă tine
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Hartă cu toate automatele din rețea, cu starea și prețul pe litru, plus traseu până la cel mai apropiat automat disponibil.
            </p>
          </div>

          {/* Indicatori */}
          <dl className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
            {kpis.map(([label, value, tone], i) => (
              <div
                key={label}
                className={`px-5 py-4 ${i % 2 === 1 ? 'border-l border-slate-200 sm:border-l-0' : ''} ${i > 1 ? 'border-t border-slate-200 sm:border-t-0' : ''}`}
              >
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>

          {/* Hartă */}
          <div className="mt-8">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Hartă și listă de locații</h2>
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Legendă">
                {LEGEND.map(([label, dot]) => (
                  <li key={label} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
              <PublicNetworkMap devices={devices} />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Date la ora {updatedAt}. Reîncarcă pagina pentru starea actualizată a automatelor.
            </p>
          </div>

          {/* Cum funcționează */}
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="bg-white p-5 sm:p-6">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}