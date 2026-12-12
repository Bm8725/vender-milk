import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import { ctaLink } from '@/lib/brand';
import PublicNetworkMap from '@/components/site/PublicNetworkMap';
import SiteAnimations from '@/components/site/animations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rețea automate de lapte | vendormilk.online',
  description: 'Găsește cel mai apropiat automat de lapte proaspăt din rețeaua vendormilk.online. Vezi locațiile pe hartă, prețul pe litru și disponibilitatea.',
};

export default async function ReteaPage() {
  const rawDevices = await db.device.findMany({
    where: { isPublicOnMap: true },
    include: { organization: true },
    orderBy: [{ status: 'asc' }, { city: 'asc' }],
  });

  const devices = rawDevices.map((d) => ({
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

  const onlineCount = devices.filter((d) => d.status === 'ONLINE').length;

  return (
    <>
      <SiteAnimations />
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-slate-50/40 pt-12 pb-20 sm:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Rețea națională · {devices.length} locații ({onlineCount} active acum)
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Găsește un automat de <span className="vm-gradient-text">lapte proaspăt</span> lângă tine
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Lapte crud, răcit continuu la 2–4 °C, direct de la fermieri locali. Verifică prețul și disponibilitatea în timp real.
            </p>
          </div>

          <PublicNetworkMap devices={devices} />

          <div className="rounded-3xl bg-slate-900 px-6 py-10 sm:px-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">Ești fermier sau producător?</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Pune propriul tău automat pe această hartă</h2>
              <p className="mt-2 text-sm text-slate-300 max-w-xl">
                Primești automatul configurat la cheie, monitorizare IoT în timp real și vizibilitate directă către clienți.
              </p>
            </div>
            <Link href={ctaLink} className="shrink-0 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-blue-500 transition">
              Cere ofertă pentru fermă →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
