import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import LogoutButton from '../cont/LogoutButton';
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

  // Interogări sigure, fără să depindă de numele câmpului de dată din SaleLog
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

  const since14Days = Date.now() - 14 * 24 * 60 * 60 * 1000;

  // Pregătim ultimele 14 zile pentru graficul BarChart
  const dailyMap = new Map<string, { label: string; revenue: number; liters: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
    dailyMap.set(key, { label, revenue: 0, liters: 0 });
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

  const dailySales = Array.from(dailyMap.values());

  const overviewData = {
    devices: rawDevices.map((d: any) => ({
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
    alerts: rawAlerts.map((a: any) => ({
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
      totalRevenue: dailySales.reduce((acc, x) => acc + x.revenue, 0),
      totalLiters: dailySales.reduce((acc, x) => acc + x.liters, 0),
      count: recentSalesCount,
      daily: dailySales,
    },
  } as unknown as OrgOverview;

  const firstName = dbUser.fullName?.split(' ')[0] ?? 'Admin';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Panou Super Admin</h1>
            <p className="text-xs text-slate-500">Administrare Globală • {dbUser.email}</p>
          </div>
          <AutoRefresh seconds={15} />
        </div>
        <LogoutButton />
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Dashboard-ul complet (Carduri, Tancuri, Alerte, Grafic) */}
        <OrgOverviewView
          firstName={firstName}
          orgName="Toate Fermele (Global)"
          role="ORG_OWNER"
          data={overviewData}
        />

        {/* Formularul de adăugat automate */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Adaugă un Automat Nou (Vender)
          </h2>
          <CreateDeviceForm
            organizations={organizations.map((o: any) => ({ id: o.id, name: o.name }))}
          />
        </div>
      </main>
    </div>
  );
}
