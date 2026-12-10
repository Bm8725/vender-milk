/**
 * src/components/dashboard/AlertList.tsx
 * Lista alertelor, cu buton de rezolvare.
 */
import Link from 'next/link';
import type { AlertView } from '@/modules/dashboard/types';
import { resolveAlert } from '@/modules/dashboard/actions';
import { fmtDateTime, timeAgo } from '@/lib/format';
import SubmitButton from './SubmitButton';
import { DIcon } from './icons';
import { SeverityPill, btn, cx } from './ui';

const sevTone = { CRITICAL: 'bg-red-50 text-red-600', WARNING: 'bg-amber-50 text-amber-600', INFO: 'bg-blue-50 text-blue-600' } as const;

export default function AlertList({
  alerts, compact = false, deviceHref, now = Date.now(), emptyText = 'Nicio alertă. Totul funcționează normal.',
}: {
  alerts: AlertView[];
  compact?: boolean;
  /** dacă e dat, numele automatului devine link (ex: (id) => `/cont/automate/${id}`) */
  deviceHref?: (deviceId: string) => string;
  now?: number;
  emptyText?: string;
}) {
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><DIcon name="check" className="h-6 w-6" /></span>
        <p className="mt-3 text-sm text-slate-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100">
      {alerts.map((a) => (
        <li key={a.id} className={cx('flex items-start gap-3 px-5', compact ? 'py-3' : 'py-4', a.isResolved && 'opacity-60')}>
          <span className={cx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', a.isResolved ? 'bg-slate-100 text-slate-500' : sevTone[a.severity])}>
            <DIcon name={a.isResolved ? 'check' : 'alert'} className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-sm font-medium text-slate-900">{a.message}</p>
              {!compact && !a.isResolved && <SeverityPill severity={a.severity} />}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {deviceHref ? (
                <Link href={deviceHref(a.deviceId)} className="font-medium text-slate-600 hover:text-blue-700">{a.deviceName}</Link>
              ) : (
                a.deviceName
              )}
              {' · '}
              {compact ? timeAgo(a.createdAt, now) : fmtDateTime(a.createdAt)}
              {a.isResolved && a.resolvedAt ? ` · rezolvată ${timeAgo(a.resolvedAt, now)}` : ''}
            </p>
          </div>
          {!a.isResolved && (
            <form action={resolveAlert.bind(null, a.id)}>
              <SubmitButton pendingText="..." className={btn.small}>Rezolvă</SubmitButton>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}