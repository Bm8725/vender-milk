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

/* ---------- Tipuri și constante ---------- */

type Tab = 'prezentare' | 'ferme' | 'setari';

type NavItem = {
  href: string;
  label: string;
  icon: DIconName;
  tab?: Tab;
  badge?: number;
  soon?: boolean;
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

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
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
      role: target.requestedRole ?? target.role, // SUPER_ADMIN se setează doar aici, la aprobare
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

/* ---------- Secțiunea: Prezentare ---------- */

async function renderPrezentare(firstName: string, orgName: string, role: UserRole) {
  // Luăm TOATE automatele, alertele și vânzările din sistem (fără filtru de fermă)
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
      entry.revenue += Number(s.amount ?? s.totalAmount ?? s.price ?? 0);
      entry.liters += Number(s.liters ?? s.volumeL ?? s.quantityL ?? 0);
    }
  }

  const byDay = Array.from(dailyMap.values());

  const overviewData: OrgOverview = {
    devices: rawDevices.map((d) => ({
      id: d.id,
      publicName: d.publicName,
      serialNumber: d.serialNumber,
      city: d.city ?? null,
      status: d.status,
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
              const online = o.devices.filter((d) => d.status === 'ONLINE').length;
              const stopped = o.devices.filter((d) => !d.masterEnabled).length;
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

                  <div className="mt-4 border-t border-slate-100 pt-4">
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
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5 font-medium">Utilizator</th>
                  <th className="px-3 py-2.5 font-medium">Rol</th>
                  <th className="px-3 py-2.5 font-medium">Fermă</th>
                  <th className="px-3 py-2.5 font-medium">Stare</th>
                  <th className="px-5 py-2.5 text-right font-medium">Înregistrat</th>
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
                      <td className="whitespace-nowrap px-5 py-2.5 text-right text-slate-600">{fmtDate(u.createdAt)}</td>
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

async function renderSetari(
  adminUser: { id: string; email: string; fullName: string | null; role: UserRole; createdAt: Date },
  platformStopped: boolean,
  platformUpdatedAt: Date | null,
) {
  const [devices, devicesStopped, orgs, orgsSuspended, users, pending, platformConfig] = await Promise.all([
    db.device.count(),
    db.device.count({ where: { masterEnabled: false } }),
    db.organization.count(),
    db.organization.count({ where: { isSuspended: true } }),
    db.user.count(),
    db.user.count({ where: { approvalStatus: 'PENDING' } }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
  ]);

  const cfg = platformConfig as any;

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
        <p className="mt-1 text-sm text-slate-500">
          Profil administrator, parametri globali și control general. Vizibil doar pentru Super Admin.
        </p>
      </div>

      {/* ================= 1. PROFIL SUPER ADMIN ================= */}
      <Card>
        <CardHeader
          title="Profil Super Admin"
          hint={`Cont creat la ${fmtDate(adminUser.createdAt)}`}
        />
        <form action={updateAdminProfile} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Nume complet afișat
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                minLength={2}
                defaultValue={adminUser.fullName ?? ''}
                placeholder="Ex: Andrei Popescu"
                className={`${inputCls} mt-1.5`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Adresă de email (Autentificare)
              </label>
              <input
                type="email"
                disabled
                value={adminUser.email}
                className={`${inputCls} mt-1.5 cursor-not-allowed bg-slate-100 text-slate-500`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Rol curent:</span>
              <Chip className="border-blue-200 bg-blue-50 text-blue-900">
                {ROLE_LABEL[adminUser.role] ?? adminUser.role}
              </Chip>
            </div>

            <button type="submit" className={btn.primary}>
              Salvează profilul
            </button>
          </div>
        </form>
      </Card>

      {/* ================= 2. PARAMETRI GLOBALI TELEMETRIE & SUPORT ================= */}
      <Card>
        <CardHeader
          title="Parametri operaționali & Alerte"
          hint="Configurări globale aplicate tuturor fermelor"
        />
        <form action={updatePlatformConfig} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="supportEmail" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email suport & notificări sistem
              </label>
              <input
                id="supportEmail"
                name="supportEmail"
                type="email"
                defaultValue={cfg?.supportEmail ?? adminUser.email}
                placeholder="suport@vendormilk.online"
                className={`${inputCls} mt-1.5`}
              />
              <p className="mt-1 text-xs text-slate-400">
                Afișat operatorilor pentru asistență tehnică.
              </p>
            </div>

            <div>
              <label htmlFor="heartbeatTimeoutMin" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Prag alertă offline automat (minute)
              </label>
              <input
                id="heartbeatTimeoutMin"
                name="heartbeatTimeoutMin"
                type="number"
                min={1}
                max={120}
                defaultValue={cfg?.heartbeatTimeoutMin ?? 5}
                className={`${inputCls} mt-1.5`}
              />
              <p className="mt-1 text-xs text-slate-400">
                Intervalul fără semnal SIM76xx/MQTT după care aparatul apare offline.
              </p>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button type="submit" className={btn.primary}>
              Salvează parametrii
            </button>
          </div>
        </form>
      </Card>

      {/* ================= 3. OPRIRE GENERALĂ PLATFORMĂ ================= */}
      <section
        aria-label="Oprire generală"
        className={`rounded-2xl border bg-white p-5 ${platformStopped ? 'border-red-200' : 'border-slate-200'}`}
      >
        <div className="sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Oprire generală (Kill-Switch)</h2>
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

      {/* ================= 4. REZUMAT PLATFORMĂ ================= */}
      <section aria-label="Rezumat platformă" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="truncate text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      {/* ================= 5. IERARHIE CONTROL ================= */}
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

  const [alertCount, pendingCount, platformRow] = await Promise.all([
    db.deviceAlert.count({ where: { isResolved: false } }),
    db.user.count({ where: { approvalStatus: 'PENDING' } }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
  ]);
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
        : await renderPrezentare(firstName, orgName, dbUser.role);

const adminNav: NavItem[] = [
  { href: '/admin', label: 'Prezentare', icon: 'dashboard', tab: 'prezentare' },
  { href: '/admin/automate', label: 'Automate', icon: 'machine' },
  { href: '/admin/alerte', label: 'Alerte', icon: 'bell', badge: alertCount || undefined },
  { href: '/admin/shop', label: 'VendorMilk Shop', icon: 'vendormilk' },
];


  const businessNav: NavItem[] = [
    { href: '/admin/vanzari', label: 'Vânzări', icon: 'chart' },
    { href: '/admin/automate/adauga', label: 'Adaugă automat', icon: 'plus' },
    { href: '/admin/oferte', label: 'Cereri ofertă', icon: 'receipt' },
    { href: '#', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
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
          'flex items-center justify-between rounded-xl px-3 py-3 text-sm lg:py-2.5 ' +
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
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">{item.badge}</span>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Starea meniului mobil. key={tab} îl resetează (închis) când schimbi secțiunea. Trebuie să fie înaintea elementelor cu peer-checked */}
      <input
        key={tab}
        id="admin-nav"
        type="checkbox"
        className="peer sr-only"
        aria-label="Deschide sau închide meniul"
      />

      {/* Bară de sus (sub lg) */}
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
            {alertCount + pendingCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white" />
            )}
          </label>

      <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="truncate text-base font-bold tracking-tight text-slate-900">
              endormilk.<span className="text-red-600">online</span>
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

      {/* Fundal pentru meniul mobil (click = închide) */}
      <label
        htmlFor="admin-nav"
        aria-hidden="true"
        className="invisible fixed inset-0 z-40 bg-slate-900/40 opacity-0 transition-[opacity,visibility] duration-200 peer-checked:visible peer-checked:opacity-100 motion-reduce:transition-none lg:hidden"
      />

      {/* Sidebar: fix pe desktop, drawer pe mobil */}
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


      {/* Conținut */}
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
    </div>
  );
}