import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { TankGauge } from '@/components/dashboard/charts';
import AlertList from '@/components/dashboard/AlertList';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader, PageHeader, StatusPill, btn, inputCls } from '@/components/dashboard/ui';
import { fmtNum, timeAgo } from '@/lib/format';
import type { AlertView, DeviceStatus } from '@/modules/dashboard/types';

export default async function AutomatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser) redirect('/login');

  const isAdmin = dbUser.role === 'SUPER_ADMIN';
  const isOwner = isAdmin || dbUser.role === 'ORG_OWNER';
  const backHref = isAdmin ? '/admin' : '/cont';

  const [device, organizations] = await Promise.all([
    db.device.findUnique({
      where: { id },
      include: { organization: true, alerts: { orderBy: { createdAt: 'desc' }, take: 15 } },
    }),
    isAdmin ? db.organization.findMany({ orderBy: { name: 'asc' } }) : Promise.resolve([]),
  ]);

  if (!device || (!isAdmin && device.organizationId !== dbUser.organizationId)) notFound();

  // 1. Acțiune rapidă: Schimbare Status (Online / Mentenanță / Stoc Epuizat)
  async function setDeviceStatus(formData: FormData) {
    'use server';
    const status = formData.get('status') as DeviceStatus;
    if (!status) return;
    await db.device.update({ where: { id }, data: { status } });
    revalidatePath(`/cont/automate/${id}`);
  }

  // 2. Acțiune rapidă: Marcare Igienizare DSV acum
  async function markCleanedNow() {
    'use server';
    await db.device.update({
      where: { id },
      data: { lastCleaningAt: new Date(), status: 'ONLINE' },
    });
    revalidatePath(`/cont/automate/${id}`);
  }

  // 3. Acțiune: Configurare Tehnică, Coordonate GPS & Alocare Fermă
  async function updateTechnicalConfig(formData: FormData) {
    'use server';
    const tankCapacityL = Number(formData.get('tankCapacityL')) || 200;
    const latRaw = formData.get('latitude') as string;
    const lngRaw = formData.get('longitude') as string;
    const orgId = formData.get('organizationId') as string;

    await db.device.update({
      where: { id },
      data: {
        tankCapacityL,
        latitude: latRaw ? Number(latRaw) : null,
        longitude: lngRaw ? Number(lngRaw) : null,
        ...(isAdmin ? { organizationId: orgId || null } : {}),
      },
    });
    revalidatePath(`/cont/automate/${id}`);
  }

  const now = Date.now();
  const pct = device.currentLevelL != null && device.tankCapacityL > 0 ? Math.round((device.currentLevelL / device.tankCapacityL) * 100) : null;
  const lastHb = device.lastHeartbeatAt ? device.lastHeartbeatAt.toISOString() : null;
  const lastClean = device.lastCleaningAt ? device.lastCleaningAt.toISOString() : null;

  const alerts: AlertView[] = device.alerts.map((a) => ({
    id: a.id,
    deviceId: device.id,
    deviceName: device.publicName,
    code: a.code,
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
          subtitle={`${device.serialNumber} · Firmware ${device.firmwareVersion} · ${device.organization?.name ?? 'Nealocat'}`}
          actions={<StatusPill status={device.status} />}
        />

        {/* Telemetrie Live */}
        <Card>
          <CardHeader title="Telemetrie Live" hint={`Ultimul semnal: ${timeAgo(lastHb, now)}`} />
          <div className="p-5 flex flex-wrap items-center gap-6">
            <TankGauge level={device.currentLevelL} capacity={device.tankCapacityL} className="h-24 w-16 shrink-0" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1">
              <div><p className="text-xs text-slate-500 uppercase">Temperatură</p><p className="text-2xl font-bold mt-1">{device.currentTempC != null ? `${fmtNum(device.currentTempC)} °C` : '—'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Nivel Lapte</p><p className="text-2xl font-bold mt-1">{pct != null ? `${pct}% (${Math.round(device.currentLevelL!)} / ${device.tankCapacityL} L)` : '—'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Ușă</p><p className="text-lg font-semibold mt-1">{device.doorOpen ? 'Deschisă' : 'Închisă'}</p></div>
              <div><p className="text-xs text-slate-500 uppercase">Igienizare DSV</p><p className="text-sm font-semibold mt-1.5">{lastClean ? timeAgo(lastClean, now) : 'Neînregistrată'}</p></div>
            </div>
          </div>
        </Card>

        {/* Operațiuni & Service (Disponibil și pentru Operator) */}
        <Card>
          <CardHeader title="Operațiuni, Service & Igienizare" hint="Modificările se sincronizează cu automatul la următorul semnal" />
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <form action={setDeviceStatus} className="flex flex-wrap gap-2">
              <button name="status" value="ONLINE" type="submit" className={device.status === 'ONLINE' ? btn.primary : btn.secondary}>
                Online (Activ)
              </button>
              <button name="status" value="MAINTENANCE" type="submit" className={device.status === 'MAINTENANCE' ? btn.primary : btn.secondary}>
                Mentenanță / Service
              </button>
              <button name="status" value="OUT_OF_STOCK" type="submit" className={device.status === 'OUT_OF_STOCK' ? btn.primary : btn.secondary}>
                Stoc Epuizat
              </button>
            </form>

            <form action={markCleanedNow}>
              <button type="submit" className={btn.secondary}>
                Marchează igienizat acum
              </button>
            </form>
          </div>
        </Card>

        {/* Setări Comerciale & Tehnice (Doar Proprietar / Admin) */}
        {isOwner && (
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Preț & Afișare Publică" />
              <div className="p-5">
                <DeviceSettingsForm
                  deviceId={device.id}
                  defaults={{
                    publicName: device.publicName,
                    city: device.city ?? null,
                    address: device.address ?? null,
                    milkPricePerLiter: device.milkPricePerLiter ? Number(device.milkPricePerLiter) : null,
                    isPublicOnMap: Boolean(device.isPublicOnMap),
                  }}
                />
              </div>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader title="Parametri Tehnici & Hartă GPS" />
                <form action={updateTechnicalConfig} className="p-5 space-y-4">
                  {isAdmin && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Fermă Alocată</label>
                      <select name="organizationId" defaultValue={device.organizationId ?? ''} className={inputCls}>
                        <option value="">— Nealocat —</option>
                        {organizations.map((o) => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Capacitate Tanc (Litri)</label>
                    <input name="tankCapacityL" type="number" step="10" defaultValue={device.tankCapacityL} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Latitudine GPS</label>
                      <input name="latitude" type="number" step="any" defaultValue={device.latitude ?? ''} placeholder="44.925" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Longitudine GPS</label>
                      <input name="longitude" type="number" step="any" defaultValue={device.longitude ?? ''} placeholder="25.456" className={inputCls} />
                    </div>
                  </div>
                  <button type="submit" className={btn.primary}>Salvează parametri</button>
                </form>
              </Card>

              <Card>
                <CardHeader title="Securitate & Cheie API" />
                <div className="p-5">
                  <RotateKeyPanel deviceId={device.id} />
                </div>
              </Card>
            </div>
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
