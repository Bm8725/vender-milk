import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AlertList from '@/components/dashboard/AlertList';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader, PageHeader, StatusPill } from '@/components/dashboard/ui';
import { fmtNum, timeAgo } from '@/lib/format';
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
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex justify-end"><AutoRefresh seconds={15} /></div>

        <PageHeader
          back={{ href: backHref, label: isAdmin ? 'Înapoi la Super Admin' : 'Înapoi la fermă' }}
          title={device.publicName}
          subtitle={`${device.serialNumber} · ${device.organization?.name ?? 'Nealocat'}`}
          actions={<StatusPill status={device.status} />}
        />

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
            <Card>
              <CardHeader title="Setări Automat" />
              <div className="p-5">
                <DeviceSettingsForm deviceId={device.id} defaults={{ publicName: device.publicName, city: device.city ?? null, address: device.address ?? null, milkPricePerLiter: device.milkPricePerLiter ? Number(device.milkPricePerLiter) : null, isPublicOnMap: Boolean(device.isPublicOnMap) }} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Securitate & Cheie API" />
              <div className="p-5">
                <RotateKeyPanel deviceId={device.id} />
              </div>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader title={`Istoric alerte (${alerts.length})`} />
          <AlertList alerts={alerts} now={now} />
        </Card>
      </main>
    </div>
  );
}
