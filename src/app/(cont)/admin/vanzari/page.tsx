/**
 * src/app/(cont)/admin/vanzari/page.tsx
 * Vânzări — dashboard pentru SUPER_ADMIN: comenzi online (magazin) + vânzări automate (IoT).
 * Totul se calculează pe server, direct din Prisma. Temă light / dark / auto.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { ThemeShell, ThemeToggle } from '@/components/admin/ThemeShell';
import { parseMonth, proformaNumber, currentMonth } from '@/lib/proforma';

export const metadata: Metadata = {
  title: 'Vânzări | Admin vendormilk.online',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

/* ---------- temă (variabile CSS) ---------- */

const LIGHT_VARS = `
  --bg:#f8fafc; --surface:#ffffff; --soft:#f1f5f9; --line:#e2e8f0; --line2:#f1f5f9;
  --t1:#0f172a; --t2:#475569; --t3:#94a3b8;
  --accent:#0f172a; --onaccent:#ffffff;
  --pos:#047857; --neg:#b91c1c;
  --c-pending:#475569; --c-warn:#b45309; --c-info:#0369a1; --c-violet:#6d28d9;
  --c-indigo:#4338ca; --c-ok:#047857; --c-bad:#b91c1c;
  color-scheme: light;`;

const DARK_VARS = `
  --bg:#0b1120; --surface:#111a2e; --soft:#1a2540; --line:#25324d; --line2:#1c2740;
  --t1:#e8edf7; --t2:#a3b1c9; --t3:#6b7a96;
  --accent:#7dd3fc; --onaccent:#0b1120;
  --pos:#34d399; --neg:#f87171;
  --c-pending:#94a3b8; --c-warn:#fbbf24; --c-info:#38bdf8; --c-violet:#a78bfa;
  --c-indigo:#818cf8; --c-ok:#34d399; --c-bad:#f87171;
  color-scheme: dark;`;

const THEME_CSS = `
.vz{${LIGHT_VARS}}
.vz[data-theme="dark"]{${DARK_VARS}}
@media (prefers-color-scheme: dark){
  .vz:not([data-theme="light"]):not([data-theme="dark"]){${DARK_VARS}}
}
.vz.vz-bg, .vz .vz-bg{background:var(--bg)}
.vz .vz-card{background:var(--surface);border-color:var(--line)}
.vz .vz-bd{border-color:var(--line)}
.vz .vz-div > *{border-color:var(--line2)}
.vz .vz-soft{background:var(--soft)}
.vz .vz-track{background:var(--soft)}
.vz .vz-fill{background:var(--accent)}
.vz .vz-active{background:var(--accent);color:var(--onaccent)}
.vz .vz-hover:hover{background:var(--soft);color:var(--t1)}
.vz .vz-t1{color:var(--t1)}
.vz .vz-t2{color:var(--t2)}
.vz .vz-t3{color:var(--t3)}
.vz .vz-pos{color:var(--pos)}
.vz .vz-neg{color:var(--neg)}
.vz [data-s],.vz [data-p]{--c:var(--c-pending)}
.vz [data-s="PENDING_PAYMENT"],.vz [data-p="UNPAID"]{--c:var(--c-warn)}
.vz [data-s="CONFIRMED"]{--c:var(--c-info)}
.vz [data-s="IN_PRODUCTION"]{--c:var(--c-violet)}
.vz [data-s="SHIPPED"]{--c:var(--c-indigo)}
.vz [data-s="DELIVERED"],.vz [data-p="PAID"]{--c:var(--c-ok)}
.vz [data-s="CANCELLED"],.vz [data-p="FAILED"]{--c:var(--c-bad)}
.vz [data-s]{background:color-mix(in srgb,var(--c) 14%,transparent);color:var(--c)}
.vz [data-p]{color:var(--c)}
.vz a:focus-visible,.vz button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.vz ::selection{background:var(--accent);color:var(--onaccent)}
`;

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

const PAY_STATUS_LABEL: Record<string, string> = {
  UNPAID: 'Neîncasată',
  PAID: 'Încasată',
  FAILED: 'Eșuată',
  REFUNDED: 'Rambursată',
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

/* ---------- UI ---------- */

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
    <div className="vz-card min-w-0 border p-4 sm:p-5">
      <p className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">{label}</p>
      <p className="vz-t1 mt-2 break-words text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
        {value}
        {unit && <span className="vz-t2 ml-1.5 text-xs font-medium">{unit}</span>}
      </p>
      {(delta != null || hint) && (
        <p className="vz-t2 mt-1 text-xs">
          {delta != null && (
            <span className={`mr-1.5 font-semibold tabular-nums ${delta >= 0 ? 'vz-pos' : 'vz-neg'}`}>
              {delta >= 0 ? '+' : ''}
              {delta.toFixed(1)}%
            </span>
          )}
          {hint}
        </p>
      )}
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
    <section className="vz-card min-w-0 border">
      <div className="vz-bd flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
        <h2 className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">{title}</h2>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="vz-t3 py-6 text-center text-sm">{children}</p>;
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="vz-t2 vz-hover -mx-2 px-2 py-1 text-xs font-medium">
      {children}
    </Link>
  );
}

/* ---------- pagina ---------- */

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ perioada?: string; luna?: string }>;
}) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const range = RANGES.find((r) => r.key === sp.perioada) ?? RANGES[1];
  const now = new Date();
  const since = range.days ? new Date(now.getTime() - range.days * 86_400_000) : null;
  const prevSince = since && range.days ? new Date(since.getTime() - range.days * 86_400_000) : null;

  const inRange = since ? { gte: since } : undefined;
  const month = parseMonth(sp.luna);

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

  const primary = [...byCur.entries()].sort((a, b) => b[1].value - a[1].value)[0]?.[0] ?? 'RON';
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

  /* --- încasări pe firmă și aparat (lună calendaristică) --- */
  const [allDevices, monthSales, monthProformas] = await Promise.all([
    db.device.findMany({
      orderBy: { publicName: 'asc' },
      select: {
        id: true,
        publicName: true,
        serialNumber: true,
        city: true,
        organizationId: true,
        organization: { select: { id: true, name: true, cui: true } },
      },
    }),
    db.saleLog.groupBy({
      by: ['deviceId', 'paymentMethod'],
      where: { soldAt: { gte: month.start, lt: month.end } },
      _count: true,
      _sum: { amountPaid: true, litersDispensed: true },
    }),
    db.invoice.findMany({
      where: { invoiceNumber: { startsWith: `PRF-${month.key}-` } },
      select: { invoiceNumber: true, amount: true, isPaid: true },
    }),
  ]);

  type DevRow = {
    id: string;
    name: string;
    serial: string;
    city: string | null;
    tx: number;
    liters: number;
    total: number;
    card: number;
    cash: number;
  };
  type OrgGroup = {
    key: string;
    orgId: string | null;
    name: string;
    cui: string | null;
    rows: DevRow[];
    total: number;
    card: number;
    cash: number;
  };

  const devRows = new Map<string, DevRow>();
  for (const d of allDevices) {
    devRows.set(d.id, {
      id: d.id,
      name: d.publicName,
      serial: d.serialNumber,
      city: d.city,
      tx: 0,
      liters: 0,
      total: 0,
      card: 0,
      cash: 0,
    });
  }
  for (const s of monthSales) {
    const r = devRows.get(s.deviceId);
    if (!r) continue;
    const amt = num(s._sum.amountPaid);
    r.tx += s._count;
    r.liters += num(s._sum.litersDispensed);
    r.total += amt;
    if (s.paymentMethod === 'CARD_POS') r.card += amt;
    else if (s.paymentMethod === 'CASH') r.cash += amt;
  }

  const groups = new Map<string, OrgGroup>();
  for (const d of allDevices) {
    const key = d.organizationId ?? 'none';
    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        orgId: d.organizationId,
        name: d.organization?.name ?? 'Aparate fără firmă',
        cui: d.organization?.cui ?? null,
        rows: [],
        total: 0,
        card: 0,
        cash: 0,
      };
      groups.set(key, g);
    }
    const r = devRows.get(d.id)!;
    g.rows.push(r);
    g.total += r.total;
    g.card += r.card;
    g.cash += r.cash;
  }
  const orgGroups = [...groups.values()].sort((a, b) => b.total - a.total);
  const monthTotal = orgGroups.reduce((a, g) => a + g.total, 0);
  const proformaByNo = new Map(monthProformas.map((p) => [p.invoiceNumber, p]));
  const canGoNext = month.next <= currentMonth();
  const monthHref = (m: string) => `/admin/vanzari?perioada=${range.key}&luna=${m}`;

  const recent = orders.slice(0, 15);

  return (
    <ThemeShell>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-5 sm:px-6 lg:px-8">
        {/* bară de sus: înapoi + temă */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/admin"
            className="vz-card vz-t1 vz-hover inline-flex h-9 items-center gap-2 border px-3.5 text-sm font-medium transition"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-6 6 6 6" />
            </svg>
            <span>
              Înapoi<span className="hidden sm:inline"> la panou</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>

        {/* titlu + perioadă */}
        <div className="vz-bd mb-8 flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Vânzări</h1>
            <p className="vz-t2 mt-2 text-sm">
              Comenzi din magazin și vânzări de la automate.{' '}
              {since ? `Din ${fmtDate(since)} până azi.` : 'Toată perioada.'}
            </p>
          </div>
          <nav
            aria-label="Perioadă"
            className="vz-card -mx-4 flex overflow-x-auto border-x-0 border-y text-sm sm:mx-0 sm:border"
          >
            {RANGES.map((r) => {
              const active = r.key === range.key;
              return (
                <Link
                  key={r.key}
                  href={`/admin/vanzari?perioada=${r.key}&luna=${month.key}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex-1 whitespace-nowrap px-3.5 py-2.5 text-center font-medium transition ${
                    active ? 'vz-active' : 'vz-t2 vz-hover'
                  }`}
                >
                  {r.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* KPI-uri comenzi */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Kpi
            label="Valoare comenzi"
            value={money(cur.value)}
            unit={primary}
            delta={delta}
            hint={prevSince ? 'vs perioada anterioară' : undefined}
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
          <p className="vz-t2 mt-3 text-xs">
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
                <div className="flex h-40 items-end gap-px sm:h-48" role="img" aria-label="Grafic vânzări">
                  {bars.map(([k, v]) => (
                    <div
                      key={k}
                      title={`${k}: ${money(v)} ${primary}`}
                      className="vz-fill min-w-px flex-1"
                      style={{ height: `${Math.max(v > 0 ? 2 : 0, (v / maxBar) * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="vz-t3 mt-2 flex justify-between gap-2 text-[11px] tabular-nums">
                  <span>{bars[0][0]}</span>
                  <span className="hidden sm:inline">maxim {money(maxBar)}</span>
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
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{METHOD_LABEL[m] ?? m}</span>
                      <span className="tabular-nums">
                        {money(v.value)} {primary}
                      </span>
                    </div>
                    <div className="vz-track mt-1.5 h-1.5">
                      <div
                        className="vz-fill h-full"
                        style={{ width: `${cur.value ? (v.value / cur.value) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="vz-t2 mt-1 text-xs">{int(v.count)} comenzi</p>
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
              <ul className="vz-div divide-y text-sm">
                {Object.keys(STATUS_LABEL).map((s) => (
                  <li key={s} className="flex items-center justify-between py-2.5">
                    <span data-s={s} className="px-2 py-0.5 text-xs font-medium">
                      {STATUS_LABEL[s]}
                    </span>
                    <span className="font-medium tabular-nums">{int(statusCount[s] ?? 0)}</span>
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
                      <span className="min-w-0 truncate font-medium">{p.name}</span>
                      <span className="shrink-0 tabular-nums">{money(p.value)}</span>
                    </div>
                    <div className="vz-track mt-1.5 h-1.5">
                      <div className="vz-fill h-full" style={{ width: `${(p.value / maxProduct) * 100}%` }} />
                    </div>
                    <p className="vz-t2 mt-1 text-xs">
                      {p.sku} · {int(p.qty)} buc.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* automate */}
        <div className="mt-10">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Vânzări de la automate</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
            <Panel title="Top automate după încasări" action={<PanelLink href="/admin/automate">Toate automatele</PanelLink>}>
              {topDeviceRows.length === 0 ? (
                <Empty>Nicio vânzare de la automate în această perioadă.</Empty>
              ) : (
                <>
                  {/* desktop / tabletă */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="pb-3 pr-4">Automat</th>
                          <th className="pb-3 pr-4">Oraș</th>
                          <th className="pb-3 pr-4 text-right">Tranzacții</th>
                          <th className="pb-3 pr-4 text-right">Litri</th>
                          <th className="pb-3 text-right">Încasat (RON)</th>
                        </tr>
                      </thead>
                      <tbody className="vz-div divide-y">
                        {topDeviceRows.map((r) => {
                          const d = deviceById.get(r.deviceId);
                          return (
                            <tr key={r.deviceId}>
                              <td className="py-3 pr-4">
                                <span className="block font-medium">{d?.publicName ?? 'Automat șters'}</span>
                                <span className="vz-t2 text-xs">{d?.serialNumber}</span>
                              </td>
                              <td className="vz-t2 py-3 pr-4">{d?.city ?? '—'}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">{int(r._count)}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">
                                {money(num(r._sum.litersDispensed))}
                              </td>
                              <td className="py-3 text-right font-medium tabular-nums">
                                {money(num(r._sum.amountPaid))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* mobil */}
                  <ul className="vz-div divide-y md:hidden">
                    {topDeviceRows.map((r) => {
                      const d = deviceById.get(r.deviceId);
                      return (
                        <li key={r.deviceId} className="py-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="min-w-0 truncate font-medium">
                              {d?.publicName ?? 'Automat șters'}
                            </span>
                            <span className="shrink-0 font-medium tabular-nums">
                              {money(num(r._sum.amountPaid))} RON
                            </span>
                          </div>
                          <p className="vz-t2 mt-0.5 text-xs">
                            {[d?.serialNumber, d?.city].filter(Boolean).join(' · ')}
                          </p>
                          <p className="vz-t2 mt-0.5 text-xs">
                            {int(r._count)} tranzacții · {money(num(r._sum.litersDispensed))} litri
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </Panel>
          </div>
        </div>

        {/* încasări pe firmă și aparat */}
        <div className="mt-10">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Încasări pe firmă și aparat</h2>
              <p className="vz-t2 mt-1 text-sm">
                Total în {month.label}:{' '}
                <span className="vz-t1 font-medium tabular-nums">{money(monthTotal)} RON</span>
              </p>
            </div>
            <nav aria-label="Luna de raportare" className="vz-card inline-flex items-stretch self-start border text-sm">
              <Link
                href={monthHref(month.prev)}
                aria-label="Luna anterioară"
                className="vz-t2 vz-hover flex w-10 items-center justify-center transition"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-6 6 6 6" />
                </svg>
              </Link>
              <span className="vz-bd min-w-36 border-x px-3 py-2 text-center font-medium capitalize">
                {month.label}
              </span>
              {canGoNext ? (
                <Link
                  href={monthHref(month.next)}
                  aria-label="Luna următoare"
                  className="vz-t2 vz-hover flex w-10 items-center justify-center transition"
                >
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 4l6 6-6 6" />
                  </svg>
                </Link>
              ) : (
                <span className="vz-t3 flex w-10 items-center justify-center" aria-hidden="true">
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 4l6 6-6 6" />
                  </svg>
                </span>
              )}
            </nav>
          </div>

          {orgGroups.length === 0 ? (
            <Panel title="Firme">
              <Empty>Nu există aparate înregistrate.</Empty>
            </Panel>
          ) : (
            <div className="space-y-6">
              {orgGroups.map((g) => {
                const no = g.orgId ? proformaNumber(month.key, g.orgId) : null;
                const pf = no ? proformaByNo.get(no) : undefined;
                return (
                  <section key={g.key} className="vz-card min-w-0 border">
                    <div className="vz-bd flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">{g.name}</h3>
                        <p className="vz-t2 text-xs">
                          {g.cui ? `CUI ${g.cui} · ` : ''}
                          {int(g.rows.length)} {g.rows.length === 1 ? 'aparat' : 'aparate'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="text-lg font-semibold tabular-nums">
                            {money(g.total)} <span className="vz-t2 text-xs font-medium">RON</span>
                          </p>
                          <p className="vz-t2 text-xs tabular-nums">
                            card {money(g.card)} · numerar {money(g.cash)}
                          </p>
                        </div>
                        {g.orgId && (
                          <Link
                            href={`/admin/vanzari/proforma?firma=${g.orgId}&luna=${month.key}`}
                            className="vz-active inline-flex h-9 shrink-0 items-center whitespace-nowrap px-3.5 text-sm font-medium"
                          >
                            {pf ? 'Vezi proforma' : 'Generează proformă'}
                          </Link>
                        )}
                      </div>
                    </div>

                    {pf && (
                      <p className="vz-bd vz-soft border-b px-4 py-2 text-xs sm:px-5">
                        Proformă salvată{' '}
                        <span className="font-medium">{pf.invoiceNumber}</span> · {money(num(pf.amount))} RON ·{' '}
                        <span data-p={pf.isPaid ? 'PAID' : 'UNPAID'}>{pf.isPaid ? 'plătită' : 'neplătită'}</span>
                      </p>
                    )}

                    {/* desktop / tabletă */}
                    <div className="hidden overflow-x-auto px-5 py-2 md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">
                          <tr>
                            <th className="py-3 pr-4">Aparat</th>
                            <th className="py-3 pr-4">Oraș</th>
                            <th className="py-3 pr-4 text-right">Tranzacții</th>
                            <th className="py-3 pr-4 text-right">Litri</th>
                            <th className="py-3 pr-4 text-right">Card</th>
                            <th className="py-3 pr-4 text-right">Numerar</th>
                            <th className="py-3 text-right">Total (RON)</th>
                          </tr>
                        </thead>
                        <tbody className="vz-div divide-y">
                          {g.rows.map((r) => (
                            <tr key={r.id} className={r.tx === 0 ? 'vz-t3' : ''}>
                              <td className="py-3 pr-4">
                                <span className="block font-medium">{r.name}</span>
                                <span className="vz-t2 text-xs">{r.serial}</span>
                              </td>
                              <td className="vz-t2 py-3 pr-4">{r.city ?? '—'}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">{int(r.tx)}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">{money(r.liters)}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">{money(r.card)}</td>
                              <td className="py-3 pr-4 text-right tabular-nums">{money(r.cash)}</td>
                              <td className="py-3 text-right font-medium tabular-nums">{money(r.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* mobil */}
                    <ul className="vz-div divide-y px-4 md:hidden">
                      {g.rows.map((r) => (
                        <li key={r.id} className={`py-3 text-sm ${r.tx === 0 ? 'vz-t3' : ''}`}>
                          <div className="flex justify-between gap-3">
                            <span className="min-w-0 truncate font-medium">{r.name}</span>
                            <span className="shrink-0 font-medium tabular-nums">{money(r.total)} RON</span>
                          </div>
                          <p className="vz-t2 mt-0.5 text-xs">
                            {[r.serial, r.city].filter(Boolean).join(' · ')}
                          </p>
                          <p className="vz-t2 mt-0.5 text-xs tabular-nums">
                            {int(r.tx)} tranzacții · {money(r.liters)} litri · card {money(r.card)} · numerar{' '}
                            {money(r.cash)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* ultimele comenzi */}
        <div className="mt-8">
          <Panel title="Ultimele comenzi" action={<PanelLink href="/admin/comenzi">Toate comenzile</PanelLink>}>
            {recent.length === 0 ? (
              <Empty>Nicio comandă în această perioadă.</Empty>
            ) : (
              <>
                {/* desktop / tabletă */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="pb-3 pr-4">Comandă</th>
                        <th className="pb-3 pr-4">Client</th>
                        <th className="pb-3 pr-4">Data</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3 pr-4">Plată</th>
                        <th className="pb-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="vz-div divide-y">
                      {recent.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 pr-4">
                            <Link
                              href={`/comanda/${o.accessToken}`}
                              className="font-medium underline-offset-2 hover:underline"
                            >
                              {o.orderNumber}
                            </Link>
                            <span className="vz-t2 block text-xs">{int(o._count.items)} produse</span>
                          </td>
                          <td className="py-3 pr-4">
                            {o.companyName || o.contactName}
                            {o.companyName && <span className="vz-t2 block text-xs">{o.contactName}</span>}
                          </td>
                          <td className="vz-t2 whitespace-nowrap py-3 pr-4">{fmtDate(o.createdAt)}</td>
                          <td className="py-3 pr-4">
                            <span data-s={o.status} className="px-2 py-0.5 text-xs font-medium">
                              {STATUS_LABEL[o.status] ?? o.status}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="block">{METHOD_LABEL[o.paymentMethod] ?? o.paymentMethod}</span>
                            <span data-p={o.paymentStatus} className="text-xs">
                              {PAY_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3 text-right font-medium tabular-nums">
                            {money(num(o.totalAmount))} {o.currency}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* mobil */}
                <ul className="vz-div divide-y md:hidden">
                  {recent.map((o) => (
                    <li key={o.id} className="py-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <Link
                          href={`/comanda/${o.accessToken}`}
                          className="min-w-0 truncate font-medium underline-offset-2 hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                        <span className="shrink-0 font-medium tabular-nums">
                          {money(num(o.totalAmount))} {o.currency}
                        </span>
                      </div>
                      <p className="vz-t2 mt-0.5 truncate text-xs">
                        {o.companyName || o.contactName} · {fmtDate(o.createdAt)} · {int(o._count.items)} produse
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                        <span data-s={o.status} className="px-2 py-0.5 font-medium">
                          {STATUS_LABEL[o.status] ?? o.status}
                        </span>
                        <span className="vz-t2">{METHOD_LABEL[o.paymentMethod] ?? o.paymentMethod}</span>
                        <span data-p={o.paymentStatus}>
                          {PAY_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        </div>
      </div>
    </ThemeShell>
  );
}