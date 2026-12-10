/**
 * src/components/dashboard/DeviceCard.tsx
 * Cardul unui automat: stare, temperatură, nivel, semnal, igienizare.
 */
import Link from 'next/link';
import type { DeviceView } from '@/modules/dashboard/types';
import { CLEANING_WARN_HOURS, fmtNum, hoursSince, timeAgo } from '@/lib/format';
import { TankGauge } from './charts';
import { DIcon } from './icons';
import { StatusPill, cx } from './ui';

export const TEMP_WARN = 6;

export default function DeviceCard({ d, href, now = Date.now() }: { d: DeviceView; href: string; now?: number }) {
  const pct = d.currentLevelL != null && d.tankCapacityL > 0 ? Math.round((d.currentLevelL / d.tankCapacityL) * 100) : null;
  const cleanH = hoursSince(d.lastCleaningAt, now);
  const cleanLate = cleanH === null || cleanH > CLEANING_WARN_HOURS;
  const tempHigh = d.currentTempC != null && d.currentTempC > TEMP_WARN;
  const stale = d.status === 'OFFLINE';

  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[0.95rem] font-semibold text-slate-900 group-hover:text-blue-700">{d.publicName}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {d.serialNumber}{d.city ? ` · ${d.city}` : ''}
          </p>
        </div>
        <StatusPill status={d.status} />
      </div>

      <div className={cx('mt-4 flex items-center gap-4', stale && 'opacity-60')}>
        <TankGauge level={d.currentLevelL} capacity={d.tankCapacityL} className="h-[4.5rem] w-12 shrink-0" />
        <dl className="grid flex-1 grid-cols-2 gap-3">
          <div>
            <dt className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <DIcon name="thermo" className="h-3.5 w-3.5" /> Temperatură
            </dt>
            <dd className={cx('mt-0.5 text-xl font-bold tracking-tight', tempHigh ? 'text-red-600' : 'text-slate-900')}>
              {d.currentTempC != null ? `${fmtNum(d.currentTempC)} °C` : '—'}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <DIcon name="drop" className="h-3.5 w-3.5" /> Nivel
            </dt>
            <dd className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
              {pct != null ? `${pct}%` : '—'}
              {d.currentLevelL != null && <span className="ml-1 text-xs font-medium text-slate-500">{Math.round(d.currentLevelL)} L</span>}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-xs">
        <span className="flex items-center gap-1 text-slate-500">
          <DIcon name="wifi" className="h-3.5 w-3.5" /> {timeAgo(d.lastHeartbeatAt, now)}
        </span>
        <span className={cx('flex items-center gap-1', cleanLate ? 'font-medium text-amber-600' : 'text-slate-500')}>
          <DIcon name={cleanLate ? 'alert' : 'check'} className="h-3.5 w-3.5" />
          {cleanH === null ? 'Fără igienizare' : `Igienizat ${timeAgo(d.lastCleaningAt, now)}`}
        </span>
        {d.doorOpen && <span className="font-medium text-amber-600">Ușă deschisă</span>}
      </div>
    </Link>
  );
}