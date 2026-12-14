/***
 * src/app/(cont)/admin/page.tsx
 *
 * Responsive:
 * - lg+  : sidebar fix în stânga
 * - sub lg: bară de sus + meniu lateral (drawer) deschis din hamburger
 * Drawer-ul e făcut doar cu CSS (checkbox + peer), deci pagina rămâne server component.
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { DIcon, type DIconName } from '@/components/dashboard/icons';
import LogoutButton from '../cont/LogoutButton';
import type { OrgOverview } from '@/modules/dashboard/types';

type NavItem = {
  href: string;
  label: string;
  icon: DIconName;
  active?: boolean;
  badge?: number;
  soon?: boolean;
};

export default async function ContPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({
    where: { email: session.user.email },
    include: { organization: true },
  });

  if (!dbUser) redirect('/login');

  if (dbUser.role !== 'SUPER_ADMIN') {
    redirect('/cont');
  }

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

  const adminNav: NavItem[] = [
    { href: '/admin', label: 'Prezentare', icon: 'dashboard', active: true },
    { href: '/admin/automate', label: 'Automate', icon: 'machine' },
    { href: '/admin/alerte', label: 'Alerte', icon: 'bell', badge: rawAlerts.length || undefined },
  ];

  const businessNav: NavItem[] = [
    { href: '/admin/vanzari', label: 'Vânzări', icon: 'chart' },
    { href: '/admin/automate/adauga', label: 'Adaugă automat', icon: 'plus' },
    { href: '/admin/oferte', label: 'Cereri ofertă', icon: 'receipt' },
    { href: '#', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
    { href: '#', label: 'Ferme și utilizatori', icon: 'building', soon: true },
    { href: '#', label: 'Setări platformă', icon: 'settings', soon: true },
  ];

  const firstName = dbUser.fullName?.split(' ')[0] ?? 'Partener';
  const orgName = dbUser.organization?.name ?? 'Fără fermă alocată';
  const initials = (dbUser.fullName || dbUser.email).slice(0, 2).toUpperCase();
  const roleLabel = 'Super Admin';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Starea meniului mobil. Trebuie să fie înaintea elementelor care folosesc peer-checked */}
      <input
        id="admin-nav"
        type="checkbox"
        className="peer sr-only"
        aria-label="Deschide sau închide meniul"
      />

      {/* ===== Bară de sus (doar sub lg) ===== */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <label
            htmlFor="admin-nav"
            aria-hidden="true"
            className="relative -ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            {rawAlerts.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white" />
            )}
          </label>

          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
              V
            </span>
            <span className="truncate text-base font-bold tracking-tight text-slate-900">
              Vendormilk.<span className="text-red-600">online</span>
            </span>
          </Link>

          <span className="hidden max-w-[10rem] truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 sm:block">
            {orgName}
          </span>
        </div>
      </header>

      {/* ===== Fundal întunecat pentru meniul mobil (click = închide) ===== */}
      <label
        htmlFor="admin-nav"
        aria-hidden="true"
        className="invisible fixed inset-0 z-40 bg-slate-900/40 opacity-0 transition-[opacity,visibility] duration-200 peer-checked:visible peer-checked:opacity-100 motion-reduce:transition-none lg:hidden"
      />

      {/* ===== Sidebar: fix pe desktop, drawer lateral pe mobil ===== */}
      <aside
        className="invisible fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-xs -translate-x-full flex-col border-r border-slate-200 bg-white pt-[env(safe-area-inset-top)] shadow-xl transition-[transform,visibility] duration-200 ease-out peer-checked:visible peer-checked:translate-x-0 motion-reduce:transition-none lg:visible lg:w-64 lg:max-w-none lg:translate-x-0 lg:pt-0 lg:shadow-none"
      >
        <div className="border-b border-slate-100 p-5">
          <div className="flex items-start justify-between gap-2">
            <Link href="/" className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
                V
              </span>
              <span className="truncate text-lg font-bold tracking-tight text-slate-900">
                Vendormilk.<span className="text-red-600">online</span>
              </span>
            </Link>

            {/* Buton închidere, doar pe mobil */}
            <label
              htmlFor="admin-nav"
              className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <span className="sr-only">Închide meniul</span>
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </label>
          </div>
          <div className="mt-3 truncate rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
            {orgName}
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ferma ta
            </p>
            <div className="mt-2 space-y-1">
              {adminNav.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className={
                    item.active
                      ? 'flex items-center justify-between rounded-xl bg-blue-50 px-3 py-3 text-sm font-semibold text-blue-700 lg:py-2.5'
                      : 'flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:py-2.5'
                  }
                >
                  <span className="flex items-center gap-3">
                    <DIcon name={item.icon} className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Afacere
            </p>
            <div className="mt-2 space-y-1">
              {businessNav.map((item) =>
                item.soon ? (
                  <div
                    key={item.label}
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-400 lg:py-2.5"
                  >
                    <span className="flex items-center gap-3">
                      <DIcon name={item.icon} className="h-4 w-4" />
                      {item.label}
                    </span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      curând
                    </span>
                  </div>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:py-2.5"
                  >
                    <DIcon name={item.icon} className="h-4 w-4" />
                    {item.label}
                  </Link>
                )
              )}
            </div>
          </div>
        </nav>

        <div className="space-y-3 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {dbUser.fullName ?? dbUser.email}
              </p>
              <p className="truncate text-xs text-slate-500">{roleLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Site public
            </Link>
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* ===== Conținut ===== */}
      <div className="min-w-0 pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pl-64 lg:pt-0">
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <div className="mb-4 flex justify-end">
            <AutoRefresh seconds={15} />
          </div>

          <OrgOverviewView
            firstName={firstName}
            orgName={orgName}
            role={dbUser.role}
            data={overviewData}
            now={now}
          />
        </main>
      </div>
    </div>
  );
}