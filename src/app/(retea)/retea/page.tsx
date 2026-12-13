/**
 * src/app/retea/page.tsx (sau calea ta)
 */
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import PublicNetworkMap from '@/components/site/PublicNetworkMap';
import SiteAnimations from '@/components/site/animations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rețea automate de lapte | vendormilk.online',
  description: 'Găsește cel mai apropiat automat de lapte proaspăt din rețeaua vendormilk.online.',
};

export default async function ReteaPage() {
  const raw = await db.device.findMany({
    where: { isPublicOnMap: true },
    include: { organization: true },
    orderBy: [{ status: 'asc' }, { city: 'asc' }],
  });

  const devices = raw.map((d) => ({
    id: d.id,
    publicName: d.publicName,
    city: d.city ?? null,
    address: d.address ?? null,
    farmName: d.organization?.name ?? null,
    status: d.status,
    milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
    latitude: d.latitude ?? null,
    longitude: d.longitude ?? null,
  }));

  const online = devices.filter((d) => d.status === 'ONLINE').length;

  return (
    <>
      <SiteAnimations />

      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 flex flex-col gap-6 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-medium tracking-wide text-sky-600">
                Rețea națională · {online} active acum
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Lapte proaspăt <span className="vm-gradient-text">lângă tine</span>
              </h1>
              <p className="mt-3 text-base text-slate-500">
                Găsește cel mai apropiat automat de lapte proaspăt.
              </p>
            </div>

            {/* Stats */}
            <div className="flex gap-3">
              <div className="min-w-[88px] rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Locații
                </p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900">
                  {devices.length}
                </p>
              </div>

              <div className="min-w-[88px] rounded-xl border border-emerald-200/60 bg-emerald-50/50 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-600/80">
                  Online
                </p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-emerald-700">
                  {online}
                </p>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm">
            <PublicNetworkMap devices={devices} />
          </div>
        </div>
      </section>
    </>
  );
}