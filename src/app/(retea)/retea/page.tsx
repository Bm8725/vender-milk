/**
 * src/app/retea/page.tsx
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
  ['Indisponibil', 'bg-slate-400'],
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
    ['Locații', String(devices.length), 'text-slate-900'],
    ['Disponibile', String(online), 'text-emerald-700'],
    ['Orașe', String(cityCount), 'text-slate-900'],
    ['Preț mediu / litru', avgPrice != null ? `${price.format(avgPrice)} RON` : '—', 'text-slate-900'],
  ];

  return (
    <>
      <SiteAnimations />

      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Navigare"
            className="mb-6 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400"
          >
            <Link href="/" className="hover:text-slate-700">
              Acasă
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="text-slate-700">Rețea</span>
          </nav>

          {/* Antet */}
          <div className="mb-6 border-b border-slate-200 pb-5 sm:mb-8 sm:pb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Rețea automate
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Locații, disponibilitate și preț pe litru.
            </p>
          </div>

          {/* Indicatori */}
          <dl className="grid grid-cols-2 border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
            {kpis.map(([label, value, tone], i) => (
              <div
                key={label}
                className={`px-4 py-4 sm:px-5 ${i % 2 === 1 ? 'border-l border-slate-200 sm:border-l-0' : ''} ${i > 1 ? 'border-t border-slate-200 sm:border-t-0' : ''}`}
              >
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
                <dd className={`mt-1.5 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${tone}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Hartă */}
          <section aria-label="Hartă" className="mt-6 border border-slate-200 bg-white">
            <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Legendă">
                {LEGEND.map(([label, dot]) => (
                  <li key={label} className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-400">Actualizat la {updatedAt}</p>
            </div>
            <div className="p-3 sm:p-4">
              <PublicNetworkMap devices={devices} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}