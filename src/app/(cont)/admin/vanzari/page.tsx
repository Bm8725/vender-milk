/**
 * src/app/(cont)/admin/vanzari/page.tsx
 * Vânzări — dashboard SUPER_ADMIN: comenzi online + vânzări automate, pe perioadă,
 * defalcat pe zi / săptămână / lună, pe firmă și aparat, cu paginare și proforme.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { ThemeShell, ThemeToggle } from '@/components/admin/ThemeShell';
import AnimatedNumber from '@/components/admin/AnimatedNumber';
import {
  TZ,
  PRESETS,
  parsePeriod,
  daysBetween,
  pickGran,
  bucketKey,
  bucketKeys,
  bucketLabel,
  proformaNumber,
  ymd,
  type Gran,
} from '@/lib/period';

export const metadata: Metadata = {
  title: 'Vânzări | Admin vendormilk.online',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

/* ---------- config ---------- */

const PAGE_BREAKDOWN = 12;
const PAGE_ORGS = 5;
const PAGE_ORDERS = 15;

const GRANS: { key: Gran; label: string }[] = [
  { key: 'zi', label: 'Zi' },
  { key: 'saptamana', label: 'Săptămână' },
  { key: 'luna', label: 'Lună' },
];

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
  d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ });
const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)} k` : n.toFixed(0);
const pct = (cur: number, prev: number | null) =>
  prev != null && prev > 0 ? ((cur - prev) / prev) * 100 : null;
const pageNum = (v: string | undefined, pages: number) =>
  Math.min(Math.max(1, parseInt(v ?? '1', 10) || 1), Math.max(1, pages));

type CurTotals = { count: number; value: number; shipping: number; paid: number; outstanding: number };
type Bucket = { count: number; value: number; paid: number; auto: number; liters: number; tx: number };

/* ---------- UI ---------- */

const ChevronL = () => (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-6 6 6 6" />
  </svg>
);
const ChevronR = () => (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 4l6 6-6 6" />
  </svg>
);

function Kpi({
  label,
  value,
  decimals = 2,
  unit,
  hint,
  delta,
}: {
  label: string;
  value: number | null;
  decimals?: number;
  unit?: string;
  hint?: string;
  delta?: number | null;
}) {
  return (
    <div className="vz-card vz-lift min-w-0 border p-4">
      <p className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">{label}</p>
      <p className="mt-2 break-words text-xl font-semibold tracking-tight">
        {value == null ? '—' : <AnimatedNumber value={value} decimals={decimals} />}
        {unit && value != null && <span className="vz-t2 ml-1.5 text-xs font-medium">{unit}</span>}
      </p>
      {(delta != null || hint) && (
        <p className="vz-t2 mt-1 text-xs">
          {delta != null && (
            <span className={`mr-1.5 font-semibold tabular-nums ${delta >= 0 ? 'vz-pos' : 'vz-neg'}`}>
              {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%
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
  footer,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="vz-card min-w-0 border">
      <div className="vz-bd flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
        <h2 className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">{title}</h2>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
      {footer}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="vz-t3 py-8 text-center text-sm">{children}</p>;
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="vz-t2 vz-hover -mx-2 px-2 py-1 text-xs font-medium">
      {children}
    </Link>
  );
}

function Segmented({
  label,
  items,
}: {
  label: string;
  items: { key: string; label: string; href: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="vz-card inline-flex max-w-full overflow-x-auto border text-sm">
      {items.map((it) => (
        <Link
          key={it.key}
          href={it.href}
          aria-current={it.active ? 'page' : undefined}
          className={`whitespace-nowrap px-3.5 py-2 font-medium transition ${
            it.active ? 'vz-active' : 'vz-t2 vz-hover'
          }`}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  );
}

function pageList(page: number, pages: number): (number | '…')[] {
  const nums = [...new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))].sort(
    (a, b) => a - b,
  );
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}

function Pager({
  page,
  pages,
  total,
  size,
  hrefFor,
}: {
  page: number;
  pages: number;
  total: number;
  size: number;
  hrefFor: (p: number) => string;
}) {
  if (pages <= 1) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  const btn = 'flex h-8 min-w-8 items-center justify-center px-2 text-xs font-medium tabular-nums transition';
  return (
    <div className="vz-bd flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row sm:px-5">
      <p className="vz-t2 text-xs tabular-nums">
        {int(from)}–{int(to)} din {int(total)}
      </p>
      <nav aria-label="Paginare" className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} aria-label="Pagina anterioară" className={`${btn} vz-t2 vz-hover`}>
            <ChevronL />
          </Link>
        ) : (
          <span className={`${btn} vz-t3`} aria-hidden="true">
            <ChevronL />
          </span>
        )}
        {pageList(page, pages).map((n, i) =>
          n === '…' ? (
            <span key={`e${i}`} className={`${btn} vz-t3`}>
              …
            </span>
          ) : (
            <Link
              key={n}
              href={hrefFor(n)}
              aria-current={n === page ? 'page' : undefined}
              className={`${btn} ${n === page ? 'vz-active' : 'vz-t2 vz-hover'}`}
            >
              {n}
            </Link>
          ),
        )}
        {page < pages ? (
          <Link href={hrefFor(page + 1)} aria-label="Pagina următoare" className={`${btn} vz-t2 vz-hover`}>
            <ChevronR />
          </Link>
        ) : (
          <span className={`${btn} vz-t3`} aria-hidden="true">
            <ChevronR />
          </span>
        )}
      </nav>
    </div>
  );
}

/* ---------- pagina ---------- */

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const q = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const period = parsePeriod({ perioada: q('perioada'), de: q('de'), pana: q('pana') });
  const spanDays = period.fromDay ? daysBetween(period.fromDay, period.toDay) : null;
  const gran = pickGran(q('defalcat'), spanDays);
  const today = ymd(new Date());

  const range = period.from ? { gte: period.from, lt: period.to } : { lt: period.to };
  const prevRange = period.prev ? { gte: period.prev.from, lt: period.prev.to } : null;
  const sinceInstant = period.from ?? new Date('2000-01-01T00:00:00Z');
  const unit = gran === 'zi' ? 'day' : gran === 'saptamana' ? 'week' : 'month';

  /** Linkuri care păstrează parametrii curenți. */
  const params: Record<string, string | undefined> = {
    perioada: q('perioada'),
    de: q('de'),
    pana: q('pana'),
    defalcat: q('defalcat'),
    pb: q('pb'),
    pf: q('pf'),
    pc: q('pc'),
  };
  const href = (over: Record<string, string | undefined>) => {
    const merged = { ...params, ...over };
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, v);
    const s = qs.toString();
    return s ? `/admin/vanzari?${s}` : '/admin/vanzari';
  };
  const resetPages = { pb: undefined, pf: undefined, pc: undefined };

  const [
    orders,
    items,
    prevGroups,
    prevSale,
    saleAgg,
    posGroups,
    rawBuckets,
    ordersCount,
    topDeviceRows,
    unpaidInvoices,
    openRfqs,
    allDevices,
    deviceSales,
  ] = await Promise.all([
    db.order.findMany({
      where: { createdAt: range },
      take: 50000,
      select: {
        createdAt: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        shippingCost: true,
        totalAmount: true,
        currency: true,
      },
    }),
    db.orderItem.findMany({
      where: { order: { createdAt: range, status: { not: 'CANCELLED' } } },
      take: 30000,
      select: {
        productName: true,
        sku: true,
        quantity: true,
        unitPrice: true,
        order: { select: { currency: true } },
      },
    }),
    prevRange
      ? db.order.groupBy({
          by: ['currency'],
          where: { createdAt: prevRange, status: { not: 'CANCELLED' } },
          _sum: { totalAmount: true },
        })
      : Promise.resolve(null),
    prevRange
      ? db.saleLog.aggregate({ where: { soldAt: prevRange }, _sum: { amountPaid: true } })
      : Promise.resolve(null),
    db.saleLog.aggregate({
      where: { soldAt: range },
      _count: true,
      _sum: { litersDispensed: true, amountPaid: true },
    }),
    db.posPayment.groupBy({
      by: ['status'],
      where: { createdAt: range },
      _count: true,
    }),
    db.$queryRaw<{ bucket: string; amount: unknown; liters: unknown; tx: number }[]>`
      SELECT to_char(date_trunc(${unit}::text, ("soldAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}::text), 'YYYY-MM-DD') AS bucket,
             COALESCE(SUM("amountPaid"), 0) AS amount,
             COALESCE(SUM("litersDispensed"), 0) AS liters,
             COUNT(*)::int AS tx
      FROM "SaleLog"
      WHERE "soldAt" >= ${sinceInstant} AND "soldAt" < ${period.to}
      GROUP BY 1`,
    db.order.count({ where: { createdAt: range } }),
    db.saleLog.groupBy({
      by: ['deviceId'],
      where: { soldAt: range },
      _count: true,
      _sum: { amountPaid: true, litersDispensed: true },
      orderBy: { _sum: { amountPaid: 'desc' } },
      take: 5,
    }),
    db.invoice.aggregate({ where: { isPaid: false }, _count: true, _sum: { amount: true } }),
    db.rfq.count({ where: { status: { in: ['NEW', 'IN_REVIEW'] } } }),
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
      where: { soldAt: range },
      _count: true,
      _sum: { amountPaid: true, litersDispensed: true },
    }),
  ]);

  const ordersPages = Math.max(1, Math.ceil(ordersCount / PAGE_ORDERS));
  const ordersPage = pageNum(q('pc'), ordersPages);
  const pageOrders = await db.order.findMany({
    where: { createdAt: range },
    orderBy: { createdAt: 'desc' },
    skip: (ordersPage - 1) * PAGE_ORDERS,
    take: PAGE_ORDERS,
    select: {
      id: true,
      orderNumber: true,
      accessToken: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      totalAmount: true,
      currency: true,
      contactName: true,
      companyName: true,
      createdAt: true,
      _count: { select: { items: true } },
    },
  });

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
  const mixable = primary === 'RON'; // online + automate se pot aduna doar în RON

  const prevValue = prevGroups ? num(prevGroups.find((g) => g.currency === primary)?._sum.totalAmount) : null;
  const prevAuto = prevSale ? num(prevSale._sum.amountPaid) : null;
  const avg = cur.count ? cur.value / cur.count : 0;
  const cancelled = statusCount.CANCELLED ?? 0;

  const iotRevenue = num(saleAgg._sum.amountPaid);
  const iotLiters = num(saleAgg._sum.litersDispensed);
  const posApproved = posGroups
    .filter((g) => g.status === 'APPROVED' || g.status === 'DISPENSED')
    .reduce((a, g) => a + g._count, 0);
  const posFailed = posGroups.find((g) => g.status === 'FAILED')?._count ?? 0;
  const posPending = posGroups.find((g) => g.status === 'PENDING')?._count ?? 0;

  /* --- defalcare pe perioade --- */
  const effFromDay =
    period.fromDay ??
    (() => {
      const days: string[] = rawBuckets.map((r) => r.bucket);
      for (const o of orders) days.push(ymd(o.createdAt));
      return days.length ? days.sort()[0] : period.toDay;
    })();
  const buckets = new Map<string, Bucket>();
  const emptyBucket = (): Bucket => ({ count: 0, value: 0, paid: 0, auto: 0, liters: 0, tx: 0 });
  for (const k of bucketKeys(effFromDay, period.toDay, gran)) buckets.set(k, emptyBucket());
  for (const o of orders) {
    if (o.status === 'CANCELLED' || o.currency !== primary) continue;
    const k = bucketKey(ymd(o.createdAt), gran);
    const b = buckets.get(k) ?? emptyBucket();
    const total = num(o.totalAmount);
    b.count += 1;
    b.value += total;
    if (o.paymentStatus === 'PAID') b.paid += total;
    buckets.set(k, b);
  }
  for (const r of rawBuckets) {
    const k = gran === 'luna' ? r.bucket.slice(0, 7) : r.bucket;
    const b = buckets.get(k) ?? emptyBucket();
    b.auto += num(r.amount);
    b.liters += num(r.liters);
    b.tx += r.tx;
    buckets.set(k, b);
  }
  const rowsAsc = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const rowsDesc = [...rowsAsc].reverse();
  const bdTotals = rowsAsc.reduce((a, [, b]) => {
    a.count += b.count;
    a.value += b.value;
    a.paid += b.paid;
    a.auto += b.auto;
    a.liters += b.liters;
    a.tx += b.tx;
    return a;
  }, emptyBucket());
  const bdPages = Math.max(1, Math.ceil(rowsDesc.length / PAGE_BREAKDOWN));
  const bdPage = pageNum(q('pb'), bdPages);
  const bdRows = rowsDesc.slice((bdPage - 1) * PAGE_BREAKDOWN, bdPage * PAGE_BREAKDOWN);

  const chartRows = rowsAsc.map(([k, b]) => ({
    key: k,
    label: bucketLabel(k, gran),
    online: b.value,
    auto: mixable ? b.auto : 0,
    orders: b.count,
    tx: b.tx,
  }));
  const maxBar = Math.max(1, ...chartRows.map((r) => r.online + r.auto));

  /* --- metode de plată + top produse --- */
  const methods = new Map<string, { count: number; value: number }>();
  for (const o of orders) {
    if (o.status === 'CANCELLED' || o.currency !== primary) continue;
    const m = methods.get(o.paymentMethod) ?? { count: 0, value: 0 };
    m.count += 1;
    m.value += num(o.totalAmount);
    methods.set(o.paymentMethod, m);
  }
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

  /* --- top automate --- */
  const topDevices = topDeviceRows.length
    ? await db.device.findMany({
        where: { id: { in: topDeviceRows.map((r) => r.deviceId) } },
        select: { id: true, publicName: true, serialNumber: true, city: true },
      })
    : [];
  const topDeviceById = new Map(topDevices.map((d) => [d.id, d]));

  /* --- încasări pe firmă și aparat --- */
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
  for (const s of deviceSales) {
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
  const orgsTotal = orgGroups.reduce((a, g) => a + g.total, 0);
  const orgPages = Math.max(1, Math.ceil(orgGroups.length / PAGE_ORGS));
  const orgPage = pageNum(q('pf'), orgPages);
  const visibleGroups = orgGroups.slice((orgPage - 1) * PAGE_ORGS, orgPage * PAGE_ORGS);
  const visibleNumbers = visibleGroups.filter((g) => g.orgId).map((g) => proformaNumber(period, g.orgId!));
  const savedProformas = visibleNumbers.length
    ? await db.invoice.findMany({
        where: { invoiceNumber: { in: visibleNumbers } },
        select: { invoiceNumber: true, amount: true, isPaid: true },
      })
    : [];
  const proformaByNo = new Map(savedProformas.map((p) => [p.invoiceNumber, p]));

  const granNote = GRANS.find((g) => g.key === gran)!.label.toLowerCase();

  return (
    <ThemeShell>
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-5 sm:px-6 lg:px-8">
        {/* bară de sus */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/admin"
            className="vz-card vz-hover inline-flex h-9 items-center gap-2 border px-3.5 text-sm font-medium"
          >
            <ChevronL />
            <span>
              Înapoi<span className="hidden sm:inline"> la panou</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/vanzari/setari"
              className="vz-card vz-hover inline-flex h-9 items-center gap-2 border px-3.5 text-sm font-medium"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="10" cy="10" r="2.5" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
              </svg>
              <span className="hidden sm:inline">Date proformă</span>
              <span className="sm:hidden sr-only">Date proformă</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* titlu + perioadă */}
        <div className="vz-bd mb-8 space-y-4 border-b pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Vânzări</h1>
            <p className="vz-t2 mt-2 text-sm">
              <span className="vz-t1 font-medium">{period.label}</span>
              {period.prev && <> · comparat cu {period.prev.label}</>}
            </p>
          </div>

          <Segmented
            label="Perioadă"
            items={PRESETS.map((p) => ({
              key: p.key,
              label: p.label,
              active: period.key === p.key,
              href: href({ perioada: p.key, de: undefined, pana: undefined, ...resetPages }),
            }))}
          />

          <details className="vz-card max-w-xl border" open={period.key === 'custom'}>
            <summary className="vz-hover flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium">
              <span>Interval personalizat</span>
              <svg viewBox="0 0 20 20" className="vz-chev h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 8l5 5 5-5" />
              </svg>
            </summary>
            <form method="get" action="/admin/vanzari" className="vz-bd flex flex-wrap items-end gap-3 border-t p-3.5">
              {q('defalcat') && <input type="hidden" name="defalcat" value={q('defalcat')} />}
              <label className="block min-w-36 flex-1">
                <span className="vz-t2 mb-1 block text-xs font-medium">De la</span>
                <input type="date" name="de" required max={today} defaultValue={period.fromDay ?? ''} className="vz-input" />
              </label>
              <label className="block min-w-36 flex-1">
                <span className="vz-t2 mb-1 block text-xs font-medium">Până la</span>
                <input type="date" name="pana" required max={today} defaultValue={period.toDay} className="vz-input" />
              </label>
              <button type="submit" className="vz-active h-9 px-5 text-sm font-medium">
                Aplică
              </button>
            </form>
          </details>
        </div>

        {/* KPI-uri */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <Kpi
            label="Valoare comenzi"
            value={cur.value}
            unit={primary}
            delta={prevValue != null ? pct(cur.value, prevValue) : null}
            hint={prevValue != null ? 'vs anterior' : undefined}
          />
          <Kpi
            label="Încasat online"
            value={cur.paid}
            unit={primary}
            hint={cur.value ? `${((cur.paid / cur.value) * 100).toFixed(0)}% din valoare` : undefined}
          />
          <Kpi
            label="Încasări automate"
            value={iotRevenue}
            unit="RON"
            delta={prevAuto != null ? pct(iotRevenue, prevAuto) : null}
            hint={prevAuto != null ? 'vs anterior' : undefined}
          />
          <Kpi
            label="Total încasat"
            value={mixable ? cur.paid + iotRevenue : null}
            unit="RON"
            hint={mixable ? 'online + automate' : 'monede diferite'}
          />
          <Kpi label="De încasat" value={cur.outstanding} unit={primary} hint="ramburs și carduri neplătite" />
          <Kpi
            label="Comenzi"
            value={cur.count}
            decimals={0}
            hint={cancelled ? `${int(cancelled)} anulate` : 'fără anulări'}
          />
          <Kpi label="Valoare medie comandă" value={avg} unit={primary} />
          <Kpi label="Transport facturat" value={cur.shipping} unit={primary} />
          <Kpi
            label="Facturi neplătite"
            value={num(unpaidInvoices._sum.amount)}
            unit="RON"
            hint={`${int(unpaidInvoices._count)} facturi`}
          />
          <Kpi label="Cereri de ofertă" value={openRfqs} decimals={0} hint="noi sau în analiză" />
        </div>

        {otherCurrencies.length > 0 && (
          <p className="vz-t2 mt-3 text-xs">
            Alte monede (nu sunt incluse în indicatori):{' '}
            {otherCurrencies.map(([c, t]) => `${money(t.value)} ${c} din ${int(t.count)} comenzi`).join(' · ')}
          </p>
        )}

        {/* grafic + metode plată */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel
            title={`Evoluția încasărilor pe ${granNote === 'săptămână' ? 'săptămână' : granNote}`}
            action={
              <Segmented
                label="Defalcare"
                items={GRANS.map((g) => ({
                  key: g.key,
                  label: g.label,
                  active: gran === g.key,
                  href: href({ defalcat: g.key, pb: undefined }),
                }))}
              />
            }
          >
            {chartRows.length === 0 || (cur.value === 0 && iotRevenue === 0) ? (
              <Empty>Nu există vânzări în această perioadă.</Empty>
            ) : (
              <>
                <div className="vz-t2 mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-2">
                    <span className="vz-fill h-2.5 w-2.5" /> Comenzi online ({primary})
                  </span>
                  {mixable && (
                    <span className="inline-flex items-center gap-2">
                      <span className="vz-fill2 h-2.5 w-2.5" /> Automate (RON)
                    </span>
                  )}
                </div>
                <div className="flex gap-3">
                  <div className="vz-t3 flex h-52 w-11 shrink-0 flex-col justify-between text-right text-[10px] tabular-nums">
                    <span>{compact(maxBar)}</span>
                    <span>{compact(maxBar / 2)}</span>
                    <span>0</span>
                  </div>
                  <div className="relative h-52 min-w-0 flex-1">
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="vz-bd border-t border-dashed" />
                      ))}
                    </div>
                    <div className="relative flex h-full items-end gap-px sm:gap-0.5" role="img" aria-label="Grafic încasări">
                      {chartRows.map((r, i) => {
                        const total = r.online + r.auto;
                        const h = total > 0 ? Math.max(2, (total / maxBar) * 100) : 0;
                        const pos =
                          i < chartRows.length * 0.2
                            ? 'left-0'
                            : i > chartRows.length * 0.8
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2';
                        return (
                          <div key={r.key} tabIndex={0} className="group relative flex h-full min-w-px flex-1 items-end outline-none">
                            <div
                              className="vz-bar flex w-full flex-col justify-end"
                              style={{ height: `${h}%`, animationDelay: `${Math.min(i, 60) * 10}ms` }}
                            >
                              {r.auto > 0 && (
                                <div className="vz-fill2" style={{ height: `${(r.auto / total) * 100}%` }} />
                              )}
                              <div className="vz-fill min-h-px flex-1" />
                            </div>
                            <div
                              role="tooltip"
                              className={`vz-card pointer-events-none absolute bottom-full z-20 mb-2 hidden whitespace-nowrap border px-3 py-2 text-xs shadow-lg group-hover:block group-focus:block ${pos}`}
                            >
                              <p className="font-semibold">{r.label}</p>
                              <p className="vz-t2 mt-1 tabular-nums">
                                Online: {money(r.online)} {primary} · {int(r.orders)} comenzi
                              </p>
                              {mixable && (
                                <p className="vz-t2 tabular-nums">
                                  Automate: {money(r.auto)} RON · {int(r.tx)} tranzacții
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="vz-t3 ml-14 mt-2 flex justify-between gap-2 text-[11px] tabular-nums">
                  <span>{chartRows[0].label}</span>
                  {chartRows.length > 2 && (
                    <span className="hidden sm:inline">{chartRows[Math.floor(chartRows.length / 2)].label}</span>
                  )}
                  <span>{chartRows[chartRows.length - 1].label}</span>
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
                        className="vz-fill vz-bar-x h-full"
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

        {/* defalcare detaliată (paginată) */}
        <div className="mt-6">
          <Panel
            title={`Defalcare pe ${granNote}`}
            footer={
              <Pager
                page={bdPage}
                pages={bdPages}
                total={rowsDesc.length}
                size={PAGE_BREAKDOWN}
                hrefFor={(p) => href({ pb: String(p) })}
              />
            }
          >
            {rowsDesc.length === 0 ? (
              <Empty>Fără date în această perioadă.</Empty>
            ) : (
              <>
                {/* desktop / tabletă */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="vz-t2 text-[11px] font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="pb-3 pr-4">Perioadă</th>
                        <th className="pb-3 pr-4 text-right">Comenzi</th>
                        <th className="pb-3 pr-4 text-right">Valoare ({primary})</th>
                        <th className="pb-3 pr-4 text-right">Încasat online</th>
                        <th className="pb-3 pr-4 text-right">Tranzacții</th>
                        <th className="pb-3 pr-4 text-right">Litri</th>
                        <th className="pb-3 pr-4 text-right">Automate (RON)</th>
                        <th className="pb-3 text-right">Total (RON)</th>
                      </tr>
                    </thead>
                    <tbody className="vz-div divide-y">
                      {bdRows.map(([k, b]) => (
                        <tr key={k} className={b.count + b.tx === 0 ? 'vz-t3' : ''}>
                          <td className="whitespace-nowrap py-3 pr-4 font-medium">{bucketLabel(k, gran)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{int(b.count)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{money(b.value)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{money(b.paid)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{int(b.tx)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{money(b.liters)}</td>
                          <td className="py-3 pr-4 text-right tabular-nums">{money(b.auto)}</td>
                          <td className="py-3 text-right font-medium tabular-nums">
                            {mixable ? money(b.paid + b.auto) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="vz-bd border-t-2 font-semibold">
                      <tr>
                        <td className="pt-3 pr-4">Total perioadă</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{int(bdTotals.count)}</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{money(bdTotals.value)}</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{money(bdTotals.paid)}</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{int(bdTotals.tx)}</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{money(bdTotals.liters)}</td>
                        <td className="pt-3 pr-4 text-right tabular-nums">{money(bdTotals.auto)}</td>
                        <td className="pt-3 text-right tabular-nums">
                          {mixable ? money(bdTotals.paid + bdTotals.auto) : '—'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* mobil */}
                <ul className="vz-div divide-y md:hidden">
                  {bdRows.map(([k, b]) => (
                    <li key={k} className={`py-3 text-sm ${b.count + b.tx === 0 ? 'vz-t3' : ''}`}>
                      <div className="flex justify-between gap-3">
                        <span className="font-medium">{bucketLabel(k, gran)}</span>
                        <span className="font-medium tabular-nums">
                          {mixable ? `${money(b.paid + b.auto)} RON` : `${money(b.value)} ${primary}`}
                        </span>
                      </div>
                      <p className="vz-t2 mt-0.5 text-xs tabular-nums">
                        {int(b.count)} comenzi · {money(b.value)} {primary} (încasat {money(b.paid)})
                      </p>
                      <p className="vz-t2 text-xs tabular-nums">
                        {int(b.tx)} tranzacții · {money(b.liters)} litri · {money(b.auto)} RON
                      </p>
                    </li>
                  ))}
                  <li className="vz-bd border-t-2 py-3 text-sm font-semibold">
                    <div className="flex justify-between gap-3">
                      <span>Total perioadă</span>
                      <span className="tabular-nums">
                        {mixable
                          ? `${money(bdTotals.paid + bdTotals.auto)} RON`
                          : `${money(bdTotals.value)} ${primary}`}
                      </span>
                    </div>
                  </li>
                </ul>
              </>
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
                      <div
                        className="vz-fill vz-bar-x h-full"
                        style={{ width: `${(p.value / maxProduct) * 100}%` }}
                      />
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
            <Kpi label="Încasări automate" value={iotRevenue} unit="RON" />
            <Kpi label="Lapte vândut" value={iotLiters} unit="litri" />
            <Kpi label="Tranzacții" value={saleAgg._count} decimals={0} />
            <Kpi
              label="Plăți POS"
              value={posApproved}
              decimals={0}
              hint={`${int(posFailed)} eșuate · ${int(posPending)} în curs`}
            />
          </div>

          <div className="mt-6">
            <Panel title="Top automate după încasări" action={<PanelLink href="/admin/automate">Toate automatele</PanelLink>}>
              {topDeviceRows.length === 0 ? (
                <Empty>Nicio vânzare de la automate în această perioadă.</Empty>
              ) : (
                <>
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
                          const d = topDeviceById.get(r.deviceId);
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
                  <ul className="vz-div divide-y md:hidden">
                    {topDeviceRows.map((r) => {
                      const d = topDeviceById.get(r.deviceId);
                      return (
                        <li key={r.deviceId} className="py-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="min-w-0 truncate font-medium">{d?.publicName ?? 'Automat șters'}</span>
                            <span className="shrink-0 font-medium tabular-nums">
                              {money(num(r._sum.amountPaid))} RON
                            </span>
                          </div>
                          <p className="vz-t2 mt-0.5 text-xs">{[d?.serialNumber, d?.city].filter(Boolean).join(' · ')}</p>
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
          <div className="mb-4">
            <h2 className="text-lg font-semibold tracking-tight">Încasări pe firmă și aparat</h2>
            <p className="vz-t2 mt-1 text-sm">
              {period.label} · total{' '}
              <span className="vz-t1 font-medium tabular-nums">{money(orgsTotal)} RON</span> · {int(orgGroups.length)}{' '}
              {orgGroups.length === 1 ? 'firmă' : 'firme'}
            </p>
          </div>

          {orgGroups.length === 0 ? (
            <Panel title="Firme">
              <Empty>Nu există aparate înregistrate.</Empty>
            </Panel>
          ) : (
            <div className="space-y-6">
              {visibleGroups.map((g) => {
                const no = g.orgId ? proformaNumber(period, g.orgId) : null;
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
                            href={`/admin/vanzari/proforma?firma=${g.orgId}&${period.pqs}`}
                            className="vz-active inline-flex h-9 shrink-0 items-center whitespace-nowrap px-3.5 text-sm font-medium"
                          >
                            {pf ? 'Vezi proforma' : 'Generează proformă'}
                          </Link>
                        )}
                      </div>
                    </div>

                    {pf && (
                      <p className="vz-bd vz-soft border-b px-4 py-2 text-xs sm:px-5">
                        Proformă salvată <span className="font-medium">{no}</span> · {money(num(pf.amount))} RON ·{' '}
                        <span data-p={pf.isPaid ? 'PAID' : 'UNPAID'}>{pf.isPaid ? 'plătită' : 'neplătită'}</span>
                      </p>
                    )}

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
                            <th className="py-3 pr-4 text-right">Total (RON)</th>
                            <th className="w-28 py-3">Pondere</th>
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
                              <td className="py-3 pr-4 text-right font-medium tabular-nums">{money(r.total)}</td>
                              <td className="py-3">
                                <div className="vz-track h-1.5">
                                  <div
                                    className="vz-fill2 vz-bar-x h-full"
                                    style={{ width: `${g.total ? (r.total / g.total) * 100 : 0}%` }}
                                  />
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <ul className="vz-div divide-y px-4 md:hidden">
                      {g.rows.map((r) => (
                        <li key={r.id} className={`py-3 text-sm ${r.tx === 0 ? 'vz-t3' : ''}`}>
                          <div className="flex justify-between gap-3">
                            <span className="min-w-0 truncate font-medium">{r.name}</span>
                            <span className="shrink-0 font-medium tabular-nums">{money(r.total)} RON</span>
                          </div>
                          <p className="vz-t2 mt-0.5 text-xs">{[r.serial, r.city].filter(Boolean).join(' · ')}</p>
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

              <div className="vz-card border">
                <Pager
                  page={orgPage}
                  pages={orgPages}
                  total={orgGroups.length}
                  size={PAGE_ORGS}
                  hrefFor={(p) => href({ pf: String(p) })}
                />
              </div>
            </div>
          )}
        </div>

        {/* comenzi (paginat) */}
        <div className="mt-10">
          <Panel
            title="Comenzi"
            action={<PanelLink href="/admin/comenzi">Toate comenzile</PanelLink>}
            footer={
              <Pager
                page={ordersPage}
                pages={ordersPages}
                total={ordersCount}
                size={PAGE_ORDERS}
                hrefFor={(p) => href({ pc: String(p) })}
              />
            }
          >
            {pageOrders.length === 0 ? (
              <Empty>Nicio comandă în această perioadă.</Empty>
            ) : (
              <>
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
                      {pageOrders.map((o) => (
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

                <ul className="vz-div divide-y md:hidden">
                  {pageOrders.map((o) => (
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
                        <span data-p={o.paymentStatus}>{PAY_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}</span>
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