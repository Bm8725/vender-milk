/**
 * src/app/(kiosk)/kiosk/[id]/page.tsx
 * Kiosk light mode – curat, dinamic, modern.
 */

import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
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
  const isOnline = status === 'ONLINE';

  const statusMap: Record<string, { label: string; ring: string; dot: string; text: string }> = {
    ONLINE: { label: 'Disponibil', ring: 'ring-emerald-200', dot: 'bg-emerald-500', text: 'text-emerald-700' },
    OFFLINE: { label: 'Offline', ring: 'ring-slate-200', dot: 'bg-slate-400', text: 'text-slate-600' },
    MAINTENANCE: { label: 'În service', ring: 'ring-blue-200', dot: 'bg-blue-500', text: 'text-blue-700' },
    OUT_OF_STOCK: { label: 'Stoc epuizat', ring: 'ring-amber-200', dot: 'bg-amber-500', text: 'text-amber-700' },
    ALERT: { label: 'Alertă', ring: 'ring-red-200', dot: 'bg-red-500', text: 'text-red-700' },
  };
  const st = statusMap[status] ?? statusMap.OFFLINE;

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-slate-50 to-white text-slate-900 select-none">
      <AutoRefresh seconds={8} />
      <KioskControls />

      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur sm:px-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">VendorMilk</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{device.publicName}</h1>
          {device.city && <p className="mt-0.5 text-sm text-slate-500">{device.city}</p>}
        </div>
        <div className={`flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-2 ${st.ring} ${st.text}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${st.dot} ${isOnline ? 'animate-pulse' : ''}`} />
          {st.label}
        </div>
      </header>

      {/* Main */}
      <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-8">
        <div className="flex w-full max-w-3xl flex-col items-center gap-10 sm:flex-row sm:justify-center sm:gap-16">
          {/* Tank */}
          <div className="relative">
            <div className="absolute -inset-6 rounded-full bg-blue-100/40 blur-2xl" />
            <TankGauge
              level={device.currentLevelL}
              capacity={device.tankCapacityL}
              className="relative h-56 w-40 drop-shadow-xl sm:h-64 sm:w-44"
            />
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-1 text-sm font-semibold text-slate-700 shadow-md ring-1 ring-slate-200">
              {pct}% · {Math.round(device.currentLevelL ?? 0)} L
            </div>
          </div>

          {/* Price + QR */}
          <div className="flex flex-col items-center gap-6">
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Preț pe litru</p>
              <div className="mt-2 flex items-baseline justify-center gap-1">
                {price != null ? (
                  <>
                    <span className="text-6xl font-black tracking-tight sm:text-7xl">
                      {price.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-2xl font-semibold text-slate-400 sm:text-3xl">lei</span>
                  </>
                ) : (
                  <span className="text-5xl font-bold text-slate-300">—</span>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-white p-4 shadow-lg ring-1 ring-slate-200/80">
              <KioskQR deviceId={device.id} publicName={device.publicName} />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid w-full max-w-md grid-cols-2 gap-4">
          <div className={`rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ${isHot ? 'ring-red-200' : 'ring-slate-200'}`}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Temperatură</p>
            <p className={`mt-1 text-3xl font-bold ${isHot ? 'text-red-600' : 'text-slate-900'}`}>
              {temp != null ? `${temp.toFixed(1)}°` : '—'}
            </p>
          </div>
          <div className={`rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ${isLow ? 'ring-amber-200' : 'ring-slate-200'}`}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Nivel lapte</p>
            <p className={`mt-1 text-3xl font-bold ${isLow ? 'text-amber-600' : 'text-slate-900'}`}>{pct}%</p>
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-slate-500">
          <span className="font-mono text-xs">{device.serialNumber}</span>
          {device.doorOpen && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">Ușă deschisă</span>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/80 px-6 py-4 text-center text-sm text-slate-500 backdrop-blur">
        {isOnline
          ? 'Scanează codul QR sau folosește cardul pentru a cumpăra lapte proaspăt'
          : status === 'OUT_OF_STOCK'
            ? 'Stoc epuizat – reveniți mai târziu'
            : 'Automatul nu este disponibil momentan'}
      </footer>
    </div>
  );
}