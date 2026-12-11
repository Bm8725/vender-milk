import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AlertList from '@/components/dashboard/AlertList';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader, PageHeader, StatusPill } from '@/components/dashboard/ui';
import { DIcon } from '@/components/dashboard/icons';
import { fmtNum, timeAgo } from '@/lib/format';
import LogoutButton from '../../LogoutButton';
import type { AlertView } from '@/modules/dashboard/types';

export default async function AutomatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser) redirect('/login');

  const isAdmin = dbUser.role === 'SUPER_ADMIN';
  const isOwner = isAdmin || dbUser.role === 'ORG_OWNER';
  const backHref = isAdmin ? '/admin' : '/cont';

  const device = await db.device.findUnique({
    where: { id },
    include: { organization: true, alerts: { orderBy: { createdAt: 'desc' }, take: 15 } },
  });

  if (!device || (!isAdmin && device.organizationId !== dbUser.organizationId)) notFound();

  const now = Date.now();
  const pct = device.currentLevelL != null && device.tankCapacityL > 0 ? Math.round((device.currentLevelL / device.tankCapacityL) * 100) : null;
  const lastHb = device.lastHeartbeatAt ? device.lastHeartbeatAt.toISOString() : null;
  const lastClean = device.lastCleaningAt ? device.lastCleaningAt.toISOString() : null;

  const alerts: AlertView[] = device.alerts.map((a) => ({
    id: a.id,
    deviceId: device.id,
    deviceName: device.publicName,
    code: (a as any).code ?? 'ALERT',
    message: a.message,
    severity: a.severity,
    isResolved: a.isResolved,
    createdAt: a.createdAt.toISOString(),
    resolvedAt: a.resolvedAt ? a.resolvedAt.toISOString() : null,
  }));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r p-4 justify-between">
        <div>
          <Link href="/" className="text-lg font-bold">Vender-<span className="text-blue-600">MLK</span></Link>
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold">{isAdmin ? 'Panou Super Admin' : (device.organization?.name ?? 'Cont')}</p>
          <nav className="mt-4 space-y-1 text-sm">
            <Link href={backHref} className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-600 hover:bg-slate-50"><DIcon name="dashboard" className="h-4 w-4" /> Prezentare</Link>
            <Link href="/cont/automate" className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 font-semibold text-blue-700"><DIcon name="machine" className="h-4 w-4" /> Automate</Link>
          </nav>
        </div>
        <div className="border-t pt-3 flex gap-2"><Link href="/" className="flex-1 rounded-xl border px-3 py-1.5 text-center text-xs">Site</Link><LogoutButton /></div>
      </aside>

      <main className="flex-1 lg:pl-64 p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex justify-end"><AutoRefresh seconds={15} /></div>
        <PageHeader back={{ href: backHref, label: isAdmin ? 'Înapoi la Super Admin' : 'Înapoi la fermă' }} title={device.publicName} subtitle={`${device.serialNumber} · ${device.organization?.name ?? 'Nealocat'}`} actions={<StatusPill status={device.status} />} />

        <Card>
          <CardHeader title="Telemetrie Live" hint={`Ultimul semnal: ${timeAgo(lastHb, now)}`} />
          <div className="p-5 flex flex-wrap items-center gap-6">
            <TankGauge level={device.currentLevelL} capacity={device.tankCapacityL} className="h-24 w-16 shrink-0" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1">
              <div><p className="text-xs text-slate-500 uppercase">Temperatură</p><p className="text-2xl font-bold mt-1">{device.currentTempC != null ? `${fmtNum(device.currentTempC)} °C` : '—'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Nivel Lapte</p><p className="text-2xl font-bold mt-1">{pct != null ? `${pct}% (${Math.round(device.currentLevelL!)} L)` : '—'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Ușă</p><p className="text-lg font-semibold mt-1">{device.doorOpen ? 'Deschisă' : 'Închisă'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Igienizare</p><p className="text-sm font-semibold mt-1.5">{lastClean ? timeAgo(lastClean, now) : 'Niciodată'}</p></div>
            </div>
          </div>
        </Card>

        {isOwner && (
          <div className="grid lg:grid-cols-2 gap-6">
            <Card><CardHeader title="Setări Automat" /><div className="p-5"><DeviceSettingsForm deviceId={device.id} defaults={{ publicName: device.publicName, city: device.city ?? null, address: device.address ?? null, milkPricePerLiter: device.milkPricePerLiter ? Number(device.milkPricePerLiter) : null, isPublicOnMap: Boolean(device.isPublicOnMap) }} /></div></Card>
            <Card><CardHeader title="Securitate & Cheie API" /><div className="p-5"><RotateKeyPanel deviceId={device.id} /></div></Card>
          </div>
        )}

        <Card><CardHeader title={`Istoric alerte (${alerts.length})`} /><AlertList alerts={alerts} now={now} /></Card>
      </main>
    </div>
  );
}
