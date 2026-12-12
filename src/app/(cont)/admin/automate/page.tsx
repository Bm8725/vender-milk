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

export default async function AdminAutomatePage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const rawDevices = await db.device.findMany({
    include: { organization: true },
    orderBy: { createdAt: 'desc' },
  });

  const now = Date.now();
  const devices: (DeviceView & { latitude: number | null; longitude: number | null })[] = rawDevices.map((d) => ({
    id: d.id,
    publicName: d.publicName,
    serialNumber: d.serialNumber,
    firmwareVersion: d.firmwareVersion,
    city: d.city ?? d.organization?.name ?? null,
    address: d.address ?? null,
    status: d.status,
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
  }));

  const mappedCount = devices.filter((d) => d.latitude != null && d.longitude != null).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex justify-end"><AutoRefresh seconds={15} /></div>

        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la Super Admin' }}
          title={`Toate automatele (${devices.length})`}
          subtitle="Monitorizare globală în timp real și hartă GPS"
          actions={
            <Link href="/admin#adauga" className={btn.primary}>
              <DIcon name="plus" className="h-4 w-4" /> Adaugă automat
            </Link>
          }
        />

        <Card>
          <CardHeader
            title="Harta rețelei de automate"
            hint={`${mappedCount} din ${devices.length} automate au coordonate GPS`}
          />
          <DevicesMap devices={devices} />
        </Card>

        {devices.length === 0 ? (
          <EmptyState icon="machine" title="Niciun automat în sistem" text="Adaugă primul automat din panoul principal." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {devices.map((d) => (
              <DeviceCard key={d.id} d={d} href={`/cont/automate/${d.id}`} now={now} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
