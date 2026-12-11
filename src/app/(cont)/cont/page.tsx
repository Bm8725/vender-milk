import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader } from '@/components/dashboard/ui';
import { DIcon } from '@/components/dashboard/icons';
import LogoutButton from '../cont/LogoutButton';
import type { OrgOverview } from '@/modules/dashboard/types';

export default async function AdminPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const [organizations, rawDevices, rawAlerts, rawSales] = await Promise.all([
    db.organization.findMany({ orderBy: { name: 'asc' } }),
    db.device.findMany({ include: { organization: true }, orderBy: { createdAt: 'desc' } }),
    db.deviceAlert.findMany({ where: { isResolved: false }, include: { device: true }, orderBy: { createdAt: 'desc' } }),
    db.saleLog.findMany({ take: 2000 }),
  ]);

  const now = Date.now();
  const dailyMap = new Map<string, { date: string; revenue: number; liters: number }>();
  for (let i = 13; i >= 0; i--) {
    const k = new Date(now - i * 864e5).toISOString().slice(0, 10);
    dailyMap.set(k, { date: k, revenue: 0, liters: 0 });
  }
  let count = 0;
  for (const s of rawSales as any[]) {
    const dt = s.soldAt ?? s.recordedAt ?? s.timestamp ?? s.createdAt;
    if (!dt || new Date(dt).getTime() < now - 14 * 864e5) continue;
    count++;
    const e = dailyMap.get(new Date(dt).toISOString().slice(0, 10));
    if (e) { e.revenue += Number(s.amount ?? s.totalAmount ?? s.price ?? 0); e.liters += Number(s.liters ?? s.volumeL ?? s.quantityL ?? 0); }
  }
  const byDay = Array.from(dailyMap.values());

  const overviewData = {
    devices: rawDevices.map((d) => ({
      id: d.id, publicName: d.publicName, serialNumber: d.serialNumber, city: d.city ?? d.organization?.name ?? null,
      status: d.status, currentTempC: d.currentTempC ?? null, currentLevelL: d.currentLevelL ?? null, tankCapacityL: d.tankCapacityL ?? 200,
      lastHeartbeatAt: d.lastHeartbeatAt ?? null, lastCleaningAt: d.lastCleaningAt ?? null, doorOpen: d.doorOpen ?? false,
    })),
    alerts: rawAlerts.map((a) => ({
      id: a.id, deviceId: a.deviceId, deviceName: a.device?.publicName ?? 'Automat',
      message: a.message, severity: a.severity, isResolved: a.isResolved, createdAt: a.createdAt, resolvedAt: a.resolvedAt ?? null,
    })),
    sales: { totalRevenue: byDay.reduce((a, x) => a + x.revenue, 0), totalLiters: byDay.reduce((a, x) => a + x.liters, 0), count, byDay },
  } as unknown as OrgOverview;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <header className="lg:hidden sticky top-0 z-20 bg-white border-b px-4 py-3 flex justify-between items-center">
        <div>
          <p className="text-sm font-bold">Panou Super Admin</p>
          <div className="flex gap-3 text-xs text-blue-600"><a href="#top">Prezentare</a><a href="#adauga">Adaugă automat</a></div>
        </div>
        <LogoutButton />
      </header>

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r p-4 justify-between">
        <div>
          <Link href="/" className="text-lg font-bold">Vender-<span className="text-blue-600">MLK</span></Link>
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold">Panou Super Admin</p>
          <nav className="mt-4 space-y-1 text-sm">
            <a href="#top" className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 font-semibold text-blue-700"><DIcon name="dashboard" className="h-4 w-4" /> Prezentare</a>
            <a href="#adauga" className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-600 hover:bg-slate-50"><DIcon name="plus" className="h-4 w-4" /> Adaugă automat</a>
          </nav>
        </div>
        <div className="border-t pt-3 space-y-2">
          <p className="text-xs font-semibold truncate">{dbUser.fullName ?? dbUser.email}</p>
          <div className="flex gap-2"><Link href="/" className="flex-1 rounded-xl border px-3 py-1.5 text-center text-xs">Site</Link><LogoutButton /></div>
        </div>
      </aside>

      <main id="top" className="flex-1 lg:pl-64 p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex justify-end"><AutoRefresh seconds={15} /></div>
        <OrgOverviewView firstName={dbUser.fullName?.split(' ')[0] ?? 'Admin'} orgName="Toate Fermele (Global)" role="ORG_OWNER" data={overviewData} now={now} />
        <Card className="scroll-mt-16">
          <CardHeader title="Adaugă un Automat Nou (Vender)" />
          <div id="adauga" className="p-4">
            <CreateDeviceForm organizations={organizations.map((o) => ({ id: o.id, name: o.name }))} />
          </div>
        </Card>
      </main>
    </div>
  );
}
