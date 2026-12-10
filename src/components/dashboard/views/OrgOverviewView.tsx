/**
 * src/components/dashboard/views/OrgOverviewView.tsx
 * Prezentarea fermei (proprietar și angajat). Angajatul nu vede sume de bani.
 */
import Link from 'next/link';
import type { OrgOverview, UserRole } from '@/modules/dashboard/types';
import { CLEANING_WARN_HOURS, fmtInt, fmtLiters, fmtMoney, hoursSince } from '@/lib/format';
import AlertList from '../AlertList';
import { BarChart } from '../charts';
import DeviceCard from '../DeviceCard';
import { DIcon } from '../icons';
import { Card, CardHeader, EmptyState, PageHeader, STATUS_META, StatCard, btn } from '../ui';
import type { DeviceStatus } from '@/modules/dashboard/types';

const ORDER: DeviceStatus[] = ['ONLINE', 'ALERT', 'OUT_OF_STOCK', 'MAINTENANCE', 'OFFLINE'];

export default function OrgOverviewView({
  firstName, orgName, role, data, now = Date.now(),
}: { firstName: string; orgName: string; role: UserRole; data: OrgOverview; now?: number }) {
  const { devices, alerts, sales } = data;
  const owner = role !== 'ORG_OPERATOR';
  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const counts = Object.fromEntries(ORDER.map((s) => [s, devices.filter((d) => d.status === s).length])) as Record<DeviceStatus, number>;
  const withLevel = devices.filter((d) => d.currentLevelL != null && d.tankCapacityL > 0);
  const avgLevel = withLevel.length ? Math.round(withLevel.reduce((s, d) => s + (d.currentLevelL! / d.tankCapacityL) * 100, 0) / withLevel.length) : null;
  const cleaningDue = devices.filter((d) => { const h = hoursSince(d.lastCleaningAt, now); return h === null || h > CLEANING_WARN_HOURS; }).length;
  const today = new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  return (
    <>
      <PageHeader
        title={`Bună, ${firstName}`}
        subtitle={<><span className="capitalize">{today}</span> · {orgName}</>}
        actions={owner ? <Link href="/cont/vanzari" className={btn.secondary}><DIcon name="chart" className="h-4 w-4" /> Raport vânzări</Link> : undefined}
      />

      {devices.length === 0 ? (
        <EmptyState
          icon="machine"
          title="Nu ai încă automate în cont"
          text="Automatele sunt alocate de echipa Vender-MLK. Imediat ce primești unul, îl vezi aici, cu starea în timp real."
          action={<Link href="/cerere-oferta" className={btn.primary}>Cere o ofertă</Link>}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Automate online" value={`${online} / ${devices.length}`} icon="machine" tone={online === devices.length ? 'emerald' : 'amber'} hint={devices.length - online > 0 ? `${devices.length - online} necesită atenție` : 'Toate funcționează'} />
            <StatCard label="Alerte active" value={alerts.length} icon="bell" tone={alerts.length ? 'red' : 'emerald'} hint={alerts.length ? 'Verifică lista din dreapta' : 'Nicio problemă acum'} />
            {owner && sales ? (
              <>
                <StatCard label="Litri vânduți" value={fmtLiters(sales.totalLiters)} icon="drop" hint={`Ultimele 14 zile · ${fmtInt(sales.count)} vânzări`} />
                <StatCard label="Venit" value={fmtMoney(sales.totalRevenue)} icon="chart" tone="emerald" hint="Ultimele 14 zile" />
              </>
            ) : (
              <>
                <StatCard label="Nivel mediu în tancuri" value={avgLevel != null ? `${avgLevel}%` : '—'} icon="drop" tone={avgLevel != null && avgLevel < 25 ? 'amber' : 'blue'} hint="Toate automatele" />
                <StatCard label="Igienizări de făcut" value={cleaningDue} icon="shield" tone={cleaningDue ? 'amber' : 'emerald'} hint={`Mai vechi de ${CLEANING_WARN_HOURS} h`} />
              </>
            )}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <Card>
                <CardHeader
                  title="Automatele tale"
                  hint="Starea în timp real"
                  action={<Link href="/cont/automate" className="text-sm font-semibold text-blue-700 hover:underline">Vezi toate</Link>}
                />
                <div className="px-5 pt-4">
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Distribuția stărilor">
                    {ORDER.filter((s) => counts[s] > 0).map((s) => (
                      <span key={s} className={STATUS_META[s].dot} style={{ width: `${(counts[s] / devices.length) * 100}%` }} title={`${STATUS_META[s].label}: ${counts[s]}`} />
                    ))}
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                    {ORDER.filter((s) => counts[s] > 0).map((s) => (
                      <li key={s} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${STATUS_META[s].dot}`} />{STATUS_META[s].label} <b className="text-slate-900">{counts[s]}</b></li>
                    ))}
                  </ul>
                </div>
                <div className="grid gap-4 p-5 md:grid-cols-2">
                  {devices.slice(0, 6).map((d) => <DeviceCard key={d.id} d={d} href={`/cont/automate/${d.id}`} now={now} />)}
                </div>
              </Card>

              {owner && sales && (
                <Card>
                  <CardHeader title="Venit pe zile" hint="Ultimele 14 zile, în lei" />
                  <div className="p-5">
                    <BarChart label="Venit pe zile" valueSuffix=" lei" data={sales.byDay.map((d) => ({ key: d.date, value: Math.round(d.revenue) }))} />
                  </div>
                </Card>
              )}
            </div>

            <Card className="h-fit">
              <CardHeader
                title="Alerte active"
                hint={alerts.length ? `${alerts.length} necesită atenție` : undefined}
                action={<Link href="/cont/alerte" className="text-sm font-semibold text-blue-700 hover:underline">Toate</Link>}
              />
              <AlertList alerts={alerts} compact now={now} deviceHref={(id) => `/cont/automate/${id}`} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}