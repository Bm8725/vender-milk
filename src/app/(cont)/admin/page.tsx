import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import DashboardShell from '@/components/dashboard/DashboardShell';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader } from '@/components/dashboard/ui';
import type { NavGroup, ShellUser } from '@/components/dashboard/nav-types';
import type { OrgOverview } from '@/modules/dashboard/types';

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

  // Construim exact structura sales.byDay ({ date, revenue, liters }) cerută de OrgOverviewView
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

  // Meniul lateral original din DashboardShell (exact ca în poză)
  const navGroups: NavGroup[] = [
    {
      title: 'ADMINISTRARE GLOBALĂ',
      items: [
        { href: '/admin', label: 'Prezentare', icon: 'dashboard', exact: true },
        { href: '/cont/automate', label: 'Automate', icon: 'machine' },
        { href: '/cont/alerte', label: 'Alerte', icon: 'bell', badge: rawAlerts.length || undefined },
      ],
    },
    {
      title: 'AFACERE',
      items: [
        { href: '/cont/vanzari', label: 'Vânzări', icon: 'chart' },
        { href: '/admin#adauga-automat', label: 'Adaugă automat', icon: 'plus' },
        { href: '/admin/comenzi', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
        { href: '/admin/echipa', label: 'Ferme și utilizatori', icon: 'building', soon: true },
        { href: '/admin/setari', label: 'Setări platformă', icon: 'settings', soon: true },
      ],
    },
  ];

  const shellUser: ShellUser = {
    name: dbUser.fullName,
    email: dbUser.email,
    roleLabel: 'Super Admin',
  };

  const firstName = dbUser.fullName?.split(' ')[0] ?? 'Admin';

  return (
    <DashboardShell
      groups={navGroups}
      user={shellUser}
      areaLabel="Panou Super Admin"
      homeHref="/admin"
    >
      <div className="mb-4 flex justify-end">
        <AutoRefresh seconds={15} />
      </div>

      {/* Componenta ta originală: 4 carduri sus + Automate cu tanc + Alerte + Grafic BarChart */}
      <OrgOverviewView
        firstName={firstName}
        orgName="Toate Fermele (Global)"
        role="ORG_OWNER"
        data={overviewData}
        now={now}
      />

      {/* Formularul tău original de creare automate */}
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
    </DashboardShell>
  );
}
