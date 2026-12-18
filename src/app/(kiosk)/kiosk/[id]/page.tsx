/**
 * src/app/(kiosk)/kiosk/[id]/page.tsx
 * Kiosk tabletă – preț, nivel, temp, status, QR, fullscreen.
 */

import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { DIcon } from '@/components/dashboard/icons';
import KioskControls from '@/components/kiosk/KioskControls';
import KioskQR from '@/components/kiosk/KioskQR';

const STALE_MS = 15 * 60 * 1000;

function effectiveStatus(stored: string, lastSeen: Date | null): string {
  if (stored === 'MAINTENANCE') return stored;
  if (!lastSeen) return stored;
  if (Date.now() - lastSeen.getTime() > STALE_MS) return 'OFFLINE';
  return stored === 'OFFLINE' ? 'ONLINE' : stored;
}

export default async function KioskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const device = await db.device.findUnique({
    where: { id },
    select: {
      id: true,
      publicName: true,
      serialNumber: true,
      status: true,
      currentTempC: true,
      currentLevelL: true,
      tankCapacityL: true,
      milkPricePerLiter: true,
      lastHeartbeatAt: true,
      city: true,
      doorOpen: true,
    },
  });

  if (!device) notFound();

  const status = effectiveStatus(device.status, device.lastHeartbeatAt);
  const pct = device.currentLevelL != null && device.tankCapacityL > 0
    ? Math.round((device.currentLevelL / device.tankCapacityL) * 100)
    : 0;
  const price = device.milkPricePerLiter ? Number(device.milkPricePerLiter) : null;
  const temp = device.currentTempC;
  const isHot = temp != null && temp > 6;
  const isLow = pct < 20;

  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    ONLINE: { label: 'Disponibil', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
    OFFLINE: { label: 'Offline', color: 'text-slate-400', bg: 'bg-slate-500/20' },
    MAINTENANCE: { label: 'Service', color: 'text-blue-400', bg: 'bg-blue-500/20' },
    OUT_OF_STOCK: { label: 'Stoc epuizat', color: 'text-amber-400', bg: 'bg-amber-500/20' },
    ALERT: { label: 'Alertă', color: 'text-red-400', bg: 'bg-red-500/20' },
  };
  const st = statusConfig[status] ?? statusConfig.OFFLINE;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white select-none">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

      <AutoRefresh seconds={10} />
      <KioskControls />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 shadow-lg shadow-purple-500/30">
            <DIcon name="vendormilk" className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">VendorMilk</p>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{device.publicName}</h1>
          </div>
        </div>
        <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${st.bg} ${st.color}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${status === 'ONLINE' ? 'animate-pulse bg-emerald-400' : 'bg-current'}`} />
          {st.label}
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-6 sm:gap-8">
        <div className="flex w-full max-w-4xl items-center justify-center gap-8 sm:gap-16">
          {/* Tank */}
          <div className="relative">
            <TankGauge
              level={device.currentLevelL}
              capacity={device.tankCapacityL}
              className="relative h-52 w-36 drop-shadow-2xl sm:h-64 sm:w-44"
            />
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/90 px-3 py-1 text-sm font-medium backdrop-blur">
              {pct}%
            </div>
          </div>

          {/* Price + QR */}
          <div className="flex flex-col items-center gap-6">
            <div className="text-center">
              <p className="text-xs uppercase tracking-widest text-slate-400">Preț / litru</p>
              <p className="mt-1 text-5xl font-black tracking-tight sm:text-6xl">
                {price != null ? (
                  <>
                    {price.toFixed(2).replace('.', ',')}
                    <span className="ml-1 text-2xl font-semibold text-slate-400 sm:text-3xl">lei</span>
                  </>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </p>
            </div>
            <KioskQR deviceId={device.id} publicName={device.publicName} />
          </div>
        </div>

        {/* Stats */}
        <div className="grid w-full max-w-md grid-cols-2 gap-3">
          <div className={`rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur ${isHot ? 'ring-2 ring-red-500/40' : ''}`}>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Temperatură</p>
            <p className={`mt-0.5 text-2xl font-bold ${isHot ? 'text-red-400' : ''}`}>
              {temp != null ? `${temp.toFixed(1)}°C` : '—'}
            </p>
          </div>
          <div className={`rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur ${isLow ? 'ring-2 ring-amber-500/40' : ''}`}>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Nivel</p>
            <p className={`mt-0.5 text-2xl font-bold ${isLow ? 'text-amber-400' : ''}`}>{pct}%</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-slate-500">
          {device.city && <span>{device.city}</span>}
          <span className="font-mono text-xs">{device.serialNumber}</span>
          {device.doorOpen && <span className="text-amber-400">Ușă deschisă</span>}
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/5 px-6 py-3 text-center text-xs text-slate-500">
        {status === 'ONLINE' ? 'Scanează QR-ul sau folosește cardul pentru a cumpăra' : 'Automatul nu este disponibil'}
      </footer>
    </div>
  );
}