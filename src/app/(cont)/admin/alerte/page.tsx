import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import AlertList from '@/components/dashboard/AlertList';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { Card, CardHeader, PageHeader, btn } from '@/components/dashboard/ui';
import type { AlertView } from '@/modules/dashboard/types';

export default async function AdminAlertePage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  async function resolveAlert(formData: FormData) {
    'use server';
    const alertId = formData.get('alertId') as string;
    if (!alertId) return;
    await db.deviceAlert.update({
      where: { id: alertId },
      data: { isResolved: true, resolvedAt: new Date() },
    });
    revalidatePath('/admin/alerte');
    revalidatePath('/admin');
  }

  const rawAlerts = await db.deviceAlert.findMany({
    include: { device: { include: { organization: true } } },
    orderBy: [{ isResolved: 'asc' }, { createdAt: 'desc' }],
    take: 50,
  });

  const now = Date.now();
  const activeAlerts = rawAlerts.filter((a) => !a.isResolved);

  const alerts: AlertView[] = rawAlerts.map((a) => ({
    id: a.id,
    deviceId: a.deviceId,
    deviceName: `${a.device.publicName}${a.device.organization ? ` (${a.device.organization.name})` : ''}`,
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
          back={{ href: '/admin', label: 'Înapoi la Super Admin' }}
          title={`Alerte sistem (${activeAlerts.length} active)`}
          subtitle="Monitorizare și rezolvare incidente tehnice"
        />

        {activeAlerts.length > 0 && (
          <Card>
            <CardHeader title="Acțiuni rapide alerte active" hint="Confirmă remedierea problemei în teren" />
            <div className="divide-y divide-slate-100">
              {activeAlerts.map((a) => (
                <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {a.device.publicName} · <span className="text-red-600">{a.code}</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{a.message}</p>
                  </div>
                  <form action={resolveAlert}>
                    <input type="hidden" name="alertId" value={a.id} />
                    <button type="submit" className={btn.secondary}>Marchează rezolvată</button>
                  </form>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card>
          <CardHeader title="Istoric complet alerte (ultimele 50)" />
          <AlertList alerts={alerts} now={now} deviceHref={(id) => `/cont/automate/${id}`} />
        </Card>
      </main>
    </div>
  );
}
