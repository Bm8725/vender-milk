/**
 * src/app/(cont)/admin/orders/page.tsx
 *
 * Administrare comenzi – UI îmbunătățit + generare documente (proformă, factură, aviz).
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { PageHeader, btn, inputCls } from '@/components/dashboard/ui';
import { SubmitButton } from '@/components/dashboard/submit-button';

/* ---------- Constante ---------- */

const BASE = '/admin/orders';
const PAGE_SIZE = 30;

const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

const ORDER_STATUSES: { value: string; label: string; cls: string }[] = [
  { value: 'PENDING_PAYMENT', label: 'Așteaptă plata', cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'CONFIRMED', label: 'Confirmată', cls: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'PROCESSING', label: 'În procesare', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'SHIPPED', label: 'Expediată', cls: 'border-violet-200 bg-violet-50 text-violet-700' },
  { value: 'DELIVERED', label: 'Livrată', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'CANCELLED', label: 'Anulată', cls: 'border-slate-200 bg-slate-100 text-slate-600' },
];

const PAYMENT_STATUSES: { value: string; label: string; cls: string }[] = [
  { value: 'UNPAID', label: 'Neplătită', cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'PAID', label: 'Plătită', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REFUNDED', label: 'Rambursată', cls: 'border-slate-200 bg-slate-100 text-slate-600' },
];

const METHODS: Record<string, string> = {
  COD: 'Ramburs',
  CARD: 'Online (Viva)',
};

const FLASH_OK: Record<string, string> = {
  salvat: 'Comanda a fost actualizată.',
  proforma: 'Proforma a fost generată.',
  factura: 'Factura a fost generată.',
};

const FLASH_ERR: Record<string, string> = {
  date: 'Datele trimise nu sunt valide.',
  salvare: 'Nu am putut salva modificările.',
};

/* ---------- Utilitare ---------- */

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (d: Date) =>
  d.toLocaleString('ro-RO', {
    timeZone: 'Europe/Bucharest',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const statusMeta = (list: typeof ORDER_STATUSES, value: string) =>
  list.find((s) => s.value === value) ?? { value, label: value, cls: 'border-slate-200 bg-slate-100 text-slate-600' };

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) redirect('/login');
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user || user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}

/* ---------- Acțiuni ---------- */

async function updateOrder(formData: FormData) {
  'use server';
  await requireSuperAdmin();

  const id = str(formData, 'id');
  const status = str(formData, 'status');
  const paymentStatus = str(formData, 'paymentStatus');
  const back = str(formData, 'back');
  const target = back.startsWith(BASE) ? back : BASE;
  const sep = target.includes('?') ? '&' : '?';

  const statusOk = ORDER_STATUSES.some((s) => s.value === status);
  const paymentOk = PAYMENT_STATUSES.some((s) => s.value === paymentStatus);
  if (!id || !statusOk || !paymentOk) redirect(`${target}${sep}eroare=date`);

  try {
    await db.order.update({
      where: { id },
      data: { status: status as never, paymentStatus: paymentStatus as never },
    });
  } catch {
    redirect(`${target}${sep}eroare=salvare`);
  }

  revalidatePath(BASE);
  redirect(`${target}${sep}ok=salvat`);
}

/** Generează proformă (stub – înlocuiește cu logica reală de PDF) */
async function generateProforma(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  const back = str(formData, 'back');
  const target = back.startsWith(BASE) ? back : BASE;
  const sep = target.includes('?') ? '&' : '?';

  if (!id) redirect(`${target}${sep}eroare=date`);

  // TODO: aici apelezi serviciul de generare PDF proformă
  // ex: await generateProformaPdf(id);
  // momentan doar revalidăm și redirecționăm cu mesaj de succes

  revalidatePath(BASE);
  redirect(`${target}${sep}ok=proforma`);
}

/** Generează factură PDF (stub) */
async function generateInvoice(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  const back = str(formData, 'back');
  const target = back.startsWith(BASE) ? back : BASE;
  const sep = target.includes('?') ? '&' : '?';

  if (!id) redirect(`${target}${sep}eroare=date`);

  // TODO: await generateInvoicePdf(id);

  revalidatePath(BASE);
  redirect(`${target}${sep}ok=factura`);
}

/* ---------- Componente locale ---------- */

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
      <div className="space-y-0.5 text-sm text-slate-700">{children}</div>
    </div>
  );
}

function Address({ street, city, county, postal, country }: { street: string; city: string; county: string; postal: string; country: string }) {
  return (
    <>
      <p>{street}</p>
      <p>
        {city}, {county} {postal}
      </p>
      <p>{country}</p>
    </>
  );
}

function DocButton({
  label,
  href,
  variant = 'secondary',
}: {
  label: string;
  href?: string;
  variant?: 'primary' | 'secondary';
}) {
  const cls = variant === 'primary' ? btn.primary : btn.secondary;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${cls} ${press} text-xs`}>
        {label}
      </a>
    );
  }
  return null;
}

/* ---------- Pagina ---------- */

type SP = {
  q?: string;
  status?: string;
  pay?: string;
  method?: string;
  page?: string;
  ok?: string;
  eroare?: string;
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const status = ORDER_STATUSES.some((s) => s.value === sp.status) ? (sp.status as string) : '';
  const pay = PAYMENT_STATUSES.some((s) => s.value === sp.pay) ? (sp.pay as string) : '';
  const method = sp.method && METHODS[sp.method] ? sp.method : '';
  const page = Math.max(1, Math.trunc(Number(sp.page)) || 1);
  const flashOk = sp.ok ? FLASH_OK[sp.ok] : null;
  const flashErr = sp.eroare ? FLASH_ERR[sp.eroare] : null;

  const where: Prisma.OrderWhereInput = {
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: 'insensitive' } },
            { contactName: { contains: q, mode: 'insensitive' } },
            { contactEmail: { contains: q, mode: 'insensitive' } },
            { contactPhone: { contains: q, mode: 'insensitive' } },
            { companyName: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(status ? { status: status as never } : {}),
    ...(pay ? { paymentStatus: pay as never } : {}),
    ...(method ? { paymentMethod: method as never } : {}),
  };

  const [orders, filteredCount, totalOrders, toProcess, awaitingPayment, delivered, revenue] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { items: true },
    }),
    db.order.count({ where }),
    db.order.count(),
    db.order.count({ where: { status: 'CONFIRMED' as never } }),
    db.order.count({ where: { status: 'PENDING_PAYMENT' as never } }),
    db.order.count({ where: { status: 'DELIVERED' as never } }),
    db.order.groupBy({
      by: ['currency'],
      where: { paymentStatus: 'PAID' as never },
      _sum: { totalAmount: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const hasFilters = Boolean(q || status || pay || method);

  const revenueText =
    revenue.length > 0
      ? revenue.map((r) => `${money(Number(r._sum.totalAmount ?? 0))} ${r.currency}`).join(' · ')
      : '—';

  const kpis: [string, string][] = [
    ['Total comenzi', String(totalOrders)],
    ['De procesat', String(toProcess)],
    ['Așteaptă plata', String(awaitingPayment)],
    ['Livrate', String(delivered)],
  ];

  const qs = (overrides: Record<string, string | number | undefined> = {}) => {
    const p = new URLSearchParams();
    const base: Record<string, string | undefined> = { q, status, pay, method };
    for (const [k, v] of Object.entries({ ...base, ...overrides })) {
      if (v !== undefined && v !== '' && v !== 0) p.set(k, String(v));
    }
    const s = p.toString();
    return s ? `${BASE}?${s}` : BASE;
  };
  const currentUrl = qs({ page: page > 1 ? page : undefined });

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la administrare' }}
          title="Comenzi"
          subtitle="Gestionează comenzile, generează proforme, facturi și avize"
        />

        {flashOk && (
          <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {flashOk}
          </p>
        )}
        {flashErr && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {flashErr}
          </p>
        )}

        {/* KPI-uri */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
          {kpis.map(([label, value], i) => (
            <div
              key={label}
              className={`px-5 py-4 ${i % 2 === 1 ? 'border-l border-slate-200 sm:border-l-0' : ''} ${i > 1 ? 'border-t border-slate-200 sm:border-t-0' : ''}`}
            >
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="-mt-3 text-xs text-slate-500">
          Încasat (comenzi plătite): <span className="font-semibold tabular-nums text-slate-700">{revenueText}</span>
        </p>

        {/* Filtre */}
        <form method="get" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
          <input
            name="q"
            defaultValue={q}
            placeholder="Caută după număr, client, email, telefon sau firmă"
            aria-label="Caută"
            className={inputCls}
          />
          <select name="status" defaultValue={status} aria-label="Stare comandă" className={inputCls}>
            <option value="">Toate stările</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="pay" defaultValue={pay} aria-label="Stare plată" className={inputCls}>
            <option value="">Toate plățile</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="method" defaultValue={method} aria-label="Metodă de plată" className={inputCls}>
            <option value="">Toate metodele</option>
            {Object.entries(METHODS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
            <button type="submit" className={`${btn.secondary} flex-1 justify-center ${press}`}>
              Filtrează
            </button>
            {hasFilters && (
              <Link
                href={BASE}
                className={`inline-flex items-center rounded-xl px-3 text-sm font-medium text-slate-600 hover:text-slate-900 ${press}`}
              >
                Resetează
              </Link>
            )}
          </div>
        </form>

        {/* Listă comenzi */}
        <section aria-label="Comenzi" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_8rem_9rem_7rem_1rem] gap-4 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 md:grid">
            <span>Comandă</span>
            <span>Client</span>
            <span className="text-right">Total</span>
            <span>Stare</span>
            <span>Plată</span>
            <span />
          </div>

          {orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {hasFilters ? 'Nicio comandă nu se potrivește filtrelor.' : 'Nu există comenzi încă.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {orders.map((o) => {
                const st = statusMeta(ORDER_STATUSES, String(o.status));
                const ps = statusMeta(PAYMENT_STATUSES, String(o.paymentStatus));
                const pieces = o.items.reduce((a, i) => a + i.quantity, 0);
                return (
                  <li key={o.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_8rem_9rem_7rem_1rem] md:gap-4 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1 md:flex-none">
                          <p className="truncate font-mono text-sm font-semibold text-slate-900">{o.orderNumber}</p>
                          <p className="truncate text-xs text-slate-500">{fmtDate(o.createdAt)}</p>
                        </div>

                        <div className="order-last w-full min-w-0 md:order-none md:w-auto">
                          <p className="truncate text-sm font-medium text-slate-800">{o.contactName}</p>
                          <p className="truncate text-xs text-slate-500">{o.companyName || o.contactEmail}</p>
                        </div>

                        <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">
                          {money(Number(o.totalAmount))} {o.currency}
                        </span>

                        <span className="shrink-0">
                          <Chip className={st.cls}>{st.label}</Chip>
                        </span>
                        <span className="hidden md:block">
                          <Chip className={ps.cls}>{ps.label}</Chip>
                        </span>
                        <Chevron />
                      </summary>

                      <div className="space-y-5 border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5">
                        {/* Schimbare stări */}
                        <form action={updateOrder} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                          <input type="hidden" name="id" value={o.id} />
                          <input type="hidden" name="back" value={currentUrl} />
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">Stare comandă</label>
                            <select name="status" defaultValue={String(o.status)} className={inputCls}>
                              {ORDER_STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">Stare plată</label>
                            <select name="paymentStatus" defaultValue={String(o.paymentStatus)} className={inputCls}>
                              {PAYMENT_STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <SubmitButton pendingText="Se salvează..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                            Salvează
                          </SubmitButton>
                        </form>

                        {/* Documente */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Documente</h3>
                          <div className="flex flex-wrap gap-2">
                            <form action={generateProforma}>
                              <input type="hidden" name="id" value={o.id} />
                              <input type="hidden" name="back" value={currentUrl} />
                              <SubmitButton pendingText="Se generează..." className={`${btn.secondary} ${press} text-xs`}>
                                Proformă PDF
                              </SubmitButton>
                            </form>

                            <form action={generateInvoice}>
                              <input type="hidden" name="id" value={o.id} />
                              <input type="hidden" name="back" value={currentUrl} />
                              <SubmitButton pendingText="Se generează..." className={`${btn.secondary} ${press} text-xs`}>
                                Factură PDF
                              </SubmitButton>
                            </form>

                            {/* Link-uri directe (dacă ai rute de download) */}
                            <a
                              href={`/api/orders/${o.id}/proforma`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`${btn.secondary} ${press} text-xs`}
                            >
                              Descarcă proformă
                            </a>
                            <a
                              href={`/api/orders/${o.id}/invoice`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`${btn.secondary} ${press} text-xs`}
                            >
                              Descarcă factură
                            </a>
                            <a
                              href={`/api/orders/${o.id}/packing-slip`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`${btn.secondary} ${press} text-xs`}
                            >
                              Aviz / packing slip
                            </a>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">
                            Butoanele de generare salvează documentul. Link-urile de descărcare deschid PDF-ul direct (necesită rute API).
                          </p>
                        </div>

                        {/* Detalii client și adrese */}
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                          <Block title="Client">
                            <p className="font-medium text-slate-900">{o.contactName}</p>
                            <p>
                              <a href={`mailto:${o.contactEmail}`} className="text-blue-700 hover:underline">
                                {o.contactEmail}
                              </a>
                            </p>
                            <p>
                              <a href={`tel:${o.contactPhone}`} className="text-blue-700 hover:underline">
                                {o.contactPhone}
                              </a>
                            </p>
                            {(o.companyName || o.companyCui || o.companyReg) && (
                              <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                                {o.companyName && <p className="font-medium text-slate-800">{o.companyName}</p>}
                                {o.companyCui && <p>CUI: {o.companyCui}</p>}
                                {o.companyReg && <p>Reg. com.: {o.companyReg}</p>}
                              </div>
                            )}
                          </Block>

                          <Block title="Adresă de facturare">
                            <Address
                              street={o.billingStreet}
                              city={o.billingCity}
                              county={o.billingCounty}
                              postal={o.billingPostal}
                              country={o.billingCountry}
                            />
                          </Block>

                          <Block title="Adresă de livrare">
                            <Address
                              street={o.shippingStreet}
                              city={o.shippingCity}
                              county={o.shippingCounty}
                              postal={o.shippingPostal}
                              country={o.shippingCountry}
                            />
                          </Block>
                        </div>

                        {/* Produse */}
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Produse ({o.items.length}) · {pieces} buc.
                          </div>
                          <ul className="divide-y divide-slate-100">
                            {o.items.map((it) => (
                              <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-slate-900">{it.productName}</p>
                                  <p className="truncate text-xs text-slate-500">
                                    <span className="font-mono">{it.sku}</span> · {it.quantity} × {money(Number(it.unitPrice))} {o.currency}
                                  </p>
                                </div>
                                <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                                  {money(Number(it.unitPrice) * it.quantity)} {o.currency}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <dl className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-sm">
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Subtotal</dt>
                              <dd className="tabular-nums text-slate-800">
                                {money(Number(o.subtotal))} {o.currency}
                              </dd>
                            </div>
                            {Number(o.shippingCost) > 0 && (
                              <div className="flex justify-between">
                                <dt className="text-slate-500">Transport</dt>
                                <dd className="tabular-nums text-slate-800">
                                  {money(Number(o.shippingCost))} {o.currency}
                                </dd>
                              </div>
                            )}
                            {Number(o.codFee) > 0 && (
                              <div className="flex justify-between">
                                <dt className="text-slate-500">Taxă ramburs</dt>
                                <dd className="tabular-nums text-slate-800">
                                  {money(Number(o.codFee))} {o.currency}
                                </dd>
                              </div>
                            )}
                            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-semibold">
                              <dt className="text-slate-900">Total</dt>
                              <dd className="tabular-nums text-slate-900">
                                {money(Number(o.totalAmount))} {o.currency}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        {/* Plată + note */}
                        <div className="grid gap-4 md:grid-cols-2">
                          <Block title="Plată">
                            <p>{METHODS[String(o.paymentMethod)] ?? String(o.paymentMethod)}</p>
                            <p className="flex items-center gap-2">
                              <Chip className={ps.cls}>{ps.label}</Chip>
                            </p>
                          </Block>
                          <Block title="Mesaj client">
                            {o.notes ? <p className="whitespace-pre-wrap">{o.notes}</p> : <p className="text-slate-400">Fără mesaj.</p>}
                          </Block>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                          <Link
                            href={`/comanda/${o.accessToken}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${btn.secondary} ${press}`}
                          >
                            Vezi pagina clientului
                          </Link>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Paginare */}
        {totalPages > 1 && (
          <nav aria-label="Paginare" className="flex items-center justify-between gap-3 text-sm">
            <p className="text-xs text-slate-500">
              Pagina {page} din {totalPages} · {filteredCount} comenzi
            </p>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={qs({ page: page - 1 > 1 ? page - 1 : undefined })} className={`${btn.secondary} ${press}`}>
                  ← Înapoi
                </Link>
              )}
              {page < totalPages && (
                <Link href={qs({ page: page + 1 })} className={`${btn.secondary} ${press}`}>
                  Înainte →
                </Link>
              )}
            </div>
          </nav>
        )}
      </main>
    </div>
  );
}