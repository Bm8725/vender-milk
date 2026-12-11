import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader } from '@/components/dashboard/ui';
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

export default async function AdminPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({
    where: { email: session.user.email },
  });

  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') {
    redirect('/cont');
  }

  const [organizations, rawDevices, rawAlerts, rawSales] = await Promise.all([
    db.organization.findMany({ orderBy: { name: 'asc' } }),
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
      city: d.city ?? d.organization?.name ?? null,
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
    { href: '/cont/automate', label: 'Automate', icon: 'machine' },
    { href: '/cont/alerte', label: 'Alerte', icon: 'bell', badge: rawAlerts.length || undefined },
  ];

  const businessNav: NavItem[] = [
    { href: '/cont/vanzari', label: 'Vânzări', icon: 'chart' },
    { href: '#adauga-automat', label: 'Adaugă automat', icon: 'plus' },
    { href: '#', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
    { href: '#', label: 'Ferme și utilizatori', icon: 'building', soon: true },
    { href: '#', label: 'Setări platformă', icon: 'settings', soon: true },
  ];

  const firstName = dbUser.fullName?.split(' ')[0] ?? 'Admin';
  const initials = (dbUser.fullName || dbUser.email).slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="p-5 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm">
              V
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Vender-<span className="text-blue-600">MLK</span>
            </span>
          </Link>
          <div className="mt-3 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
            Panou Super Admin
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Administrare
            </p>
            <div className="mt-2 space-y-1">
              {adminNav.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={
                    item.active
                      ? 'flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700'
                      : 'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 cursor-not-allowed"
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
                  <a
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <DIcon name={item.icon} className="h-4 w-4" />
                    {item.label}
                  </a>
                )
              )}
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {dbUser.fullName ?? 'Super Admin'}
              </p>
              <p className="truncate text-xs text-slate-500">Super Admin</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-center text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Site public
            </Link>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64">
        <main className="max-w-7xl mx-auto p-6">
          <div className="mb-4 flex justify-end">
            <AutoRefresh seconds={15} />
          </div>

          <OrgOverviewView
            firstName={firstName}
            orgName="Toate Fermele (Global)"
            role="ORG_OWNER"
            data={overviewData}
            now={now}
          />

          <div id="adauga-automat" className="mt-6">
            <Card>
              <CardHeader
                title="Adaugă un Automat Nou (Vender)"
                hint="Creează un automat și generează cheia API pentru firmware"
              />
              <div className="p-5">
                <CreateDeviceForm
                  organizations={organizations.map((o) => ({ id: o.id, name: o.name }))}
                />
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
