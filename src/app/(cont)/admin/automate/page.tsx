/***
 * src/app/(cont)/admin/automate/page.tsx
 * Toate automatele (Super Admin): hartă + carduri, cu starea efectivă (oprit > status setat)
 */
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import DeviceCard from '@/components/dashboard/DeviceCard';
import DevicesMap from '@/components/dashboard/DevicesMap';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader, EmptyState, PageHeader, btn } from '@/components/dashboard/ui';
import { DIcon } from '@/components/dashboard/icons';
import type { DeviceView } from '@/modules/dashboard/types';

export const dynamic = 'force-dynamic';

type StopReason = 'platform' | 'farm' | 'device';

const STOP_LABEL: Record<StopReason, string> = {
  platform: 'Platformă oprită',
  farm: 'Fermă suspendată',
  device: 'Oprit de administrator',
};

function stopReasonOf(
  d: { masterEnabled: boolean },
  org: { isSuspended: boolean } | null | undefined,
  platformStopped: boolean,
): StopReason | null {
  if (platformStopped) return 'platform';
  if (org?.isSuspended) return 'farm';
  if (!d.masterEnabled) return 'device';
  return null;
}

type SP = { filtru?: string };

export default async function AdminAutomatePage({ searchParams }: { searchParams: Promise<SP> }) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const sp = await searchParams;
  const filter = sp.filtru === 'oprite' ? 'oprite' : sp.filtru === 'online' ? 'online' : '';

  const [rawDevices, platform] = await Promise.all([
    db.device.findMany({
      include: { organization: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
  ]);
  const platformStopped = platform?.allDevicesStopped ?? false;

  const now = Date.now();

  const all = rawDevices.map((d) => {
    const reason = stopReasonOf(d, d.organization, platformStopped);
    const view: DeviceView & { latitude: number | null; longitude: number | null } = {
      id: d.id,
      publicName: d.publicName,
      serialNumber: d.serialNumber,
      firmwareVersion: d.firmwareVersion,
      city: d.city ?? d.organization?.name ?? null,
      address: d.address ?? null,
      // Oprit = nu funcționează, indiferent de statusul setat
      status: (reason ? 'OFFLINE' : d.status) as DeviceView['status'],
      milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
      isPublicOnMap: d.isPublicOnMap,
      organizationId: d.organizationId ?? null,
      organizationName: d.organization?.name ?? null,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
      currentTempC: d.currentTempC ?? null,
      currentLevelL: d.currentLevelL ?? null,
      tankCapacityL: d.tankCapacityL,
      lastHeartbeatAt: d.lastHeartbeatAt ? d.lastHeartbeatAt.toISOString() : null,
      lastCleaningAt: d.lastCleaningAt ? d.lastCleaningAt.toISOString() : null,
      doorOpen: d.doorOpen,
    };
    return { view, reason };
  });

  const total = all.length;
  const stoppedCount = all.filter((x) => x.reason).length;
  const onlineCount = all.filter((x) => !x.reason && x.view.status === 'ONLINE').length;
  const otherCount = total - stoppedCount - onlineCount;

  const shown = all.filter((x) =>
    filter === 'oprite' ? x.reason : filter === 'online' ? !x.reason && x.view.status === 'ONLINE' : true,
  );

  const mapDevices = all.map((x) => x.view);
  const mappedCount = mapDevices.filter((d) => d.latitude != null && d.longitude != null).length;

  const kpis: [string, number, string][] = [
    ['Total automate', total, 'text-slate-900'],
    ['Online', onlineCount, 'text-emerald-700'],
    ['Oprite', stoppedCount, stoppedCount > 0 ? 'text-red-600' : 'text-slate-900'],
    ['Alte stări', otherCount, 'text-slate-900'],
  ];

  const tab = (key: '' | 'online' | 'oprite', label: string, count: number) => (
    <Link
      href={key ? `/admin/automate?filtru=${key}` : '/admin/automate'}
      aria-current={filter === key ? 'page' : undefined}
      className={
        'whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition duration-150 active:scale-95 ' +
        (filter === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')
      }
    >
      {label} <span className="tabular-nums text-slate-400">{count}</span>
    </Link>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <div className="flex justify-end">
          <AutoRefresh seconds={15} />
        </div>

        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la Super Admin' }}
          title={`Toate automatele (${total})`}
          subtitle="Monitorizare globală în timp real și hartă GPS"
          actions={
            <Link href="/admin/automate/adauga" className={`${btn.primary} transition duration-150 active:scale-[0.97]`}>
              <DIcon name="plus" className="h-4 w-4" /> Adaugă automat
            </Link>
          }
        />

        {platformStopped && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-semibold">Platforma este oprită</p>
            <p className="mt-0.5">
              Toate automatele sunt oprite.{' '}
              <Link href="/admin?tab=setari" className="font-medium underline underline-offset-2">
                Mergi la Setări platformă
              </Link>
            </p>
          </div>
        )}

        {/* Indicatori */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
          {kpis.map(([label, value, tone], i) => (
            <div
              key={label}
              className={`px-5 py-4 ${i % 2 === 1 ? 'border-l border-slate-200 sm:border-l-0' : ''} ${i > 1 ? 'border-t border-slate-200 sm:border-t-0' : ''}`}
            >
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight ${tone}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <Card>
          <CardHeader
            title="Harta rețelei de automate"
            hint={`${mappedCount} din ${total} automate au coordonate GPS`}
          />
          <DevicesMap devices={mapDevices} />
        </Card>

        {/* Filtre */}
        <nav aria-label="Filtru automate" className="max-w-full overflow-x-auto">
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            {tab('', 'Toate', total)}
            {tab('online', 'Online', onlineCount)}
            {tab('oprite', 'Oprite', stoppedCount)}
          </div>
        </nav>

        {total === 0 ? (
          <EmptyState icon="machine" title="Niciun automat în sistem" text="Adaugă primul automat din panoul principal." />
        ) : shown.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Niciun automat nu se potrivește filtrului.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(({ view, reason }) => (
              <div
                key={view.id}
                className={`flex flex-col overflow-hidden rounded-2xl ${reason ? 'ring-1 ring-red-200' : ''}`}
              >
                <div className={reason ? 'opacity-80' : ''}>
                  <DeviceCard d={view} href={`/cont/automate/${view.id}`} now={now} />
                </div>
                {reason && (
                  <Link
                    href={`/cont/automate/${view.id}`}
                    className="flex items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 active:bg-red-200"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-red-600" aria-hidden="true" />
                      Oprit
                    </span>
                    <span className="font-medium">{STOP_LABEL[reason]}</span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}