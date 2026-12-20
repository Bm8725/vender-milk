/**
 * src/app/(cont)/admin/vanzari/page.tsx
 * Vânzări — dashboard pentru SUPER_ADMIN: comenzi online (magazin) + vânzări automate (IoT).
 * Totul se calculează pe server, direct din Prisma.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Vânzări | Admin vendormilk.online',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

/* ---------- config ---------- */

const RANGES = [
  { key: '7', label: '7 zile', days: 7 },
  { key: '30', label: '30 zile', days: 30 },
  { key: '90', label: '90 zile', days: 90 },
  { key: '365', label: '12 luni', days: 365 },
  { key: 'all', label: 'Tot', days: null },
] as const;

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'În așteptare',
  PENDING_PAYMENT: 'Așteaptă plata',
  CONFIRMED: 'Confirmată',
  IN_PRODUCTION: 'În producție',
  SHIPPED: 'Expediată',
  DELIVERED: 'Livrată',
  CANCELLED: 'Anulată',
};

const STATUS_CLS: Record<string, string> = {
  PENDING: 'bg-slate-100 text-slate-700',
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-sky-100 text-sky-800',
  IN_PRODUCTION: 'bg-violet-100 text-violet-800',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

const PAY_STATUS_LABEL: Record<string, string> = {
  UNPAID: 'Neîncasată',
  PAID: 'Încasată',
  FAILED: 'Eșuată',
  REFUNDED: 'Rambursată',
};

const PAY_STATUS_CLS: Record<string, string> = {
  UNPAID: 'text-amber-700',
  PAID: 'text-emerald-700',
  FAILED: 'text-red-700',
  REFUNDED: 'text-slate-500',
};

const METHOD_LABEL: Record<string, string> = { CARD: 'Card online', COD: 'Ramburs' };

/* ---------- helpers ---------- */

const num = (v: unknown) => (v == null ? 0 : Number(v));
const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = (n: number) => n.toLocaleString('ro-RO', { maximumFractionDigits: 0 });
const fmtDate = (d: Date) =>
  d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const monthKey = (d: Date) => d.toISOString().slice(0, 7);

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email;
  if (!email) redirect('/login');
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.role !== 'SUPER_ADMIN' || user.approvalStatus !== 'APPROVED') redirect('/');
  return user;
}

type CurTotals = {
  count: number;
  value: number;
  shipping: number;
  paid: number;
  outstanding: number;
};

/* ---------- small UI pieces ---------- */

function Kpi({
  label,
  value,
  unit,
  hint,
  delta,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  delta?: number | null;
}) {
  return (
    <div className="border border-slate-200 bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
        {value}
        {unit && <span className="ml-1.5 text-xs font-medium text-slate-500">{unit}</span>}
      </p>
      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
        {delta != null && (
          <span
            className={`font-semibold tabular-nums ${delta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}
          >
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
        {hint && <span>{hint}</span>}
      </div>
    </div>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-400">{children}</p>;
}

/* ---------- page ---------- */

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ perioada?: string }>;
}) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const range = RANGES.find((r) => r.key === sp.perioada) ?? RANGES[1];
  const now = new Date();
  const since = range.days ? new Date(now.getTime() - range.days * 86_400_000) : null;
  const prevSince = since && range.days ? new Date(since.getTime() - range.days * 86_400_000) : null;

  const inRange = since ? { gte: since } : undefined;

  const [orders, items, prevGroups, saleAgg, posGroups, topDeviceRows, unpaidInvoices, openRfqs] =
    await Promise.all([
      db.order.findMany({
        where: { createdAt: inRange },
        orderBy: { createdAt: 'desc' },
        take: 10000,
        select: {
          id: true,
          orderNumber: true,
          accessToken: true,
          status: true,
          paymentMethod: true,
          paymentStatus: true,
          subtotal: true,
          shippingCost: true,
          totalAmount: true,
          currency: true,
          contactName: true,
          companyName: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      }),
      db.orderItem.findMany({
        where: { order: { createdAt: inRange, status: { not: 'CANCELLED' } } },
        take: 30000,
        select: {
          productName: true,
          sku: true,
          quantity: true,
          unitPrice: true,
          order: { select: { currency: true } },
        },
      }),
      prevSince && since
        ? db.order.groupBy({
            by: ['currency'],
            where: { createdAt: { gte: prevSince, lt: since }, status: { not: 'CANCELLED' } },
            _sum: { totalAmount: true },
          })
        : Promise.resolve([]),
      db.saleLog.aggregate({
        where: { soldAt: inRange },
        _count: true,
        _sum: { litersDispensed: true, amountPaid: true },
      }),
      db.posPayment.groupBy({
        by: ['status'],
        where: { createdAt: inRange },
        _count: true,
        _sum: { amountRon: true },
      }),
      db.saleLog.groupBy({
        by: ['deviceId'],
        where: { soldAt: inRange },
        _count: true,
        _sum: { amountPaid: true, litersDispensed: true },
        orderBy: { _sum: { amountPaid: 'desc' } },
        take: 5,
      }),
      db.invoice.aggregate({ where: { isPaid: false }, _count: true, _sum: { amount: true } }),
      db.rfq.count({ where: { status: { in: ['NEW', 'IN_REVIEW'] } } }),
    ]);

  const devices = topDeviceRows.length
    ? await db.device.findMany({
        where: { id: { in: topDeviceRows.map((r) => r.deviceId) } },
        select: { id: true, publicName: true, serialNumber: true, city: true },
      })
    : [];
  const deviceById = new Map(devices.map((d) => [d.id, d]));

  /* --- totaluri pe monedă (fără comenzi anulate) --- */
  const byCur = new Map<string, CurTotals>();
  const statusCount: Record<string, number> = {};
  for (const o of orders) {
    statusCount[o.status] = (statusCount[o.status] ?? 0) + 1;
    if (o.status === 'CANCELLED') continue;
    const t = byCur.get(o.currency) ?? { count: 0, value: 0, shipping: 0, paid: 0, outstanding: 0 };
    const total = num(o.totalAmount);
    t.count += 1;
    t.value += total;
    t.shipping += num(o.shippingCost);
    if (o.paymentStatus === 'PAID') t.paid += total;
    else if (o.paymentStatus === 'UNPAID') t.outstanding += total;
    byCur.set(o.currency, t);
  }

  const primary =
    [...byCur.entries()].sort((a, b) => b[1].value - a[1].value)[0]?.[0] ?? 'RON';
  const cur = byCur.get(primary) ?? { count: 0, value: 0, shipping: 0, paid: 0, outstanding: 0 };
  const otherCurrencies = [...byCur.entries()].filter(([c]) => c !== primary);

  const prevValue = num(prevGroups.find((g) => g.currency === primary)?._sum.totalAmount);
  const delta = prevSince && prevValue > 0 ? ((cur.value - prevValue) / prevValue) * 100 : null;
  const avg = cur.count ? cur.value / cur.count : 0;
  const cancelled = statusCount.CANCELLED ?? 0;

  /* --- serie pentru grafic (monedă principală) --- */
  const useMonths = !range.days || range.days > 90;
  const series = new Map<string, number>();
  if (!useMonths && since) {
    for (let t = new Date(since); t <= now; t = new Date(t.getTime() + 86_400_000)) {
      series.set(dayKey(t), 0);
    }
  }
  for (const o of orders) {
    if (o.status === 'CANCELLED' || o.currency !== primary) continue;
    const k = useMonths ? monthKey(o.createdAt) : dayKey(o.createdAt);
    series.set(k, (series.get(k) ?? 0) + num(o.totalAmount));
  }
  const bars = [...series.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const maxBar = Math.max(1, ...bars.map(([, v]) => v));

  /* --- metode de plată --- */
  const methods = new Map<string, { count: number; value: number }>();
  for (const o of orders) {
    if (o.status === 'CANCELLED' || o.currency !== primary) continue;
    const m = methods.get(o.paymentMethod) ?? { count: 0, value: 0 };
    m.count += 1;
    m.value += num(o.totalAmount);
    methods.set(o.paymentMethod, m);
  }

  /* --- top produse (monedă principală) --- */
  const products = new Map<string, { name: string; sku: string; qty: number; value: number }>();
  for (const it of items) {
    if (it.order.currency !== primary) continue;
    const p = products.get(it.sku) ?? { name: it.productName, sku: it.sku, qty: 0, value: 0 };
    p.qty += it.quantity;
    p.value += num(it.unitPrice) * it.quantity;
    products.set(it.sku, p);
  }
  const topProducts = [...products.values()].sort((a, b) => b.value - a.value).slice(0, 8);
  const maxProduct = Math.max(1, ...topProducts.map((p) => p.value));

  /* --- automate --- */
  const iotRevenue = num(saleAgg._sum.amountPaid);
  const iotLiters = num(saleAgg._sum.litersDispensed);
  const iotSales = saleAgg._count;
  const posApproved = posGroups
    .filter((g) => g.status === 'APPROVED' || g.status === 'DISPENSED')
    .reduce((a, g) => a + g._count, 0);
  const posFailed = posGroups.find((g) => g.status === 'FAILED')?._count ?? 0;
  const posPending = posGroups.find((g) => g.status === 'PENDING')?._count ?? 0;

  const recent = orders.slice(0, 15);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {/* header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Vânzări
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Comenzi din magazin și vânzări de la automate.{' '}
              {since ? `Din ${fmtDate(since)} până azi.` : 'Toată perioada.'}
            </p>
          </div>
          <nav aria-label="Perioadă" className="flex border border-slate-300 bg-white text-sm">
            {RANGES.map((r) => {
              const active = r.key === range.key;
              return (
                <Link
                  key={r.key}
                  href={`/admin/vanzari?perioada=${r.key}`}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2 font-medium transition ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {r.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* KPI-uri comenzi */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            label="Valoare comenzi"
            value={money(cur.value)}
            unit={primary}
            delta={delta}
            hint={prevSince ? 'față de perioada anterioară' : undefined}
          />
          <Kpi
            label="Încasat"
            value={money(cur.paid)}
            unit={primary}
            hint={cur.value ? `${((cur.paid / cur.value) * 100).toFixed(0)}% din valoare` : undefined}
          />
          <Kpi
            label="De încasat"
            value={money(cur.outstanding)}
            unit={primary}
            hint="ramburs și carduri neplătite"
          />
          <Kpi
            label="Comenzi"
            value={int(cur.count)}
            hint={cancelled ? `${int(cancelled)} anulate` : 'fără anulări'}
          />
          <Kpi label="Valoare medie comandă" value={money(avg)} unit={primary} />
          <Kpi label="Transport facturat" value={money(cur.shipping)} unit={primary} />
          <Kpi
            label="Facturi neplătite"
            value={money(num(unpaidInvoices._sum.amount))}
            unit="RON"
            hint={`${int(unpaidInvoices._count)} facturi`}
          />
          <Kpi label="Cereri de ofertă deschise" value={int(openRfqs)} hint="noi sau în analiză" />
        </div>

        {otherCurrencies.length > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Alte monede (nu sunt incluse mai sus):{' '}
            {otherCurrencies
              .map(([c, t]) => `${money(t.value)} ${c} din ${int(t.count)} comenzi`)
              .join(' · ')}
          </p>
        )}

        {/* grafic + metode plată */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel title={`Valoare comenzi pe ${useMonths ? 'lună' : 'zi'} (${primary})`}>
            {bars.length === 0 || cur.value === 0 ? (
              <Empty>Nu există comenzi în această perioadă.</Empty>
            ) : (
              <>
                <div className="flex h-44 items-end gap-px" role="img" aria-label="Grafic vânzări">
                  {bars.map(([k, v]) => (
                    <div
                      key={k}
                      title={`${k}: ${money(v)} ${primary}`}
                      className="min-w-px flex-1 bg-slate-900"
                      style={{ height: `${Math.max(v > 0 ? 2 : 0, (v / maxBar) * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[11px] tabular-nums text-slate-400">
                  <span>{bars[0][0]}</span>
                  <span>maxim {money(maxBar)}</span>
                  <span>{bars[bars.length - 1][0]}</span>
                </div>
              </>
            )}
          </Panel>

          <Panel title="Metode de plată">
            {methods.size === 0 ? (
              <Empty>Fără date.</Empty>
            ) : (
              <ul className="space-y-4 text-sm">
                {[...methods.entries()].map(([m, v]) => (
                  <li key={m}>
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-900">{METHOD_LABEL[m] ?? m}</span>
                      <span className="tabular-nums text-slate-900">
                        {money(v.value)} {primary}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-slate-100">
                      <div
                        className="h-full bg-slate-900"
                        style={{ width: `${cur.value ? (v.value / cur.value) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{int(v.count)} comenzi</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* statusuri + top produse */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="Comenzi după status">
            {orders.length === 0 ? (
              <Empty>Fără comenzi.</Empty>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {Object.keys(STATUS_LABEL).map((s) => (
                  <li key={s} className="flex items-center justify-between py-2.5">
                    <span className={`px-2 py-0.5 text-xs font-medium ${STATUS_CLS[s]}`}>
                      {STATUS_LABEL[s]}
                    </span>
                    <span className="font-medium tabular-nums text-slate-900">
                      {int(statusCount[s] ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={`Top produse (${primary})`}>
            {topProducts.length === 0 ? (
              <Empty>Nicio vânzare în această perioadă.</Empty>
            ) : (
              <ul className="space-y-4 text-sm">
                {topProducts.map((p) => (
                  <li key={p.sku}>
                    <div className="flex justify-between gap-3">
                      <span className="min-w-0 truncate font-medium text-slate-900">{p.name}</span>
                      <span className="shrink-0 tabular-nums text-slate-900">{money(p.value)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-slate-100">
                      <div
                        className="h-full bg-slate-900"
                        style={{ width: `${(p.value / maxProduct) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {p.sku} · {int(p.qty)} buc.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* automate */}
        <div className="mt-8">
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-slate-900">
            Vânzări de la automate
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Încasări automate" value={money(iotRevenue)} unit="RON" />
            <Kpi label="Lapte vândut" value={money(iotLiters)} unit="litri" />
            <Kpi label="Tranzacții" value={int(iotSales)} />
            <Kpi
              label="Plăți POS"
              value={int(posApproved)}
              hint={`${int(posFailed)} eșuate · ${int(posPending)} în curs`}
            />
          </div>

          <div className="mt-6">
            <Panel
              title="Top automate după încasări"
              action={
                <Link
                  href="/admin/automate"
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Toate automatele
                </Link>
              }
            >
              {topDeviceRows.length === 0 ? (
                <Empty>Nicio vânzare de la automate în această perioadă.</Empty>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="pb-3 pr-4">Automat</th>
                        <th className="pb-3 pr-4">Oraș</th>
                        <th className="pb-3 pr-4 text-right">Tranzacții</th>
                        <th className="pb-3 pr-4 text-right">Litri</th>
                        <th className="pb-3 text-right">Încasat (RON)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {topDeviceRows.map((r) => {
                        const d = deviceById.get(r.deviceId);
                        return (
                          <tr key={r.deviceId}>
                            <td className="py-3 pr-4">
                              <span className="block font-medium text-slate-900">
                                {d?.publicName ?? 'Automat șters'}
                              </span>
                              <span className="text-xs text-slate-500">{d?.serialNumber}</span>
                            </td>
                            <td className="py-3 pr-4 text-slate-600">{d?.city ?? '—'}</td>
                            <td className="py-3 pr-4 text-right tabular-nums">{int(r._count)}</td>
                            <td className="py-3 pr-4 text-right tabular-nums">
                              {money(num(r._sum.litersDispensed))}
                            </td>
                            <td className="py-3 text-right font-medium tabular-nums text-slate-900">
                              {money(num(r._sum.amountPaid))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>
        </div>

        {/* ultimele comenzi */}
        <div className="mt-8">
          <Panel
            title="Ultimele comenzi"
            action={
              <Link
                href="/admin/comenzi"
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Toate comenzile
              </Link>
            }
          >
            {recent.length === 0 ? (
              <Empty>Nicio comandă în această perioadă.</Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="pb-3 pr-4">Comandă</th>
                      <th className="pb-3 pr-4">Client</th>
                      <th className="pb-3 pr-4">Data</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 pr-4">Plată</th>
                      <th className="pb-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-4">
                          <Link
                            href={`/comanda/${o.accessToken}`}
                            className="font-medium text-slate-900 underline-offset-2 hover:underline"
                          >
                            {o.orderNumber}
                          </Link>
                          <span className="block text-xs text-slate-500">
                            {int(o._count.items)} produse
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {o.companyName || o.contactName}
                          {o.companyName && (
                            <span className="block text-xs text-slate-500">{o.contactName}</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4 text-slate-600">
                          {fmtDate(o.createdAt)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`px-2 py-0.5 text-xs font-medium ${STATUS_CLS[o.status] ?? ''}`}
                          >
                            {STATUS_LABEL[o.status] ?? o.status}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="block text-slate-700">
                            {METHOD_LABEL[o.paymentMethod] ?? o.paymentMethod}
                          </span>
                          <span className={`text-xs ${PAY_STATUS_CLS[o.paymentStatus] ?? ''}`}>
                            {PAY_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 text-right font-medium tabular-nums text-slate-900">
                          {money(num(o.totalAmount))} {o.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}