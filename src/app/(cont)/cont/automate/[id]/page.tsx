/**
 * src/app/(cont)/cont/automate/[id]/page.tsx
 * Detaliu automat – compact, dark mode, un singur buton de salvare unde e posibil.
 */

import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AlertList from '@/components/dashboard/AlertList';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { Card, CardHeader, PageHeader, StatusPill, btn, inputCls } from '@/components/dashboard/ui';
import { fmtNum, timeAgo } from '@/lib/format';
import type { AlertView } from '@/modules/dashboard/types';
import ThemeToggle from '@/components/dashboard/ThemeToggle';

/* ---------- Constante ---------- */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const STALE_HEARTBEAT_MS = 15 * 60 * 1000;
const CLEAN_WARN_MS = DAY;
const TEMP_WARN_C = 4;
const TEMP_BAD_C = 6;

const MANUAL_STATUSES = ['ONLINE', 'MAINTENANCE', 'OUT_OF_STOCK'] as const;
type ManualStatus = (typeof MANUAL_STATUSES)[number];

const STATUS_LABEL: Record<string, string> = {
  ONLINE: 'Online',
  MAINTENANCE: 'Mentenanță',
  OUT_OF_STOCK: 'Stoc epuizat',
  ALERT: 'Alertă',
  OFFLINE: 'Offline',
};

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORG_OWNER: 'Proprietar',
  ORG_OPERATOR: 'Operator',
};

const PAYMENT_LABEL: Record<string, string> = {
  CASH: 'Numerar',
  CARD_POS: 'Card',
  VOUCHER: 'Voucher',
};

/* ---------- Oprire ---------- */

type StopReason = 'platform' | 'farm' | 'device' | null;

const STOP_TEXT: Record<Exclude<StopReason, null>, string> = {
  platform: 'Platforma este oprită',
  farm: 'Ferma este suspendată',
  device: 'Automat oprit de administrator',
};

async function getPlatformSettings() {
  const s = await db.platformSetting.findUnique({ where: { id: 'global' } });
  return { allDevicesStopped: s?.allDevicesStopped ?? false };
}

function stopReason(
  device: { masterEnabled: boolean },
  org: { isSuspended: boolean } | null | undefined,
  platformStopped: boolean,
): StopReason {
  if (platformStopped) return 'platform';
  if (org?.isSuspended) return 'farm';
  if (!device.masterEnabled) return 'device';
  return null;
}

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const fmtDateTime = (d: Date) =>
  d.toLocaleString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/* ---------- Acces ---------- */

type AppUser = { role: string; organizationId: string | null };

function canAccess(user: AppUser, device: { organizationId: string | null }) {
  if (user.role === 'SUPER_ADMIN') return true;
  return user.organizationId !== null && device.organizationId === user.organizationId;
}

async function requireAccess(deviceId: string, need: 'operate' | 'manage' | 'admin') {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user) redirect('/login');

  const device = await db.device.findUnique({
    where: { id: deviceId },
    select: {
      id: true,
      organizationId: true,
      status: true,
      masterEnabled: true,
      organization: { select: { isSuspended: true } },
    },
  });
  if (!device || !canAccess(user, device)) notFound();

  const isAdmin = user.role === 'SUPER_ADMIN';
  const isOwner = isAdmin || user.role === 'ORG_OWNER';
  if (need === 'manage' && !isOwner) throw new Error('Acces interzis');
  if (need === 'admin' && !isAdmin) throw new Error('Acces interzis');

  const platform = await getPlatformSettings();
  const stopped = stopReason(device, device.organization, platform.allDevicesStopped);

  return { user, device, isAdmin, isOwner, stopped };
}

function refresh(id: string) {
  revalidatePath(`/cont/automate/${id}`);
  revalidatePath(`/admin/automate/${id}`);
  revalidatePath('/admin');
  revalidatePath('/retea');
}

function parseCoord(raw: FormDataEntryValue | null, limit: number): number | null | undefined {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : undefined;
}

/* ---------- Componente locale ---------- */

type Tone = 'default' | 'good' | 'warn' | 'bad';

const TONE_TEXT: Record<Tone, string> = {
  default: 'text-slate-900 dark:text-slate-100',
  good: 'text-emerald-600 dark:text-emerald-400',
  warn: 'text-amber-600 dark:text-amber-400',
  bad: 'text-red-600 dark:text-red-400',
};

const TONE_BOX: Record<Tone, string> = {
  default: 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800',
  good: 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950',
  warn: 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950',
  bad: 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950',
};

const TONE_DOT: Record<Tone, string> = {
  default: 'bg-slate-400',
  good: 'bg-emerald-500',
  warn: 'bg-amber-500',
  bad: 'bg-red-500',
};

function Kpi({ label, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:p-4">
      <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 truncate text-xl font-semibold tracking-tight sm:text-2xl ${TONE_TEXT[tone]}`}>{value}</p>
      {hint && <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 px-4 py-2 text-sm">
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">{k}</dt>
          <dd className="min-w-0 truncate text-right font-medium text-slate-900 dark:text-slate-100">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Sparkline({ points, label }: { points: number[]; label: string }) {
  if (points.length < 2) {
    return <p className="text-xs text-slate-400 dark:text-slate-500">Date insuficiente.</p>;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 300;
  const h = 48;
  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label} className="h-12 w-full text-blue-500">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Pagina ---------- */

export default async function AutomatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser) redirect('/login');

  const isAdmin = dbUser.role === 'SUPER_ADMIN';
  const isOwner = isAdmin || dbUser.role === 'ORG_OWNER';
  const canRotateKey = isAdmin;
  const backHref = isAdmin ? '/admin' : '/cont';

  const device = await db.device.findUnique({
    where: { id },
    include: {
      organization: true,
      alerts: { orderBy: { createdAt: 'desc' }, take: 15 },
      _count: { select: { alerts: { where: { isResolved: false } } } },
    },
  });
  if (!device || !canAccess(dbUser, device)) notFound();

  const platform = await getPlatformSettings();
  const stopped = stopReason(device, device.organization, platform.allDevicesStopped);

  const now = Date.now();
  const since24h = new Date(now - DAY);
  const since30d = new Date(now - 30 * DAY);

  const [organizations, telemetry, sold24h, sold30d, recentSales] = await Promise.all([
    isAdmin ? db.organization.findMany({ orderBy: { name: 'asc' } }) : Promise.resolve([]),
    db.telemetryLog.findMany({
      where: { deviceId: id, recordedAt: { gte: since24h } },
      orderBy: { recordedAt: 'asc' },
      select: { tempC: true },
      take: 600,
    }),
    db.saleLog.aggregate({
      where: { deviceId: id, soldAt: { gte: since24h } },
      _sum: { litersDispensed: true, amountPaid: true },
      _count: true,
    }),
    isOwner
      ? db.saleLog.aggregate({
          where: { deviceId: id, soldAt: { gte: since30d } },
          _sum: { litersDispensed: true, amountPaid: true },
          _count: true,
        })
      : Promise.resolve(null),
    isOwner
      ? db.saleLog.findMany({ where: { deviceId: id }, orderBy: { soldAt: 'desc' }, take: 6 })
      : Promise.resolve([]),
  ]);

  /* ---------- Acțiuni ---------- */

  async function setDeviceStatus(formData: FormData) {
    'use server';
    const { stopped: stoppedNow, isAdmin: admin, device: current } = await requireAccess(id, 'operate');
    if (stoppedNow && !admin) return;
    const status = formData.get('status') as ManualStatus;
    if (!MANUAL_STATUSES.includes(status) || current.status === status) return;
    await db.device.update({ where: { id }, data: { status } });
    refresh(id);
  }

  async function markCleanedNow() {
    'use server';
    const { device: current, stopped: stoppedNow } = await requireAccess(id, 'operate');
    await db.device.update({
      where: { id },
      data: {
        lastCleaningAt: new Date(),
        ...(current.status === 'MAINTENANCE' && !stoppedNow ? { status: 'ONLINE' as const } : {}),
      },
    });
    refresh(id);
  }

  async function setMasterEnabled(formData: FormData) {
    'use server';
    await requireAccess(id, 'admin');
    const enabled = formData.get('enabled') === 'true';
    await db.device.update({
      where: { id },
      data: { masterEnabled: enabled, masterChangedAt: new Date() },
    });
    refresh(id);
  }

  async function updateTechnicalConfig(formData: FormData) {
    'use server';
    const { isAdmin: admin } = await requireAccess(id, 'manage');
    const cap = Number(formData.get('tankCapacityL'));
    const tankCapacityL = Number.isFinite(cap) && cap > 0 && cap <= 10000 ? cap : undefined;
    const latitude = parseCoord(formData.get('latitude'), 90);
    const longitude = parseCoord(formData.get('longitude'), 180);
    const orgId = formData.get('organizationId');
    await db.device.update({
      where: { id },
      data: {
        tankCapacityL,
        latitude,
        longitude,
        ...(admin ? { organizationId: typeof orgId === 'string' && orgId ? orgId : null } : {}),
      },
    });
    refresh(id);
  }

  /* ---------- Date derivate ---------- */

  const pct = device.currentLevelL != null && device.tankCapacityL > 0
    ? Math.round((device.currentLevelL / device.tankCapacityL) * 100)
    : null;
  const lastHb = device.lastHeartbeatAt ? device.lastHeartbeatAt.toISOString() : null;
  const lastClean = device.lastCleaningAt ? device.lastCleaningAt.toISOString() : null;
  const noSignal = !device.lastHeartbeatAt || now - device.lastHeartbeatAt.getTime() > STALE_HEARTBEAT_MS;
  const cleanOverdue = !device.lastCleaningAt || now - device.lastCleaningAt.getTime() > CLEAN_WARN_MS;

  const temp = device.currentTempC;
  const tempTone: Tone = temp == null ? 'default' : temp > TEMP_BAD_C ? 'bad' : temp > TEMP_WARN_C ? 'warn' : 'good';

  const step = Math.max(1, Math.ceil(telemetry.length / 80));
  const tempPoints = telemetry.filter((_, i) => i % step === 0).map((t) => Math.round(t.tempC * 10) / 10);

  const alerts: AlertView[] = device.alerts.map((a) => ({
    id: a.id,
    deviceId: device.id,
    deviceName: device.publicName,
    code: a.code,
    message: a.message,
    severity: a.severity,
    isResolved: a.isResolved,
    createdAt: a.createdAt.toISOString(),
    resolvedAt: a.resolvedAt ? a.resolvedAt.toISOString() : null,
  }));
  const openAlerts = device._count.alerts;
  const hasCritical = alerts.some((a) => !a.isResolved && a.severity === 'CRITICAL');

  const liters24h = sold24h._sum.litersDispensed ?? 0;
  const revenue24h = Number(sold24h._sum.amountPaid ?? 0);

  const location = [device.city, device.address].filter(Boolean).join(', ') || '—';
  const effectiveStatus = (stopped ? 'OFFLINE' : device.status) as typeof device.status;

  const state: { title: string; desc: string; tone: Tone } = stopped
    ? { title: 'Oprit', desc: STOP_TEXT[stopped], tone: 'bad' }
    : device.status === 'ALERT'
      ? { title: 'Alertă', desc: 'Eroare detectată.', tone: 'bad' }
      : device.status === 'OFFLINE'
        ? { title: 'Offline', desc: `Fără semnal. ${timeAgo(lastHb, now)}.`, tone: 'bad' }
        : device.status === 'MAINTENANCE'
          ? { title: 'Mentenanță', desc: 'Nu vinde în mentenanță.', tone: 'warn' }
          : device.status === 'OUT_OF_STOCK'
            ? { title: 'Stoc epuizat', desc: 'Așteaptă reumplere.', tone: 'warn' }
            : noSignal
              ? { title: 'Fără semnal', desc: timeAgo(lastHb, now), tone: 'warn' }
              : { title: 'Online', desc: 'Funcționează normal.', tone: 'good' };

  const detailRows: [string, ReactNode][] = [
    ['Serie', <span key="sn" className="font-mono text-xs">{device.serialNumber}</span>],
    ['Firmware', device.firmwareVersion],
    ['Fermă', device.organization?.name ?? '—'],
    ['Locație', location],
    ['Capacitate', `${fmtNum(device.tankCapacityL)} L`],
    ['Preț/L', device.milkPricePerLiter ? `${fmtNum(Number(device.milkPricePerLiter))} RON` : '—'],
    ['Pe hartă', device.isPublicOnMap ? 'Da' : 'Nu'],
  ];

  const locked = !!stopped && !isAdmin;
  const isManual = (MANUAL_STATUSES as readonly string[]).includes(device.status);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <main className="mx-auto max-w-5xl space-y-4 p-3 sm:space-y-5 sm:p-5 lg:p-6">
        {/* Header compact */}
        <div className="flex items-center justify-between gap-3">
          <PageHeader
            back={{ href: backHref, label: isAdmin ? 'Admin' : 'Fermă' }}
            title={device.publicName}
            subtitle={`${device.serialNumber} · ${device.organization?.name ?? 'Nealocat'}`}
          />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AutoRefresh seconds={15} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {ROLE_LABEL[dbUser.role] ?? dbUser.role}
          </span>
          <StatusPill status={effectiveStatus} />
        </div>

        {openAlerts > 0 && (
          <a
            href="#alerte"
            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
              hasCritical
                ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200'
                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200'
            }`}
          >
            <span>{openAlerts} alertă{openAlerts > 1 ? 'e' : ''} nerezolvată{openAlerts > 1 ? 'e' : ''}</span>
            <span className="text-xs underline">Vezi</span>
          </a>
        )}

        {/* KPI compact */}
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <Kpi label="Temperatură" value={temp != null ? `${fmtNum(temp)}°` : '—'} tone={tempTone} />
          <Kpi label="Nivel" value={pct != null ? `${pct}%` : '—'} hint={device.currentLevelL != null ? `${Math.round(device.currentLevelL)} L` : undefined} tone={pct != null && pct < 15 ? 'warn' : 'default'} />
          <Kpi label="Conexiune" value={stopped ? 'Oprit' : noSignal ? 'Fără semnal' : 'OK'} tone={stopped || noSignal ? 'bad' : 'good'} />
          <Kpi label="24h" value={`${fmtNum(liters24h)} L`} hint={isOwner ? ron.format(revenue24h) : `${sold24h._count} vânz.`} />
        </section>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Coloana principală */}
          <div className="space-y-4 lg:col-span-2">
            {/* Control compact */}
            <Card className="dark:border-slate-800 dark:bg-slate-900">
              <CardHeader title="Control" />
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="px-4 py-3">
                  <div className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${TONE_BOX[state.tone]}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT[state.tone]}`} />
                    <div>
                      <p className={`text-sm font-semibold ${TONE_TEXT[state.tone]}`}>{state.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{state.desc}</p>
                    </div>
                  </div>
                </div>

                {isAdmin && (
                  <div className="px-4 py-3">
                    {device.masterEnabled ? (
                      <form action={setMasterEnabled}>
                        <input type="hidden" name="enabled" value="false" />
                        <SubmitButton pendingText="..." className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
                          Oprește automatul
                        </SubmitButton>
                      </form>
                    ) : (
                      <form action={setMasterEnabled}>
                        <input type="hidden" name="enabled" value="true" />
                        <SubmitButton pendingText="..." className={`${btn.primary} text-xs`}>
                          Pornește
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                )}

                <div className="px-4 py-3">
                  <form action={setDeviceStatus} className="grid grid-cols-3 gap-1.5">
                    {(['ONLINE', 'MAINTENANCE', 'OUT_OF_STOCK'] as const).map((s) => (
                      <SubmitButton
                        key={s}
                        name="status"
                        value={s}
                        pressed={device.status === s}
                        disabled={locked}
                        pendingText="..."
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-medium ${device.status === s ? btn.primary : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}
                      >
                        {s === 'ONLINE' ? 'Online' : s === 'MAINTENANCE' ? 'Service' : 'Stoc 0'}
                      </SubmitButton>
                    ))}
                  </form>
                  {!isManual && <p className="mt-1.5 text-[11px] text-slate-500">Status setat de sistem.</p>}
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    Igienizare: <span className="font-medium">{lastClean ? timeAgo(lastClean, now) : '—'}</span>
                    {cleanOverdue && <span className="ml-1 text-amber-600">· întârziată</span>}
                  </div>
                  <form action={markCleanedNow}>
                    <SubmitButton pendingText="..." className={`${btn.secondary} text-xs`}>
                      Marchează
                    </SubmitButton>
                  </form>
                </div>
              </div>
            </Card>

            {/* Telemetrie compactă */}
            <Card className="dark:border-slate-800 dark:bg-slate-900">
              <CardHeader title="Telemetrie" hint={timeAgo(lastHb, now)} />
              <div className="flex items-center gap-4 p-4">
                <TankGauge level={device.currentLevelL} capacity={device.tankCapacityL} className="h-16 w-12 shrink-0" />
                <div className="grid flex-1 grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-[11px] text-slate-500">Ușă</p>
                    <p className="font-medium">{device.doorOpen ? 'Deschisă' : 'Închisă'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Temp 24h</p>
                    <Sparkline points={tempPoints} label="Temperatură" />
                  </div>
                </div>
              </div>
            </Card>

            {isOwner && sold30d && (
              <Card className="dark:border-slate-800 dark:bg-slate-900">
                <CardHeader title="Vânzări 30 zile" />
                <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center dark:divide-slate-800 dark:border-slate-800">
                  <div className="p-3">
                    <p className="text-[11px] text-slate-500">Încasări</p>
                    <p className="mt-0.5 text-sm font-semibold">{ron.format(Number(sold30d._sum.amountPaid ?? 0))}</p>
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] text-slate-500">Litri</p>
                    <p className="mt-0.5 text-sm font-semibold">{fmtNum(sold30d._sum.litersDispensed ?? 0)} L</p>
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] text-slate-500">Nr.</p>
                    <p className="mt-0.5 text-sm font-semibold">{sold30d._count}</p>
                  </div>
                </div>
                {recentSales.length > 0 && (
                  <div className="max-h-48 overflow-auto">
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recentSales.map((s) => (
                          <tr key={String(s.id)}>
                            <td className="px-4 py-1.5 text-slate-500">{fmtDateTime(s.soldAt)}</td>
                            <td className="px-2 py-1.5 text-right">{fmtNum(s.litersDispensed)} L</td>
                            <td className="px-4 py-1.5 text-right font-medium">{ron.format(Number(s.amountPaid))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            <div id="alerte">
              <Card className="dark:border-slate-800 dark:bg-slate-900">
                <CardHeader title={`Alerte (${alerts.length})`} />
                <AlertList alerts={alerts} now={now} />
              </Card>
            </div>
          </div>

          {/* Lateral */}
          <div className="space-y-4">
            <Card className="dark:border-slate-800 dark:bg-slate-900">
              <CardHeader title="Detalii" />
              <Dl rows={detailRows} />
            </Card>

            {isOwner && (
              <>
                <Card className="dark:border-slate-800 dark:bg-slate-900">
                  <CardHeader title="Setări publice" />
                  <div className="p-4">
                    <DeviceSettingsForm
                      deviceId={device.id}
                      defaults={{
                        publicName: device.publicName,
                        city: device.city ?? null,
                        address: device.address ?? null,
                        milkPricePerLiter: device.milkPricePerLiter ? Number(device.milkPricePerLiter) : null,
                        isPublicOnMap: Boolean(device.isPublicOnMap),
                      }}
                    />
                  </div>
                </Card>

                <Card className="dark:border-slate-800 dark:bg-slate-900">
                  <CardHeader title="Parametri" />
                  <form action={updateTechnicalConfig} className="space-y-3 p-4">
                    {isAdmin && (
                      <select name="organizationId" defaultValue={device.organizationId ?? ''} className={inputCls}>
                        <option value="">— Nealocat —</option>
                        {organizations.map((o) => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                    )}
                    <input name="tankCapacityL" type="number" step="10" min="10" max="10000" required defaultValue={device.tankCapacityL} placeholder="Capacitate L" className={inputCls} />
                    <div className="grid grid-cols-2 gap-2">
                      <input name="latitude" type="number" step="any" defaultValue={device.latitude ?? ''} placeholder="Lat" className={inputCls} />
                      <input name="longitude" type="number" step="any" defaultValue={device.longitude ?? ''} placeholder="Lng" className={inputCls} />
                    </div>
                    <SubmitButton pendingText="..." className={`${btn.primary} w-full text-xs`}>
                      Salvează
                    </SubmitButton>
                  </form>
                </Card>

                {canRotateKey && (
                  <Card className="dark:border-slate-800 dark:bg-slate-900">
                    <CardHeader title="Cheie API" />
                    <div className="p-4">
                      <RotateKeyPanel deviceId={device.id} />
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}