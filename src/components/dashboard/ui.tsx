/**
 * src/components/dashboard/ui.tsx
 * Piese comune pentru panouri: carduri, titluri, statistici, etichete de stare.
 * Nu conțin logică de client, deci merg și în componente server.
 */
import Link from 'next/link';
import { DIcon, type DIconName } from './icons';
import type { AlertSeverity, DeviceStatus } from '@/modules/dashboard/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cx('rounded-2xl border border-slate-200 bg-white shadow-sm', className)}>{children}</section>;
}

export function CardHeader({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  title, subtitle, actions, back,
}: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <DIcon name="back" className="h-4 w-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

type Tone = 'blue' | 'emerald' | 'amber' | 'red' | 'slate';

const toneBox: Record<Tone, string> = {
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  slate: 'bg-slate-100 text-slate-600',
};

export function StatCard({
  label, value, hint, icon, tone = 'blue',
}: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon: DIconName; tone?: Tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={cx('flex h-9 w-9 items-center justify-center rounded-xl', toneBox[tone])}>
          <DIcon name={icon} className="h-[1.15rem] w-[1.15rem]" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export const STATUS_META: Record<DeviceStatus, { label: string; dot: string; pill: string }> = {
  ONLINE: { label: 'Online', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  OFFLINE: { label: 'Offline', dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-500/15' },
  MAINTENANCE: { label: 'Mentenanță', dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-600/15' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  ALERT: { label: 'Alertă', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/15' },
};

export function StatusPill({ status }: { status: DeviceStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', m.pill)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  );
}

const SEV_META: Record<AlertSeverity, { label: string; pill: string }> = {
  CRITICAL: { label: 'Critic', pill: 'bg-red-50 text-red-700 ring-red-600/15' },
  WARNING: { label: 'Avertisment', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  INFO: { label: 'Info', pill: 'bg-blue-50 text-blue-700 ring-blue-600/15' },
};

export function SeverityPill({ severity }: { severity: AlertSeverity }) {
  const m = SEV_META[severity];
  return <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', m.pill)}>{m.label}</span>;
}

export function ProgressBar({ value, max = 100, tone = 'blue' }: { value: number; max?: number; tone?: Tone }) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const bar: Record<Tone, string> = { blue: 'bg-blue-600', emerald: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', slate: 'bg-slate-400' };
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full', bar[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ icon = 'machine', title, text, action }: { icon?: DIconName; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <DIcon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm font-semibold text-slate-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const btn = {
  primary:
    'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-50',
  secondary:
    'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50',
  danger:
    'inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50',
  small:
    'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50',
};

export const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Se încarcă">
      <div className="h-8 w-56 rounded-lg bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl bg-slate-200/70" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-slate-200/70" />
        <div className="h-64 rounded-2xl bg-slate-200/70" />
      </div>
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:block" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><PageSkeleton /></div>
    </div>
  );
}