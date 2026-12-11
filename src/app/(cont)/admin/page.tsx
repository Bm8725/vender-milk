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

  // 1. Luăm toate fermele, automatele, alertele și vânzările din ultimele 14 zile
  const since14Days = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [organizations, rawDevices, rawAlerts, rawSales] = await Promise.all([
    db.organization.findMany({ orderBy: { name: 'asc' } }),
    db.device.findMany({
      include: { organization: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.alert.findMany({
      where: { isResolved: false },
      include: { device: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.sale.findMany({
      where: { createdAt: { gte: since14Days } },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  // 2. Pregătim datele în formatul cerut de OrgOverviewView
  const overviewData: OrgOverview = {
    devices: rawDevices.map((d) => ({
      id: d.id,
      publicName: d.publicName,
      serialNumber: d.serialNumber,
      city: d.city ?? d.organization?.name ?? null,
      status: d.status as any,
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
      severity: a.severity as any,
      isResolved: a.isResolved,
      createdAt: a.createdAt,
      resolvedAt: a.resolvedAt ?? null,
    })),
    sales: {
      totalRevenue: rawSales.reduce((acc, s) => acc + Number(s.amount ?? 0), 0),
      totalLiters: rawSales.reduce((acc, s) => acc + Number(s.liters ?? 0), 0),
      count: rawSales.length,
      daily: [], // Se populează automat dacă ai funcția ta de agregare pe zile
    } as any,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Bara de sus */}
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
        {/* Dashboard-ul complet (Carduri, Automate cu tancuri, Alerte, Grafic) */}
        <OrgOverviewView
          firstName={dbUser.name?.split(' ')[0] ?? 'Admin'}
          orgName="Toate Fermele (Global)"
          role="ORG_OWNER"
          data={overviewData}
        />

        {/* Formularul tău pentru a adăuga automate noi */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Adaugă un Automat Nou (Vender)
          </h2>
          <CreateDeviceForm
            organizations={organizations.map((o) => ({ id: o.id, name: o.name }))}
          />
        </div>
      </main>
    </div>
  );
}
