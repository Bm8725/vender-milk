/***
 * Detaliu automat (ex: src/app/(cont)/cont/automate/[id]/page.tsx)
 *
 * Vizibilitate pe roluri:
 * - ORG_OPERATOR : telemetrie, status, igienizare, alerte, detalii de bază. Fără date financiare.
 * - ORG_OWNER    : tot ce are operatorul + vânzări, preț/afișare publică, parametri tehnici.
 * - SUPER_ADMIN  : tot ce are proprietarul + control master, alocare fermă, cheie API, detalii interne.
 *
 * Logica de stare (de la cea mai puternică la cea mai slabă):
 *   1. Oprit (platformă > fermă > automat)  -> automatul nu funcționează, indiferent de status
 *   2. Fără semnal (heartbeat vechi)
 *   3. Statusul setat: ONLINE / MAINTENANCE / OUT_OF_STOCK (manual) sau ALERT / OFFLINE (sistem)
 * Oprirea master NU modifică statusul: la repornire automatul revine la statusul de dinainte.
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

/* ---------- Constante ---------- */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// Fără heartbeat de mai mult de atât = considerăm automatul fără semnal
const STALE_HEARTBEAT_MS = 15 * 60 * 1000;
// Peste acest interval de la ultima igienizare afișăm avertisment (ajustează după norme)
const CLEAN_WARN_MS = DAY;
// Praguri orientative pentru culoarea temperaturii (doar vizual)
const TEMP_WARN_C = 4;
const TEMP_BAD_C = 6;

// Statusuri pe care un utilizator le poate seta manual (ALERT/OFFLINE le setează doar sistemul)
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

/* ---------- Oprire pe 3 niveluri: platformă > fermă > automat ---------- */

type StopReason = 'platform' | 'farm' | 'device' | null;

const STOP_TEXT: Record<Exclude<StopReason, null>, string> = {
  platform: 'Platforma este oprită de administrator',
  farm: 'Ferma este suspendată de administrator',
  device: 'Automat oprit de administrator',
};

const STOP_FIX: Record<Exclude<StopReason, null>, string> = {
  platform: 'Pornește platforma din Setări platformă.',
  farm: 'Reactivează ferma din Ferme și utilizatori.',
  device: 'Îl poți porni din Control master, mai jos.',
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

/* ---------- Acces (refolosit și în acțiunile de server) ---------- */

type AppUser = { role: string; organizationId: string | null };

function canAccess(user: AppUser, device: { organizationId: string | null }) {
  if (user.role === 'SUPER_ADMIN') return true;
  // Atenție: utilizatorul trebuie să aibă fermă. Altfel null === null ar da acces la automate nealocate.
  return user.organizationId !== null && device.organizationId === user.organizationId;
}

/**
 * Acțiunile de server sunt endpoint-uri publice, deci re-verificăm sesiunea și drepturile în fiecare.
 * need = 'operate' (operator+), 'manage' (proprietar/admin) sau 'admin' (doar Super Admin).
 */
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

/** Număr în interval; undefined = valoare invalidă (câmpul nu se modifică). null = câmp golit. */
function parseCoord(raw: FormDataEntryValue | null, limit: number): number | null | undefined {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : undefined;
}

/* ---------- Componente locale de prezentare ---------- */

type Tone = 'default' | 'good' | 'warn' | 'bad';

const TONE_TEXT: Record<Tone, string> = {
  default: 'text-slate-900',
  good: 'text-emerald-600',
  warn: 'text-amber-600',
  bad: 'text-red-600',
};

const TONE_BOX: Record<Tone, string> = {
  default: 'border-slate-200 bg-slate-50',
  good: 'border-emerald-200 bg-emerald-50',
  warn: 'border-amber-200 bg-amber-50',
  bad: 'border-red-200 bg-red-50',
};

const TONE_DOT: Record<Tone, string> = {
  default: 'bg-slate-400',
  good: 'bg-emerald-500',
  warn: 'bg-amber-500',
  bad: 'bg-red-500',
};

function Kpi({ label, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="truncate text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1.5 truncate text-2xl font-semibold tracking-tight ${TONE_TEXT[tone]}`}>{value}</p>
      {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-100">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-sm">
          <dt className="shrink-0 text-slate-500">{k}</dt>
          <dd className="min-w-0 truncate text-right font-medium text-slate-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-3 px-5 py-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Sparkline({ points, label }: { points: number[]; label: string }) {
  if (points.length < 2) {
    return <p className="text-sm text-slate-400">Date insuficiente pentru grafic.</p>;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 300;
  const h = 64;
  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 4 - ((v - min) / span) * (h - 8);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label} className="h-16 w-full text-blue-600">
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
  // Cheia API a automatului: doar Super Admin (el configurează firmware-ul automatului)
  const canRotateKey = isAdmin;
  const backHref = isAdmin ? '/admin' : '/cont';

  // 1) Mai întâi automatul + verificarea accesului, apoi restul datelor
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
      ? db.saleLog.findMany({ where: { deviceId: id }, orderBy: { soldAt: 'desc' }, take: 8 })
      : Promise.resolve([]),
  ]);

  /* ---------- Acțiuni de server ---------- */

  // Operator+: schimbare status. Cât timp automatul e oprit, doar Super Admin poate programa un status
  // (se aplică la repornire, pentru că oprirea master nu atinge statusul).
  async function setDeviceStatus(formData: FormData) {
    'use server';
    const { stopped: stoppedNow, isAdmin: admin, device: current } = await requireAccess(id, 'operate');
    if (stoppedNow && !admin) return;
    const status = formData.get('status') as ManualStatus;
    if (!MANUAL_STATUSES.includes(status) || current.status === status) return;
    await db.device.update({ where: { id }, data: { status } });
    refresh(id);
  }

  // Operator+: igienizare DSV. Scoate din mentenanță doar dacă era în mentenanță și automatul nu e oprit.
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

  // Doar Super Admin: oprire / pornire generală (master) a automatului. Nu modifică statusul.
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

  // Proprietar/Admin: capacitate, GPS, (admin) alocare fermă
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

  /* ---------- Date derivate pentru afișare ---------- */

  const pct =
    device.currentLevelL != null && device.tankCapacityL > 0
      ? Math.round((device.currentLevelL / device.tankCapacityL) * 100)
      : null;
  const lastHb = device.lastHeartbeatAt ? device.lastHeartbeatAt.toISOString() : null;
  const lastClean = device.lastCleaningAt ? device.lastCleaningAt.toISOString() : null;
  const noSignal = !device.lastHeartbeatAt || now - device.lastHeartbeatAt.getTime() > STALE_HEARTBEAT_MS;
  const cleanOverdue = !device.lastCleaningAt || now - device.lastCleaningAt.getTime() > CLEAN_WARN_MS;

  const temp = device.currentTempC;
  const tempTone: Tone = temp == null ? 'default' : temp > TEMP_BAD_C ? 'bad' : temp > TEMP_WARN_C ? 'warn' : 'good';

  // Maxim ~120 de puncte pentru grafic
  const step = Math.max(1, Math.ceil(telemetry.length / 120));
  const tempPoints = telemetry.filter((_, i) => i % step === 0).map((t) => Math.round(t.tempC * 10) / 10);
  const tempMin = tempPoints.length ? Math.min(...tempPoints) : null;
  const tempMax = tempPoints.length ? Math.max(...tempPoints) : null;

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

  /* Starea efectivă: ce vede toată lumea (pill, KPI, card de control) */
  const effectiveStatus = (stopped ? 'OFFLINE' : device.status) as typeof device.status;

  const state: { title: string; desc: string; tone: Tone } = stopped
    ? { title: 'Oprit', desc: STOP_TEXT[stopped], tone: 'bad' }
    : device.status === 'ALERT'
      ? { title: 'Alertă activă', desc: 'Sistemul a detectat o eroare. Verifică și rezolvă alertele.', tone: 'bad' }
      : device.status === 'OFFLINE'
        ? { title: 'Offline', desc: `Fără conexiune. Ultimul semnal: ${timeAgo(lastHb, now)}.`, tone: 'bad' }
        : device.status === 'MAINTENANCE'
          ? { title: 'În mentenanță', desc: 'Automatul nu vinde lapte cât timp e în mentenanță.', tone: 'warn' }
          : device.status === 'OUT_OF_STOCK'
            ? { title: 'Stoc epuizat', desc: 'Automatul nu vinde până la reumplere.', tone: 'warn' }
            : noSignal
              ? { title: 'Fără semnal', desc: `Setat online, dar nu a mai trimis date. Ultimul semnal: ${timeAgo(lastHb, now)}.`, tone: 'warn' }
              : { title: 'Funcționează', desc: 'Automatul este online și vinde lapte.', tone: 'good' };

  const detailRows: [string, ReactNode][] = [
    ['Număr de serie', <span key="sn" className="font-mono text-[13px]">{device.serialNumber}</span>],
    ['Firmware', device.firmwareVersion],
    ['Fermă', device.organization?.name ?? 'Nealocat'],
    ['Locație', location],
    ['Capacitate tanc', `${fmtNum(device.tankCapacityL)} L`],
    ['Preț pe litru', device.milkPricePerLiter ? `${fmtNum(Number(device.milkPricePerLiter))} RON` : '—'],
    ['Vizibil pe hartă', device.isPublicOnMap ? 'Da' : 'Nu'],
    ...(isAdmin
      ? ([
          ['Terminal Viva', device.vivaTerminalId ?? '—'],
          ['Înregistrat la', device.createdAt.toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest' })],
          ['ID intern', <span key="id" className="font-mono text-xs">{device.id.slice(0, 8)}</span>],
        ] as [string, ReactNode][])
      : []),
  ];

  // Butoanele de status: blocate pentru non-admin cât timp automatul e oprit
  const locked = !!stopped && !isAdmin;
  const isManual = (MANUAL_STATUSES as readonly string[]).includes(device.status);

  const statusBtn = (value: ManualStatus, label: string) => (
    <SubmitButton
      name="status"
      value={value}
      pressed={device.status === value}
      disabled={locked}
      pendingText="Se aplică..."
      className={`${device.status === value ? btn.primary : btn.secondary} w-full justify-center`}
    >
      {label}
    </SubmitButton>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex justify-end">
          <AutoRefresh seconds={15} />
        </div>

        <PageHeader
          back={{ href: backHref, label: isAdmin ? 'Înapoi la administrare' : 'Înapoi la fermă' }}
          title={device.publicName}
          subtitle={`${device.serialNumber} · Firmware ${device.firmwareVersion} · ${device.organization?.name ?? 'Nealocat'}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">
                {ROLE_LABEL[dbUser.role] ?? dbUser.role}
              </span>
              <StatusPill status={effectiveStatus} />
            </div>
          }
        />

        {openAlerts > 0 && (
          <a
            href="#alerte"
            className={
              'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition active:scale-[0.99] ' +
              (hasCritical
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-amber-200 bg-amber-50 text-amber-800')
            }
          >
            <span>
              {openAlerts} {openAlerts === 1 ? 'alertă nerezolvată' : 'alerte nerezolvate'} pe acest automat
            </span>
            <span className="shrink-0 underline underline-offset-2">Vezi alertele</span>
          </a>
        )}

        {/* Indicatori principali */}
        <section aria-label="Indicatori principali" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Temperatură" value={temp != null ? `${fmtNum(temp)} °C` : '—'} tone={tempTone} hint="în tanc" />
          <Kpi
            label="Nivel lapte"
            value={pct != null ? `${pct}%` : '—'}
            hint={device.currentLevelL != null ? `${Math.round(device.currentLevelL)} / ${fmtNum(device.tankCapacityL)} L` : undefined}
            tone={pct != null && pct < 15 ? 'warn' : 'default'}
          />
          <Kpi
            label="Conexiune"
            value={stopped ? 'Oprit' : noSignal ? 'Fără semnal' : 'Conectat'}
            tone={stopped ? 'bad' : noSignal ? 'bad' : 'good'}
            hint={stopped ? STOP_TEXT[stopped] : `Ultimul semnal: ${timeAgo(lastHb, now)}`}
          />
          <Kpi
            label="Vândut în 24h"
            value={`${fmtNum(liters24h)} L`}
            hint={isOwner ? `${ron.format(revenue24h)} · ${sold24h._count} vânzări` : `${sold24h._count} vânzări`}
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ===== Coloana principală ===== */}
          <div className="min-w-0 space-y-6 lg:col-span-2">
            {/* Control automat: starea + oprire master + mod de funcționare + igienizare */}
            <Card>
              <CardHeader title="Control automat" hint="Modificările ajung la automat la următorul semnal" />
              <div className="divide-y divide-slate-100">
                {/* 1. Starea curentă */}
                <div className="px-5 py-4">
                  <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${TONE_BOX[state.tone]}`}>
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${TONE_DOT[state.tone]}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${TONE_TEXT[state.tone]}`}>{state.title}</p>
                      <p className="mt-0.5 text-sm text-slate-700">{state.desc}</p>
                      {stopped && (
                        <p className="mt-1 text-xs text-slate-600">
                          {isAdmin ? STOP_FIX[stopped] : 'Statusul nu poate fi schimbat până când administratorul repornește automatul.'}
                          {stopped === 'device' && device.masterChangedAt ? ` Oprit la ${fmtDateTime(device.masterChangedAt)}.` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Control master (doar Super Admin) */}
                {isAdmin && (
                  <Block
                    title="Control master"
                    hint="Oprirea blochează automatul pentru toți, inclusiv pentru client. Statusul de mai jos nu se pierde: la pornire automatul revine la el."
                  >
                    {device.masterEnabled ? (
                      <details className="relative">
                        <summary className="inline-flex w-full cursor-pointer list-none items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition duration-150 hover:bg-red-100 active:scale-[0.97] sm:w-auto [&::-webkit-details-marker]:hidden">
                          Oprește automatul
                        </summary>
                        <form
                          action={setMasterEnabled}
                          className="mt-3 space-y-3 rounded-xl border border-red-200 bg-white p-4 sm:absolute sm:left-0 sm:z-10 sm:w-80 sm:shadow-lg"
                        >
                          <p className="text-sm text-slate-700">
                            Automatul primește comanda de oprire la următorul semnal. Clientul nu îl poate porni din nou, doar tu.
                          </p>
                          <input type="hidden" name="enabled" value="false" />
                          <SubmitButton
                            pendingText="Se oprește..."
                            className="w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                          >
                            Confirmă oprirea
                          </SubmitButton>
                        </form>
                      </details>
                    ) : (
                      <form action={setMasterEnabled}>
                        <input type="hidden" name="enabled" value="true" />
                        <SubmitButton pendingText="Se pornește..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                          Pornește automatul
                        </SubmitButton>
                      </form>
                    )}
                    {device.masterEnabled && stopped && stopped !== 'device' && (
                      <p className="text-xs text-slate-500">
                        Automatul e deja oprit la nivel de {stopped === 'platform' ? 'platformă' : 'fermă'}. Controlul master propriu rămâne pornit.
                      </p>
                    )}
                  </Block>
                )}

                {/* 3. Mod de funcționare */}
                <Block
                  title="Mod de funcționare"
                  hint={
                    locked
                      ? 'Blocat cât timp automatul este oprit de administrator.'
                      : stopped
                        ? 'Automatul e oprit: statusul ales se aplică la repornire.'
                        : undefined
                  }
                >
                  <form action={setDeviceStatus} className="grid gap-2 sm:grid-cols-3">
                    {statusBtn('ONLINE', 'Online (activ)')}
                    {statusBtn('MAINTENANCE', 'Mentenanță / service')}
                    {statusBtn('OUT_OF_STOCK', 'Stoc epuizat')}
                  </form>
                  {!isManual && (
                    <p className="text-xs text-slate-500">
                      Statusul actual ({STATUS_LABEL[device.status] ?? device.status}) este setat de sistem. Alege un mod de mai sus ca să îl înlocuiești.
                    </p>
                  )}
                </Block>

                {/* 4. Igienizare */}
                <Block title="Igienizare DSV">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-slate-900">
                        Ultima igienizare:{' '}
                        <span className="font-semibold">{lastClean ? timeAgo(lastClean, now) : 'neînregistrată'}</span>
                      </p>
                      {cleanOverdue && (
                        <p className="mt-0.5 text-xs font-medium text-amber-700">
                          {lastClean ? 'A trecut mai mult de 24 de ore de la ultima igienizare.' : 'Nu există nicio igienizare înregistrată.'}
                        </p>
                      )}
                    </div>
                    <form action={markCleanedNow} className="sm:shrink-0">
                      <SubmitButton pendingText="Se salvează..." className={`${btn.secondary} w-full justify-center sm:w-auto`}>
                        {device.status === 'MAINTENANCE' && !stopped ? 'Marchează igienizat și repune online' : 'Marchează igienizat acum'}
                      </SubmitButton>
                    </form>
                  </div>
                </Block>
              </div>
            </Card>

            <Card>
              <CardHeader title="Telemetrie live" hint={`Ultimul semnal: ${timeAgo(lastHb, now)}`} />
              <div className="space-y-5 p-5">
                <div className="flex items-center gap-5">
                  <TankGauge level={device.currentLevelL} capacity={device.tankCapacityL} className="h-24 w-16 shrink-0" />
                  <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <dt className="text-xs text-slate-500">Ușă</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-900">{device.doorOpen ? 'Deschisă' : 'Închisă'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Igienizare DSV</dt>
                      <dd className={`mt-1 text-sm font-semibold ${cleanOverdue ? 'text-amber-600' : 'text-slate-900'}`}>
                        {lastClean ? timeAgo(lastClean, now) : 'Neînregistrată'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <p className="text-xs font-medium text-slate-700">Temperatură, ultimele 24 de ore</p>
                    {tempMin != null && tempMax != null && (
                      <p className="text-xs text-slate-500">
                        min {fmtNum(tempMin)} °C · max {fmtNum(tempMax)} °C
                      </p>
                    )}
                  </div>
                  <Sparkline points={tempPoints} label="Evoluția temperaturii în ultimele 24 de ore" />
                </div>
              </div>
            </Card>

            {isOwner && sold30d && (
              <Card>
                <CardHeader title="Vânzări" hint="Ultimele 30 de zile" />
                <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
                  <div className="p-4 sm:px-5">
                    <p className="text-xs text-slate-500">Încasări</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900 sm:text-xl">
                      {ron.format(Number(sold30d._sum.amountPaid ?? 0))}
                    </p>
                  </div>
                  <div className="p-4 sm:px-5">
                    <p className="text-xs text-slate-500">Litri</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900 sm:text-xl">
                      {fmtNum(sold30d._sum.litersDispensed ?? 0)} L
                    </p>
                  </div>
                  <div className="p-4 sm:px-5">
                    <p className="text-xs text-slate-500">Tranzacții</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900 sm:text-xl">{sold30d._count}</p>
                  </div>
                </div>

                {recentSales.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">Nicio vânzare înregistrată încă.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[420px] text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                          <th className="px-5 py-2.5 font-medium">Data</th>
                          <th className="px-3 py-2.5 text-right font-medium">Litri</th>
                          <th className="px-3 py-2.5 font-medium">Plată</th>
                          <th className="px-5 py-2.5 text-right font-medium">Sumă</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {recentSales.map((s) => (
                          <tr key={String(s.id)}>
                            <td className="whitespace-nowrap px-5 py-2.5 text-slate-600">{fmtDateTime(s.soldAt)}</td>
                            <td className="px-3 py-2.5 text-right text-slate-900">{fmtNum(s.litersDispensed)}</td>
                            <td className="px-3 py-2.5 text-slate-600">{PAYMENT_LABEL[s.paymentMethod] ?? s.paymentMethod}</td>
                            <td className="whitespace-nowrap px-5 py-2.5 text-right font-medium text-slate-900">
                              {ron.format(Number(s.amountPaid))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            <div id="alerte" className="scroll-mt-20">
              <Card>
                <CardHeader title={`Istoric alerte (${alerts.length})`} />
                <AlertList alerts={alerts} now={now} />
              </Card>
            </div>
          </div>

          {/* ===== Coloana laterală ===== */}
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader title="Detalii automat" />
              <Dl rows={detailRows} />
            </Card>

            {isOwner && (
              <>
                <Card>
                  <CardHeader title="Preț și afișare publică" />
                  <div className="p-5">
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

                <Card>
                  <CardHeader title="Parametri tehnici și GPS" />
                  <form action={updateTechnicalConfig} className="space-y-4 p-5">
                    {isAdmin && (
                      <Field label="Fermă alocată">
                        <select name="organizationId" defaultValue={device.organizationId ?? ''} className={inputCls}>
                          <option value="">— Nealocat —</option>
                          {organizations.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                    )}
                    <Field label="Capacitate tanc (litri)">
                      <input
                        name="tankCapacityL"
                        type="number"
                        step="10"
                        min="10"
                        max="10000"
                        required
                        defaultValue={device.tankCapacityL}
                        className={inputCls}
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Latitudine">
                        <input
                          name="latitude"
                          type="number"
                          step="any"
                          min="-90"
                          max="90"
                          defaultValue={device.latitude ?? ''}
                          placeholder="44.925"
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Longitudine">
                        <input
                          name="longitude"
                          type="number"
                          step="any"
                          min="-180"
                          max="180"
                          defaultValue={device.longitude ?? ''}
                          placeholder="25.456"
                          className={inputCls}
                        />
                      </Field>
                    </div>
                    <SubmitButton pendingText="Se salvează..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                      Salvează parametrii
                    </SubmitButton>
                  </form>
                </Card>

                {/* Cheia API o generează/rotește doar Super Admin; clientul nu o vede */}
                {canRotateKey && (
                  <Card>
                    <CardHeader title="Securitate și cheie API" />
                    <div className="p-5">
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