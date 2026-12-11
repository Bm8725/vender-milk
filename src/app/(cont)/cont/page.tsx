import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import LogoutButton from './LogoutButton';
import OrgOverviewView from '@/components/dashboard/views/OrgOverviewView';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';
import { Card, CardHeader, btn, inputCls } from '@/components/dashboard/ui';
import { DIcon } from '@/components/dashboard/icons';
import type { OrgOverview } from '@/modules/dashboard/types';

export default async function ContPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.upsert({
    where: { email: session.user.email },
    update: { fullName: session.user.name || undefined },
    create: { id: session.user.id, email: session.user.email, fullName: session.user.name || 'Partener', role: 'ORG_OWNER' },
    include: { organization: { include: { devices: true, users: true } } },
  });

  if (dbUser.role === 'SUPER_ADMIN') redirect('/admin');

  async function createFarm(fd: FormData) {
    'use server';
    const name = (fd.get('name') as string)?.trim();
    if (!name) return;
    const org = await db.organization.create({ data: { name, cui: (fd.get('cui') as string)?.trim() || null, billingEmail: dbUser.email } });
    await db.user.update({ where: { id: dbUser.id }, data: { organizationId: org.id, role: 'ORG_OWNER' } });
    revalidatePath('/cont');
  }

  async function inviteEmployee(fd: FormData) {
    'use server';
    const email = (fd.get('email') as string)?.trim().toLowerCase();
    if (!email || !dbUser.organizationId) return;
    await db.user.upsert({
      where: { email },
      update: { organizationId: dbUser.organizationId, role: 'ORG_OPERATOR' },
      create: { email, organizationId: dbUser.organizationId, role: 'ORG_OPERATOR' },
    });
    revalidatePath('/cont');
  }

  if (!dbUser.organization) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <form action={createFarm} className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Configurează-ți Ferma</h1>
          <input name="name" required placeholder="Nume Fermă / Firmă *" className={inputCls} />
          <input name="cui" placeholder="CUI (opțional)" className={inputCls} />
          <button type="submit" className={`w-full ${btn.primary}`}>Salvează</button>
        </form>
      </div>
    );
  }

  const org = dbUser.organization;
  const isOwner = dbUser.role === 'ORG_OWNER';
  const [rawAlerts, rawSales] = await Promise.all([
    db.deviceAlert.findMany({ where: { isResolved: false, device: { organizationId: org.id } }, include: { device: true }, orderBy: { createdAt: 'desc' } }),
    db.saleLog.findMany({ where: { device: { organizationId: org.id } }, take: 2000 }),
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
    devices: org.devices.map((d) => ({
      id: d.id, publicName: d.publicName, serialNumber: d.serialNumber, city: d.city ?? null, status: d.status,
      currentTempC: d.currentTempC ?? null, currentLevelL: d.currentLevelL ?? null, tankCapacityL: d.tankCapacityL ?? 200,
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
          <p className="text-sm font-bold truncate">{org.name}</p>
          <div className="flex gap-3 text-xs text-blue-600"><a href="#top">Prezentare</a>{isOwner && <><a href="#setari">Setări</a><a href="#echipa">Echipă</a></>}</div>
        </div>
        <LogoutButton />
      </header>

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r p-4 justify-between">
        <div>
          <Link href="/" className="text-lg font-bold">Vender-<span className="text-blue-600">MLK</span></Link>
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold truncate">{org.name}</p>
          <nav className="mt-4 space-y-1 text-sm">
            <a href="#top" className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 font-semibold text-blue-700"><DIcon name="dashboard" className="h-4 w-4" /> Prezentare</a>
            {isOwner && <a href="#setari" className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-600 hover:bg-slate-50"><DIcon name="machine" className="h-4 w-4" /> Setări ({org.devices.length})</a>}
            {isOwner && <a href="#echipa" className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-600 hover:bg-slate-50"><DIcon name="users" className="h-4 w-4" /> Echipă ({org.users.length})</a>}
          </nav>
        </div>
        <div className="border-t pt-3 space-y-2">
          <p className="text-xs font-semibold truncate">{dbUser.fullName ?? dbUser.email}</p>
          <div className="flex gap-2"><Link href="/" className="flex-1 rounded-xl border px-3 py-1.5 text-center text-xs">Site</Link><LogoutButton /></div>
        </div>
      </aside>

      <main id="top" className="flex-1 lg:pl-64 p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex justify-end"><AutoRefresh seconds={15} /></div>
        <OrgOverviewView firstName={dbUser.fullName?.split(' ')[0] ?? 'Partener'} orgName={org.name} role={dbUser.role} data={overviewData} now={now} />

        {isOwner && org.devices.map((d) => (
          <Card key={d.id} className="scroll-mt-16" >
            <CardHeader title={`${d.publicName} · ${d.serialNumber}`} />
            <div id="setari" className="p-4 grid lg:grid-cols-2 gap-6">
              <DeviceSettingsForm deviceId={d.id} defaults={{ publicName: d.publicName, city: d.city ?? null, address: d.address ?? null, milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null, isPublicOnMap: Boolean(d.isPublicOnMap) }} />
              <RotateKeyPanel deviceId={d.id} />
            </div>
          </Card>
        ))}

        {isOwner && (
          <Card>
            <CardHeader title={`Echipă (${org.users.length})`} />
            <div id="echipa" className="p-4 space-y-4">
              <form action={inviteEmployee} className="flex flex-col sm:flex-row gap-3">
                <input type="email" name="email" required placeholder="Email angajat" className={inputCls} />
                <button type="submit" className={btn.primary}>Adaugă operator</button>
              </form>
              <ul className="divide-y text-sm">
                {org.users.map((u) => (
                  <li key={u.id} className="py-2 flex justify-between"><span>{u.fullName ?? u.email}</span><span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{u.role === 'ORG_OWNER' ? 'Proprietar' : 'Operator'}</span></li>
                ))}
              </ul>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
