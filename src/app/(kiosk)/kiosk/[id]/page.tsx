import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import AutoRefresh from '@/components/dashboard/AutoRefresh';

export const dynamic = 'force-dynamic';

export default async function KioskDevicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const device = await db.device.findUnique({
    where: { id },
    include: { organization: true },
  });

  if (!device) notFound();

  const price = device.milkPricePerLiter
    ? Number(device.milkPricePerLiter).toFixed(2)
    : '—';
  const temp =
    device.currentTempC != null ? `${device.currentTempC.toFixed(1)} °C` : '—';
  const level = device.currentLevelL ?? 0;
  const capacity = device.tankCapacityL || 200;
  const fillPercent = Math.min(100, Math.max(0, Math.round((level / capacity) * 100)));

  const statusMap = {
    ONLINE: { label: 'DISPONIBIL', cls: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300' },
    OUT_OF_STOCK: { label: 'STOC EPUIZAT', cls: 'border-amber-500/30 bg-amber-500/15 text-amber-300' },
    MAINTENANCE: { label: 'IGIENIZARE', cls: 'border-sky-500/30 bg-sky-500/15 text-sky-300' },
    ALERT: { label: 'INDISPONIBIL', cls: 'border-red-500/30 bg-red-500/15 text-red-300' },
    OFFLINE: { label: 'OFFLINE', cls: 'border-slate-500/30 bg-slate-500/15 text-slate-300' },
  }[device.status];

  return (
    <main className="flex min-h-screen flex-col justify-between bg-[#060B14] p-6 text-white sm:p-10">
      <AutoRefresh seconds={10} />

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            {device.organization?.name ?? 'VENDOR MILK'} • {device.serialNumber}
          </span>
          <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">
            {device.publicName}
          </h1>
          {device.address && (
            <p className="mt-1 text-sm text-slate-400">
              {device.address} {device.city ? `, ${device.city}` : ''}
            </p>
          )}
        </div>

        <div className={`rounded-2xl border px-5 py-3 text-base font-bold ${statusMap.cls}`}>
          {statusMap.label}
        </div>
      </header>

      <section className="my-8 grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-cyan-500/20 bg-slate-900 p-8 text-center lg:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Lapte Proaspăt Integral
          </span>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-6xl font-extrabold text-white">{price}</span>
            <span className="text-xl font-semibold text-slate-400">LEI / L</span>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-3xl border border-white/10 bg-white/[0.03] p-8 lg:col-span-7">
          <h2 className="text-base font-semibold uppercase tracking-wider text-slate-300">
            Instrucțiuni de utilizare
          </h2>
          <ol className="mt-4 space-y-3 text-base text-slate-200">
            <li>1. Așază sticla în compartiment și închide ușița.</li>
            <li>2. Apropie cardul de terminal sau introdu numerar.</li>
            <li>3. Apasă butonul <strong>START</strong> pentru dozare.</li>
          </ol>
        </div>
      </section>

      <footer className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
          <span className="block text-xs uppercase text-slate-400">Temperatură</span>
          <span className="mt-1 block text-2xl font-bold text-cyan-300">{temp}</span>
        </div>

        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
          <span className="block text-xs uppercase text-slate-400">Nivel Tanc</span>
          <span className="mt-1 block text-2xl font-bold text-white">
            {level} L <span className="text-sm font-normal text-slate-400">({fillPercent}%)</span>
          </span>
        </div>

        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
          <span className="block text-xs uppercase text-slate-400">Serie Aparat</span>
          <span className="mt-1 block font-mono text-xl font-semibold text-emerald-300">
            {device.serialNumber}
          </span>
        </div>
      </footer>
    </main>
  );
}
