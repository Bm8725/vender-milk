import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import DeviceCard from '@/components/dashboard/DeviceCard';
import AlertList from '@/components/dashboard/AlertList';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import LogoutButton from '../cont/LogoutButton';

export default async function AdminPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({
    where: { email: session.user.email },
  });

  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') {
    redirect('/cont');
  }

  const [organizations, rawDevices, rawAlerts] = await Promise.all([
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
  ]);

  // Formatăm exact cum cere DeviceCard.tsx (pe care l-ai trimis mai devreme)
  const devices = rawDevices.map((d) => ({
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
  }));

  // Formatăm exact cum cere AlertList.tsx (pe care l-ai trimis mai devreme)
  const alerts = rawAlerts.map((a) => ({
    id: a.id,
    deviceId: a.deviceId,
    deviceName: a.device?.publicName ?? 'Automat',
    message: a.message,
    severity: a.severity,
    isResolved: a.isResolved,
    createdAt: a.createdAt,
    resolvedAt: a.resolvedAt ?? null,
  }));

  const onlineCount = devices.filter((d) => d.status === 'ONLINE').length;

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

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Carduri sumare sus */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Automate Online</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {onlineCount} / {devices.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Alerte Active</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{alerts.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Ferme Înregistrate</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{organizations.length}</p>
          </div>
        </div>

        {/* Grila principală: Automate (stânga) + Alerte (dreapta) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Toate Automatele ({devices.length})
            </h2>
            {devices.length === 0 ? (
              <p className="text-sm text-slate-500">Nu există niciun automat creat încă.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {devices.map((d) => (
                  <DeviceCard key={d.id} d={d as any} href={`/cont/automate/${d.id}`} />
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Alerte active ({alerts.length})</h2>
            </div>
            <AlertList alerts={alerts as any} compact />
          </div>
        </div>

        {/* Formularul tău pentru a crea automate noi */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Adaugă un Automat Nou (Vender)</h2>
          <CreateDeviceForm
            organizations={organizations.map((o) => ({ id: o.id, name: o.name }))}
          />
        </div>
      </main>
    </div>
  );
}
