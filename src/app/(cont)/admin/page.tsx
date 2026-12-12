/**
 * src/app/(cont)/admin/page.tsx
 * Pagina de administrare, într-un singur fișier: responsive (telefon, tabletă, desktop),
 * cu adăugare de automate, listă de automate și alerte.
 * Folosește doar ce ai deja: auth, db, CreateDeviceForm și LogoutButton.
 */
import { Suspense } from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { requireSuperAdmin } from '@/lib/session';
import Logo from '@/components/layout/Logo';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import { DIcon, type DIconName } from '@/components/dashboard/icons';
import LogoutButton from '../cont/LogoutButton';

/* ------------------------------------------------------------------ */
/* Ajutoare                                                            */
/* ------------------------------------------------------------------ */
type Status = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'OUT_OF_STOCK' | 'ALERT';
type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

const STALE_MS = 10 * 60 * 1000; // fără semnal 10 minute = offline
const effective = (s: Status, hb: Date | null): Status =>
  s === 'MAINTENANCE' ? s : !hb || Date.now() - hb.getTime() > STALE_MS ? 'OFFLINE' : s;

const num = (n: number, d = 1) => new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const int = (n: number) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(n);
const money = (n: number) => `${new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} lei`;

function ago(d: Date | null): string {
  if (!d) return 'niciodată';
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 45) return 'acum câteva secunde';
  const m = Math.round(s / 60);
  if (m < 60) return `acum ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `acum ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? 'acum 1 zi' : `acum ${days} zile`;
}

const STATUS: Record<Status, { label: string; dot: string; pill: string }> = {
  ONLINE: { label: 'Online', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15' },
  OFFLINE: { label: 'Offline', dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-500/15' },
  MAINTENANCE: { label: 'Mentenanță', dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-600/15' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  ALERT: { label: 'Alertă', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/15' },
};

function StatusPill({ status }: { status: Status }) {
  const m = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${m.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function LevelBar({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-slate-400">—</span>;
  const tone = pct < 15 ? 'bg-red-500' : pct < 35 ? 'bg-amber-500' : 'bg-blue-600';
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-full min-w-16 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
      <span className="w-9 shrink-0 text-right text-xs font-medium text-slate-600">{pct}%</span>
    </div>
  );
}

function Kpi({ label, value, hint, icon, tone }: { label: string; value: string; hint?: string; icon: DIconName; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${tone}`}>
          <DIcon name={icon} className="h-4 w-4 sm:h-[1.15rem] sm:w-[1.15rem]" />
        </span>
      </div>
      <p className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Date                                                                */
/* ------------------------------------------------------------------ */
type DeviceRow = {
  id: string;
  publicName: string;
  serialNumber: string;
  city: string | null;
  status: Status;
  temp: number | null;
  levelPct: number | null;
  levelL: number | null;
  heartbeat: Date | null;
  org: string | null;
};
type AlertRow = { id: string; severity: Severity; message: string; device: string; createdAt: Date };

type ViewProps = {
  adminName: string;
  adminEmail: string;
  devices: DeviceRow[];
  alerts: AlertRow[];
  organizations: { id: string; name: string }[];
  stats: { organizations: number; revenue30: number; liters30: number; sales30: number };
};

/* ------------------------------------------------------------------ */
/* Pagina                                                              */
/* ------------------------------------------------------------------ */
function View({ adminName, adminEmail, devices, alerts, organizations, stats }: ViewProps) {
  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const needAttention = devices.length - online;

  const nav: { href: string; label: string; icon: DIconName; badge?: number }[] = [
    { href: '#prezentare', label: 'Prezentare', icon: 'dashboard' },
    { href: '#adauga', label: 'Adaugă automat', icon: 'plus' },
    { href: '#automate', label: 'Automate', icon: 'machine', badge: devices.length },
    { href: '#alerte', label: 'Alerte', icon: 'bell', badge: alerts.length || undefined },
  ];

  const sevDot: Record<Severity, string> = { CRITICAL: 'bg-red-500', WARNING: 'bg-amber-500', INFO: 'bg-blue-500' };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:pl-64">
      {/* ---------- Desktop: meniu lateral ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-100 px-5 py-5">
          <Link href="/" aria-label="Site public"><Logo /></Link>
          <p className="mt-3 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">Administrare</p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-5" aria-label="Secțiuni">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
              <DIcon name={n.icon} className="h-[1.15rem] w-[1.15rem] text-slate-400" />
              <span className="flex-1">{n.label}</span>
              {n.badge ? <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-[#ffffff]">{n.badge}</span> : null}
            </a>
          ))}
        </nav>
        <div className="space-y-3 border-t border-slate-100 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{adminName}</p>
            <p className="truncate text-xs text-slate-500">{adminEmail}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-center text-xs font-medium text-slate-600 hover:bg-slate-50">Site public</Link>
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* ---------- Telefon / tabletă: bară de sus + scurtături ---------- */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="Site public"><Logo /></Link>
          <LogoutButton />
        </div>
        <nav className="flex gap-2 overflow-x-auto px-4 pb-3" aria-label="Secțiuni">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 active:bg-slate-100">
              <DIcon name={n.icon} className="h-4 w-4 text-slate-400" />
              {n.label}
              {n.badge ? <span className="rounded-full bg-blue-600 px-1.5 text-[10px] font-bold leading-4 text-[#ffffff]">{n.badge}</span> : null}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* ---------- Prezentare ---------- */}
        <section id="prezentare" className="scroll-mt-32 lg:scroll-mt-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">Panou administrare</h1>
          <p className="mt-1 text-sm text-slate-500">Toate automatele și fermele din rețeaua Vender-MLK</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi label="Automate online" value={`${online} / ${devices.length}`} icon="machine" tone={needAttention ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'} hint={needAttention ? `${needAttention} necesită atenție` : 'Toate funcționează'} />
            <Kpi label="Alerte active" value={String(alerts.length)} icon="bell" tone={alerts.length ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'} hint={alerts.length ? 'Vezi lista de mai jos' : 'Nicio problemă'} />
            <Kpi label="Fermieri" value={String(stats.organizations)} icon="building" tone="bg-blue-50 text-blue-600" hint="Organizații" />
            <Kpi label="Vânzări, 30 zile" value={money(stats.revenue30)} icon="chart" tone="bg-emerald-50 text-emerald-600" hint={`${int(stats.liters30)} L · ${int(stats.sales30)} vânzări`} />
          </div>
        </section>

        {/* ---------- Adaugă automat ---------- */}
        <section id="adauga" className="scroll-mt-32 lg:scroll-mt-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold">Adaugă un automat nou</h2>
              <p className="mt-0.5 text-xs text-slate-500">După creare primești o cheie API pe care o pui în firmware. Se arată o singură dată.</p>
            </div>
            <div className="p-5">
              <CreateDeviceForm organizations={organizations} />
            </div>
          </div>
        </section>

        {/* ---------- Automate ---------- */}
        <section id="automate" className="scroll-mt-32 lg:scroll-mt-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold">Toate automatele</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{devices.length}</span>
            </div>

            {devices.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-slate-500">Nu există niciun automat creat încă. Folosește formularul de mai sus.</p>
            ) : (
              <>
                {/* Telefon: carduri */}
                <ul className="divide-y divide-slate-100 md:hidden">
                  {devices.map((d) => (
                    <li key={d.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{d.publicName}</p>
                          <p className="truncate text-xs text-slate-500">{d.serialNumber}{d.city ? ` · ${d.city}` : ''}</p>
                        </div>
                        <StatusPill status={d.status} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Fermă: <span className="font-medium text-slate-700">{d.org ?? 'Nealocat'}</span></p>
                      <div className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
                        <span className="text-slate-500">Temperatură</span>
                        <span className="font-semibold text-slate-900">{d.temp != null ? `${num(d.temp)} °C` : '—'}</span>
                        <span className="text-slate-500">Nivel</span>
                        <LevelBar pct={d.levelPct} />
                        <span className="text-slate-500">Semnal</span>
                        <span className="text-slate-700">{ago(d.heartbeat)}</span>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Tabletă / desktop: tabel */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-3">Automat</th>
                        <th className="px-5 py-3">Fermă</th>
                        <th className="px-5 py-3">Stare</th>
                        <th className="px-5 py-3">Temp.</th>
                        <th className="w-44 px-5 py-3">Nivel</th>
                        <th className="px-5 py-3">Semnal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {devices.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-slate-900">{d.publicName}</p>
                            <p className="text-xs text-slate-500">{d.serialNumber}{d.city ? ` · ${d.city}` : ''}</p>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {d.org ?? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Nealocat</span>}
                          </td>
                          <td className="px-5 py-3.5"><StatusPill status={d.status} /></td>
                          <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">{d.temp != null ? `${num(d.temp)} °C` : '—'}</td>
                          <td className="px-5 py-3.5"><LevelBar pct={d.levelPct} /></td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">{ago(d.heartbeat)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ---------- Alerte ---------- */}
        <section id="alerte" className="scroll-mt-32 pb-6 lg:scroll-mt-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold">Alerte active</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${alerts.length ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{alerts.length}</span>
            </div>
            {alerts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">Nicio alertă. Totul funcționează normal.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {alerts.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${sevDot[a.severity]}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">{a.message}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{a.device} · {ago(a.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Citirea datelor (doar SUPER_ADMIN)                                  */
/* ------------------------------------------------------------------ */
async function AdminData() {
  const admin = await requireSuperAdmin();
  const since30 = new Date(Date.now() - 30 * 86_400_000);

  const [organizations, devices, alerts, sales] = await Promise.all([
    db.organization.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.device.findMany({ include: { organization: { select: { name: true } } }, orderBy: { createdAt: 'desc' } }),
    db.deviceAlert.findMany({
      where: { isResolved: false },
      include: { device: { select: { publicName: true } } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      take: 20,
    }),
    db.saleLog.aggregate({
      where: { soldAt: { gte: since30 } },
      _sum: { amountPaid: true, litersDispensed: true },
      _count: { _all: true },
    }),
  ]);

  const rows: DeviceRow[] = devices.map((d) => ({
    id: d.id,
    publicName: d.publicName,
    serialNumber: d.serialNumber,
    city: d.city,
    status: effective(d.status, d.lastHeartbeatAt),
    temp: d.currentTempC,
    levelL: d.currentLevelL,
    levelPct: d.currentLevelL != null && d.tankCapacityL > 0 ? Math.round((d.currentLevelL / d.tankCapacityL) * 100) : null,
    heartbeat: d.lastHeartbeatAt,
    org: d.organization?.name ?? null,
  }));

  return (
    <View
      adminName={admin.fullName || admin.email}
      adminEmail={admin.email}
      devices={rows}
      organizations={organizations}
      alerts={alerts.map((a) => ({ id: a.id, severity: a.severity, message: a.message, device: a.device?.publicName ?? '—', createdAt: a.createdAt }))}
      stats={{
        organizations: organizations.length,
        revenue30: Number(sales._sum.amountPaid ?? 0),
        liters30: Number(sales._sum.litersDispensed ?? 0),
        sales30: Number(sales._count._all ?? 0),
      }}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen animate-pulse bg-slate-50 p-6 lg:pl-72" aria-busy="true">
          <div className="h-8 w-56 rounded-lg bg-slate-200" />
          <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-slate-200/70" />)}
          </div>
        </div>
      }
    >
      <AdminData />
    </Suspense>
  );
}