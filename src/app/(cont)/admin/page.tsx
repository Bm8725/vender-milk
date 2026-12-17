/***
 * src/app/(cont)/admin/page.tsx
 *
 * O singură pagină, cu 3 secțiuni (prin ?tab=):
 *   /admin              -> Prezentare
 *   /admin?tab=ferme    -> Ferme și utilizatori
 *   /admin?tab=setari   -> Setări platformă
 *
 * Responsive: sidebar fix pe desktop, meniu lateral (drawer, doar CSS) pe mobil.
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { UserRole } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { DIcon, type DIconName } from '@/components/dashboard/icons';
import { Card, CardHeader, btn, inputCls } from '@/components/dashboard/ui';
import LogoutButton from '../cont/LogoutButton';
import type { OrgOverview } from '@/modules/dashboard/types';
import LiveNotifications from '@/components/dashboard/LiveNotifications';

/* ---------- Tipuri și constante ---------- */

type Tab = 'prezentare' | 'ferme' | 'setari';

type NavItem = {
  href: string;
  label: string;
  icon: DIconName;
  tab?: Tab;
  badge?: number;
  tone?: 'red' | 'blue';
  soon?: boolean;
};

type StopReason = 'platform' | 'farm' | 'device';

const STOP_LABEL: Record<StopReason, string> = {
  platform: 'Platformă oprită',
  farm: 'Fermă suspendată',
  device: 'Oprit de administrator',
};

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORG_OWNER: 'Proprietar',
  ORG_OPERATOR: 'Operator',
};

const APPROVAL: Record<string, [string, string]> = {
  APPROVED: ['Activ', 'border-emerald-200 bg-emerald-50 text-emerald-700'],
  PENDING: ['În așteptare', 'border-amber-200 bg-amber-50 text-amber-700'],
  REJECTED: ['Respins', 'border-red-200 bg-red-50 text-red-700'],
};

const fmtDate = (d: Date) => d.toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest' });
const fmtDateTime = (d: Date) =>
  d.toLocaleString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const fmtBadge = (n: number) => (n > 99 ? '99+' : String(n));

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

/** Motivul pentru care un automat e oprit (platformă > fermă > automat), sau null dacă funcționează */
function stopReasonOf(
  d: { masterEnabled: boolean },
  org: { isSuspended: boolean } | null | undefined,
  platformStopped: boolean,
): StopReason | null {
  if (platformStopped) return 'platform';
  if (org?.isSuspended) return 'farm';
  if (!d.masterEnabled) return 'device';
  return null;
}

/* ---------- Acces ---------- */

/** Acțiunile de server sunt endpoint-uri publice: re-verificăm Super Admin în fiecare. */
async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');
  const user = await db.user.findUnique({
    where: { email: session.user.email },
    include: { organization: true },
  });
  if (!user) redirect('/login');
  if (user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}

/* ---------- Acțiuni de server ---------- */

async function approveUser(formData: FormData) {
  'use server';
  const admin = await requireSuperAdmin();
  const userId = String(formData.get('userId') ?? '');
  if (!userId || userId === admin.id) return; // nu te poți aproba singur
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target || target.approvalStatus !== 'PENDING') return;
  await db.user.update({
    where: { id: userId },
    data: {
      approvalStatus: 'APPROVED',
      role: target.requestedRole ?? target.role,
      approvedById: admin.id,
      approvedAt: new Date(),
    },
  });
  revalidatePath('/admin');
}

async function rejectUser(formData: FormData) {
  'use server';
  const admin = await requireSuperAdmin();
  const userId = String(formData.get('userId') ?? '');
  if (!userId || userId === admin.id) return;
  await db.user.updateMany({
    where: { id: userId, approvalStatus: 'PENDING' },
    data: { approvalStatus: 'REJECTED', approvedById: admin.id, approvedAt: new Date() },
  });
  revalidatePath('/admin');
}

// Suspendă / reactivează o fermă fără să atingă setările individuale ale automatelor
async function setFarmSuspended(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const orgId = String(formData.get('orgId') ?? '');
  const suspended = formData.get('suspended') === 'true';
  if (!orgId) return;
  await db.organization.updateMany({
    where: { id: orgId },
    data: { isSuspended: suspended, suspendedAt: suspended ? new Date() : null },
  });
  revalidatePath('/', 'layout');
}

// Oprire / pornire generală. Nu modifică starea fermelor sau a automatelor individuale.
async function setPlatformStopped(formData: FormData) {
  'use server';
  const admin = await requireSuperAdmin();
  const stopped = formData.get('stopped') === 'true';
  await db.platformSetting.upsert({
    where: { id: 'global' },
    update: { allDevicesStopped: stopped, updatedById: admin.id },
    create: { id: 'global', allDevicesStopped: stopped, updatedById: admin.id },
  });
  revalidatePath('/', 'layout');
}

/** Șterge un utilizator (cu confirmare dublă pe frontend). Nu te poți șterge pe tine. */
async function deleteUser(formData: FormData) {
  'use server';
  const admin = await requireSuperAdmin();
  const userId = String(formData.get('userId') ?? '');
  const confirmText = String(formData.get('confirmText') ?? '').trim();
  if (!userId || userId === admin.id) return;

  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return;

  // Confirmare dublă: trebuie să tipărească exact email-ul sau "ȘTERGE"
  if (confirmText !== target.email && confirmText !== 'ȘTERGE') return;

  // Nu șterge ultimul Super Admin
  if (target.role === 'SUPER_ADMIN') {
    const superCount = await db.user.count({ where: { role: 'SUPER_ADMIN' } });
    if (superCount <= 1) return;
  }

  await db.user.delete({ where: { id: userId } });
  revalidatePath('/admin');
}

/** Șterge o fermă (organizație). Confirmare dublă. */
async function deleteOrganization(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const orgId = String(formData.get('orgId') ?? '');
  const confirmText = String(formData.get('confirmText') ?? '').trim();
  if (!orgId) return;

  const org = await db.organization.findUnique({
    where: { id: orgId },
    include: { _count: { select: { users: true, devices: true } } },
  });
  if (!org) return;

  // Confirmare dublă: tipărește numele fermei sau "ȘTERGE"
  if (confirmText !== org.name && confirmText !== 'ȘTERGE') return;

  // Opțional: refuză dacă are automate (sau forțează – aici permitem, cu avertisment pe UI)
  // Dacă vrei să blochezi: if (org._count.devices > 0) return;

  // Șterge utilizatorii asociați (sau mută-i – aici ștergem pentru simplitate)
  await db.user.deleteMany({ where: { organizationId: orgId } });
  await db.organization.delete({ where: { id: orgId } });

  revalidatePath('/admin');
  revalidatePath('/', 'layout');
}

/* ---------- Secțiunea: Prezentare ---------- */

async function renderPrezentare(firstName: string, orgName: string, role: UserRole, platformStopped: boolean) {
  const [rawDevices, rawAlerts, rawSales] = await Promise.all([
    db.device.findMany({
      include: { organization: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.deviceAlert.findMany({
      where: { isResolved: false },
      include: { device: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.saleLog.findMany({
      take: 2000,
    }),
  ]);

  const now = Date.now();
  const since14Days = now - 14 * 24 * 60 * 60 * 1000;

  const dailyMap = new Map<string, { date: string; revenue: number; liters: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, revenue: 0, liters: 0 });
  }

  let recentSalesCount = 0;

  for (const s of rawSales as any[]) {
    const rawDate = s.soldAt ?? s.recordedAt ?? s.timestamp ?? s.createdAt;
    if (!rawDate) continue;

    const saleTime = new Date(rawDate).getTime();
    if (saleTime < since14Days) continue;

    recentSalesCount++;
    const key = new Date(rawDate).toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    if (entry) {
      entry.revenue += Number(s.amount ?? s.amountPaid ?? s.totalAmount ?? s.price ?? 0);
      entry.liters += Number(s.liters ?? s.litersDispensed ?? s.volumeL ?? s.quantityL ?? 0);
    }
  }

  const byDay = Array.from(dailyMap.values());

  const devicesView = rawDevices.map((d) => {
    const reason = stopReasonOf(d, d.organization, platformStopped);
    return { d, reason };
  });
  const stoppedDevices = devicesView.filter((x) => x.reason !== null);

  const overviewData: OrgOverview = {
    devices: devicesView.map(({ d, reason }) => ({
      id: d.id,
      publicName: d.publicName,
      serialNumber: d.serialNumber,
      city: d.city ?? null,
      status: reason ? 'OFFLINE' : d.status,
      stopped: reason !== null,
      stopReason: reason,
      currentTempC: d.currentTempC ?? null,
      currentLevelL: d.currentLevelL ?? null,
      tankCapacityL: d.tankCapacityL ?? 200,
      lastHeartbeatAt: d.lastHeartbeatAt ?? null,
      lastCleaningAt: d.lastCleaningAt ?? null,
      doorOpen: d.doorOpen ?? false,
    })),
    alerts: rawAlerts.map((a) => ({
      id: a.id,
      deviceId: a.deviceId,
      deviceName: a.device?.publicName ?? 'Automat',
      message: a.message,
      severity: a.severity,
      isResolved: a.isResolved,
      createdAt: a.createdAt,
      resolvedAt: a.resolvedAt ?? null,
    })),
    sales: {
      totalRevenue: byDay.reduce((acc, x) => acc + x.revenue, 0),
      totalLiters: byDay.reduce((acc, x) => acc + x.liters, 0),
      count: recentSalesCount,
      byDay,
    },
  } as unknown as OrgOverview;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <AutoRefresh seconds={15} />
      </div>

      {stoppedDevices.length > 0 && (
        <div className="mb-6">
          <Card>
            <CardHeader
              title={`Automate oprite (${stoppedDevices.length})`}
              hint="Nu funcționează, indiferent de statusul setat"
            />
            <ul className="divide-y divide-slate-100">
              {stoppedDevices.slice(0, 8).map(({ d, reason }) => (
                <li key={d.id}>
                  <Link
                    href={`/admin/automate/${d.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{d.publicName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {[d.city, d.organization?.name].filter(Boolean).join(' · ') || d.serialNumber}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-xs text-slate-500 sm:inline">
                        {reason ? STOP_LABEL[reason] : ''}
                      </span>
                      <Chip className="border-red-200 bg-red-50 text-red-700">Oprit</Chip>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {stoppedDevices.length > 8 && (
              <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                și încă {stoppedDevices.length - 8} automate oprite. Vezi lista completă la{' '}
                <Link href="/admin/automate" className="font-medium underline underline-offset-2">
                  Automate
                </Link>
                .
              </p>
            )}
          </Card>
        </div>
      )}

      <OrgOverviewView firstName={firstName} orgName={orgName} role={role} data={overviewData} now={now} />
    </>
  );
}

/* ---------- Secțiunea: Ferme și utilizatori ---------- */

async function renderFerme(q: string, platformStopped: boolean) {
  const [orgs, users, pending] = await Promise.all([
    db.organization.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { cui: { contains: q, mode: 'insensitive' } },
              { billingEmail: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { name: 'asc' },
      take: 100,
      include: {
        _count: { select: { users: true, devices: true } },
        devices: { select: { status: true, masterEnabled: true } },
      },
    }),
    db.user.findMany({
      where: q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { fullName: { contains: q, mode: 'insensitive' } },
              { organization: { name: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { organization: { select: { name: true } } },
    }),
    db.user.findMany({
      where: { approvalStatus: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      include: { organization: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ferme și utilizatori</h1>
          <p className="mt-1 text-sm text-slate-500">
            {orgs.length} ferme · {users.length} utilizatori afișați
          </p>
        </div>
        <form method="get" className="flex gap-2 sm:w-96">
          <input type="hidden" name="tab" value="ferme" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Caută fermă sau utilizator"
            aria-label="Caută fermă sau utilizator"
            className={inputCls}
          />
          <button type="submit" className={btn.secondary}>
            Caută
          </button>
        </form>
      </div>

      {pending.length > 0 && (
        <Card>
          <CardHeader title={`Cereri în așteptare (${pending.length})`} hint="Aprobarea setează rolul cerut" />
          <ul className="divide-y divide-slate-100">
            {pending.map((u) => (
              <li key={u.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{u.fullName ?? u.email}</p>
                  <p className="truncate text-xs text-slate-500">
                    {u.email}
                    {u.organization?.name ? ` · ${u.organization.name}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Cere rolul: <span className="font-semibold">{ROLE_LABEL[u.requestedRole ?? u.role] ?? u.role}</span>
                    {' · '}trimis la {fmtDate(u.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2 sm:shrink-0">
                  <form action={rejectUser} className="flex-1 sm:flex-none">
                    <input type="hidden" name="userId" value={u.id} />
                    <button type="submit" className={`${btn.secondary} w-full justify-center`}>
                      Respinge
                    </button>
                  </form>
                  <form action={approveUser} className="flex-1 sm:flex-none">
                    <input type="hidden" name="userId" value={u.id} />
                    <button type="submit" className={`${btn.primary} w-full justify-center`}>
                      Aprobă
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section aria-label="Ferme">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Ferme</h2>
        {orgs.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            {q ? 'Nicio fermă nu se potrivește căutării.' : 'Nu există ferme încă.'}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orgs.map((o) => {
              const isStopped = (d: { masterEnabled: boolean }) => platformStopped || o.isSuspended || !d.masterEnabled;
              const online = o.devices.filter((d) => !isStopped(d) && d.status === 'ONLINE').length;
              const stopped = o.devices.filter(isStopped).length;
              const stats: [string, number][] = [
                ['Automate', o._count.devices],
                ['Online', online],
                ['Oprite', stopped],
                ['Utilizatori', o._count.users],
              ];
              return (
                <div
                  key={o.id}
                  className={`flex flex-col rounded-2xl border bg-white p-5 ${o.isSuspended ? 'border-red-200' : 'border-slate-200'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-slate-900">{o.name}</h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {[o.cui ? `CUI ${o.cui}` : null, o.billingEmail].filter(Boolean).join(' · ') || 'Fără date de facturare'}
                      </p>
                    </div>
                    {o.isSuspended && <Chip className="border-red-200 bg-red-50 text-red-700">Suspendată</Chip>}
                  </div>

                  <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {stats.map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-slate-50 px-1 py-2">
                        <dd className="text-lg font-semibold text-slate-900">{value}</dd>
                        <dt className="truncate text-[11px] text-slate-500">{label}</dt>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    {o.isSuspended ? (
                      <form action={setFarmSuspended}>
                        <input type="hidden" name="orgId" value={o.id} />
                        <input type="hidden" name="suspended" value="false" />
                        <button type="submit" className={`${btn.primary} w-full justify-center`}>
                          Reactivează ferma
                        </button>
                      </form>
                    ) : (
                      <details>
                        <summary className="flex w-full cursor-pointer list-none items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 [&::-webkit-details-marker]:hidden">
                          Suspendă ferma
                        </summary>
                        <form action={setFarmSuspended} className="mt-3 space-y-3 rounded-xl border border-red-200 bg-red-50/50 p-3">
                          <p className="text-sm text-slate-700">
                            Toate automatele fermei se opresc. Setările individuale ale automatelor rămân neschimbate.
                          </p>
                          <input type="hidden" name="orgId" value={o.id} />
                          <input type="hidden" name="suspended" value="true" />
                          <button
                            type="submit"
                            className="w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                          >
                            Confirmă suspendarea
                          </button>
                        </form>
                      </details>
                    )}

                    {/* Ștergere fermă cu confirmare dublă */}
                    <details>
                      <summary className="flex w-full cursor-pointer list-none items-center justify-center rounded-xl border border-red-300 bg-red-100 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-200 [&::-webkit-details-marker]:hidden">
                        Șterge ferma
                      </summary>
                      <form action={deleteOrganization} className="mt-3 space-y-3 rounded-xl border border-red-300 bg-red-50 p-3">
                        <p className="text-sm text-red-800">
                          <strong>Atenție:</strong> ștergerea este ireversibilă. Vor fi șterși și utilizatorii asociați.
                          {o._count.devices > 0 && ' Ferma are automate – datele lor vor fi afectate.'}
                        </p>
                        <input type="hidden" name="orgId" value={o.id} />
                        <label className="block text-xs font-medium text-slate-700">
                          Tipărește numele fermei sau „ȘTERGE” pentru confirmare
                          <input
                            name="confirmText"
                            required
                            placeholder={o.name}
                            className={`${inputCls} mt-1`}
                          />
                        </label>
                        <button
                          type="submit"
                          className="w-full rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                        >
                          Confirmă ștergerea definitivă
                        </button>
                      </form>
                    </details>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {platformStopped && (
          <p className="mt-3 text-xs text-slate-500">
            Platforma este oprită general, deci toate automatele sunt oprite indiferent de starea fermelor.
          </p>
        )}
      </section>

      <Card>
        <CardHeader title="Utilizatori" />
        {users.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">{q ? 'Niciun utilizator nu se potrivește căutării.' : 'Nu există utilizatori.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5 font-medium">Utilizator</th>
                  <th className="px-3 py-2.5 font-medium">Rol</th>
                  <th className="px-3 py-2.5 font-medium">Fermă</th>
                  <th className="px-3 py-2.5 font-medium">Stare</th>
                  <th className="px-3 py-2.5 font-medium">Înregistrat</th>
                  <th className="px-5 py-2.5 text-right font-medium">Acțiuni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const [label, cls] = APPROVAL[u.approvalStatus] ?? [u.approvalStatus, 'border-slate-200 bg-slate-50 text-slate-600'];
                  return (
                    <tr key={u.id}>
                      <td className="max-w-[16rem] px-5 py-2.5">
                        <p className="truncate font-medium text-slate-900">{u.fullName ?? '—'}</p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{ROLE_LABEL[u.role] ?? u.role}</td>
                      <td className="max-w-[12rem] truncate px-3 py-2.5 text-slate-600">{u.organization?.name ?? '—'}</td>
                      <td className="px-3 py-2.5">
                        <Chip className={cls}>{label}</Chip>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{fmtDate(u.createdAt)}</td>
                      <td className="px-5 py-2.5 text-right">
                        <details className="inline-block text-left">
                          <summary className="cursor-pointer list-none rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 [&::-webkit-details-marker]:hidden">
                            Șterge
                          </summary>
                          <form action={deleteUser} className="mt-2 w-64 space-y-2 rounded-xl border border-red-200 bg-white p-3 shadow-lg">
                            <p className="text-xs text-red-800">
                              Ștergere ireversibilă. Tipărește email-ul sau „ȘTERGE”.
                            </p>
                            <input type="hidden" name="userId" value={u.id} />
                            <input
                              name="confirmText"
                              required
                              placeholder={u.email}
                              className={`${inputCls} text-xs`}
                            />
                            <button
                              type="submit"
                              className="w-full rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Confirmă ștergerea
                            </button>
                          </form>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---------- Secțiunea: Setări platformă ---------- */

async function renderSetari(platformStopped: boolean, platformUpdatedAt: Date | null) {
  const [devices, devicesStopped, orgs, orgsSuspended, users, pending] = await Promise.all([
    db.device.count(),
    db.device.count({ where: { masterEnabled: false } }),
    db.organization.count(),
    db.organization.count({ where: { isSuspended: true } }),
    db.user.count(),
    db.user.count({ where: { approvalStatus: 'PENDING' } }),
  ]);

  const stats: [string, number][] = [
    ['Automate', devices],
    ['Automate oprite individual', devicesStopped],
    ['Ferme', orgs],
    ['Ferme suspendate', orgsSuspended],
    ['Utilizatori', users],
    ['Cereri în așteptare', pending],
  ];

  const levels: [string, string][] = [
    ['Platformă', 'Oprirea generală de pe această pagină. Oprește toate automatele din toate fermele.'],
    ['Fermă', 'Suspendarea din Ferme și utilizatori. Oprește toate automatele unei singure ferme.'],
    ['Automat', 'Controlul master de pe pagina automatului. Oprește un singur automat.'],
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Setări platformă</h1>
        <p className="mt-1 text-sm text-slate-500">Control general și starea platformei. Vizibil doar pentru Super Admin.</p>
      </div>

      <section
        aria-label="Oprire generală"
        className={`rounded-2xl border bg-white p-5 ${platformStopped ? 'border-red-200' : 'border-slate-200'}`}
      >
        <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Oprire generală</h2>
            <p className="mt-1 text-sm text-slate-600">
              {platformStopped
                ? `Toate automatele sunt oprite${platformUpdatedAt ? ` din ${fmtDateTime(platformUpdatedAt)}` : ''}.`
                : 'Toate automatele funcționează în funcție de setările fermelor și ale automatelor.'}
            </p>
          </div>

          <div className="mt-4 sm:mt-0 sm:shrink-0">
            {platformStopped ? (
              <form action={setPlatformStopped}>
                <input type="hidden" name="stopped" value="false" />
                <button type="submit" className={`${btn.primary} w-full justify-center sm:w-auto`}>
                  Pornește platforma
                </button>
              </form>
            ) : (
              <details className="relative">
                <summary className="inline-flex w-full cursor-pointer list-none items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 sm:w-auto [&::-webkit-details-marker]:hidden">
                  Oprește toate automatele
                </summary>
                <form
                  action={setPlatformStopped}
                  className="mt-3 space-y-3 rounded-xl border border-red-200 bg-white p-4 sm:absolute sm:right-0 sm:z-10 sm:w-80 sm:shadow-lg"
                >
                  <p className="text-sm text-slate-700">
                    Toate automatele din toate fermele primesc comanda de oprire la următorul semnal. La pornire revin la starea de dinainte.
                  </p>
                  <input type="hidden" name="stopped" value="true" />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Confirmă oprirea generală
                  </button>
                </form>
              </details>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Rezumat platformă" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="truncate text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <Card>
        <CardHeader title="Cum funcționează oprirea" hint="Trei niveluri independente" />
        <ol className="divide-y divide-slate-100 text-sm">
          {levels.map(([title, text]) => (
            <li key={title} className="flex gap-4 px-5 py-3">
              <span className="w-20 shrink-0 font-semibold text-slate-900">{title}</span>
              <span className="text-slate-600">{text}</span>
            </li>
          ))}
        </ol>
        <p className="border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
          Un automat funcționează doar dacă toate trei nivelurile îl permit. Nivelurile nu se suprascriu: după o repornire generală, un automat oprit individual rămâne oprit.
        </p>
      </Card>

      {/* Secțiune nouă: Acțiuni avansate / periculoase pe platformă */}
      <Card>
        <CardHeader title="Acțiuni avansate platformă" hint="Operații ireversibile – folosește cu grijă" />
        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="text-sm font-semibold text-amber-900">Curățare date vechi</h3>
            <p className="mt-1 text-sm text-amber-800">
              Poți adăuga aici acțiuni de curățare a log-urilor vechi de vânzări, alerte rezolvate etc. (necesită implementare suplimentară pe server).
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Informații platformă</h3>
            <p className="mt-1 text-sm text-slate-600">
              Versiune dashboard, ultimele modificări, contact suport etc. Pot fi extinse aici.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Pentru setări suplimentare (ex. permitere înregistrări noi, notificări email, mod întreținere extins) extinde modelul <code>platformSetting</code> în Prisma.
          </p>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Pagina ---------- */

export default async function ContPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  const dbUser = await requireSuperAdmin();

  const { tab: tabRaw, q: qRaw } = await searchParams;
  const tab: Tab = tabRaw === 'ferme' ? 'ferme' : tabRaw === 'setari' ? 'setari' : 'prezentare';
  const q = (qRaw ?? '').trim().slice(0, 80);

  const [alertCount, pendingCount, platformRow, newRfqCount, ordersToProcess] = await Promise.all([
    db.deviceAlert.count({ where: { isResolved: false } }),
    db.user.count({ where: { approvalStatus: 'PENDING' } }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
    db.rfq.count({ where: { status: 'NEW' } }),
    db.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED'] } } }),
  ]);
  const totalNotifications = alertCount + pendingCount + newRfqCount + ordersToProcess;
  const platformStopped = platformRow?.allDevicesStopped ?? false;

  const firstName = dbUser.fullName?.split(' ')[0] ?? 'Partener';
  const orgName = dbUser.organization?.name ?? 'Fără fermă alocată';
  const initials = (dbUser.fullName || dbUser.email).slice(0, 2).toUpperCase();
  const roleLabel = 'Super Admin';

  const content =
    tab === 'ferme'
      ? await renderFerme(q, platformStopped)
      : tab === 'setari'
        ? await renderSetari(platformStopped, platformRow?.updatedAt ?? null)
        : await renderPrezentare(firstName, orgName, dbUser.role, platformStopped);
const adminNav: NavItem[] = [
  { href: '/admin', label: 'Prezentare', icon: 'dashboard', tab: 'prezentare' },
  { href: '/admin/automate', label: 'Automate', icon: 'machine' },
  { href: '/admin/alerte', label: 'Alerte', icon: 'bell', badge: alertCount || undefined, tone: 'red' },
  { href: '/admin/shop', label: 'VendorMilk Shop', icon: 'vendormilk' },
  { href: '/admin/x2pay', label: 'x2pay', icon: 'x2pay' },
];

  const businessNav: NavItem[] = [
    { href: '/admin/vanzari', label: 'Vânzări', icon: 'chart' },
    { href: '/admin/automate/adauga', label: 'Adaugă automat', icon: 'plus' },
    { href: '/admin/oferte', label: 'Cereri ofertă', icon: 'receipt', badge: newRfqCount || undefined },
    { href: '/admin/orders', label: 'Comenzi și facturi', icon: 'receipt', badge: ordersToProcess || undefined },
    { href: '/admin?tab=ferme', label: 'Ferme și utilizatori', icon: 'building', tab: 'ferme', badge: pendingCount || undefined },
    { href: '/admin?tab=setari', label: 'Setări platformă', icon: 'settings', tab: 'setari' },
  ];

  const renderItem = (item: NavItem) => {
    if (item.soon) {
      return (
        <div
          key={item.label}
          aria-disabled="true"
          className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-400 lg:py-2.5"
        >
          <span className="flex items-center gap-3">
            <DIcon name={item.icon} className="h-4 w-4" />
            {item.label}
          </span>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">curând</span>
        </div>
      );
    }
    const isActive = item.tab === tab;
    return (
      <Link
        key={item.label}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={
          'flex items-center justify-between rounded-xl px-3 py-3 text-sm transition duration-150 active:scale-[0.98] lg:py-2.5 ' +
          (isActive
            ? 'bg-blue-50 font-semibold text-blue-700'
            : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900')
        }
      >
        <span className="flex items-center gap-3">
          <DIcon name={item.icon} className="h-4 w-4" />
          {item.label}
        </span>
        {item.badge !== undefined && (
          <span
            className={`min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-white ${
              item.tone === 'red' ? 'bg-red-600' : 'bg-blue-600'
            }`}
          >
            {fmtBadge(item.badge)}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <input
        key={tab}
        id="admin-nav"
        type="checkbox"
        className="peer sr-only"
        aria-label="Deschide sau închide meniul"
      />

      <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <label
            htmlFor="admin-nav"
            aria-hidden="true"
            className="relative -ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            {totalNotifications > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white" />
            )}
          </label>

          <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="truncate text-base font-bold tracking-tight text-slate-900">
              vendormilk.<span className="text-red-600">online</span>
            </span>
            <span className="shrink-0 rounded-md bg-blue-950/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-950">
              Dashboard
            </span>
          </Link>

          <span className="hidden max-w-[10rem] truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 sm:block">
            {orgName}
          </span>
        </div>
      </header>

      <label
        htmlFor="admin-nav"
        aria-hidden="true"
        className="invisible fixed inset-0 z-40 bg-slate-900/40 opacity-0 transition-[opacity,visibility] duration-200 peer-checked:visible peer-checked:opacity-100 motion-reduce:transition-none lg:hidden"
      />

      <aside className="invisible fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-xs -translate-x-full flex-col border-r border-slate-200 bg-white pt-[env(safe-area-inset-top)] shadow-xl transition-[transform,visibility] duration-200 ease-out peer-checked:visible peer-checked:translate-x-0 motion-reduce:transition-none lg:visible lg:w-64 lg:max-w-none lg:translate-x-0 lg:pt-0 lg:shadow-none">
        <div className="border-b border-slate-100 p-5">
          <div className="flex items-start justify-between gap-2">
            <Link href="/admin" className="group min-w-0 flex-1 focus:outline-none">
              <span className="block truncate text-lg font-bold leading-tight tracking-tight text-slate-900">
                vendormilk.<span className="text-red-600">online</span>
              </span>
              <span className="mt-1 inline-flex items-center rounded-md bg-blue-950/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-950 transition-colors group-hover:bg-blue-950/15">
                Dashboard
              </span>
            </Link>

            <label
              htmlFor="admin-nav"
              className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 lg:hidden"
            >
              <span className="sr-only">Închide meniul</span>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </label>
          </div>

          <div className="mt-3.5 truncate rounded-xl bg-slate-100/80 px-3 py-2 text-xs font-semibold text-slate-700">
            {orgName}
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ferma ta</p>
            <div className="mt-2 space-y-1">{adminNav.map(renderItem)}</div>
          </div>
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Afacere</p>
            <div className="mt-2 space-y-1">{businessNav.map(renderItem)}</div>
          </div>
        </nav>

        <div className="space-y-3 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-800 to-slate-950 text-xs font-bold text-white shadow-sm">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{dbUser.fullName ?? dbUser.email}</p>
              <p className="truncate text-xs text-slate-500">{roleLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Site public
            </Link>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-w-0 pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pl-64 lg:pt-0">
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {platformStopped && (
            <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <p className="font-semibold">Platforma este oprită</p>
              <p className="mt-0.5">
                Toate automatele sunt oprite.{' '}
                {tab !== 'setari' && (
                  <Link href="/admin?tab=setari" className="font-medium underline underline-offset-2">
                    Mergi la Setări platformă
                  </Link>
                )}
              </p>
            </div>
          )}
          {content}
        </main>
      </div>

      <LiveNotifications />
    </div>
  );
}