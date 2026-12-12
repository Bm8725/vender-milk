import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import { ctaLink } from '@/lib/brand';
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
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-slate-50/40 pt-12 pb-20 sm:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Rețea națională · {online} active acum</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Lapte proaspăt <span className="vm-gradient-text">lângă tine</span>, non-stop
              </h1>
              <p className="mt-3 text-base text-slate-600">Apasă butonul GPS pentru a găsi cel mai apropiat automat de lapte crud.</p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3"><p className="text-xs text-slate-500">Locații</p><p className="text-xl font-extrabold">{devices.length}</p></div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3"><p className="text-xs text-emerald-700">Online</p><p className="text-xl font-extrabold text-emerald-700">{online}</p></div>
            </div>
          </div>

          <PublicNetworkMap devices={devices} />

          <div className="rounded-3xl bg-slate-900 px-6 py-8 sm:px-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">Ești fermier?</p>
              <h2 className="mt-1 text-2xl font-bold">Pune propriul tău automat pe această hartă</h2>
            </div>
            <Link href={ctaLink} className="rounded-2xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500">
              Cere ofertă →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
