/**
 * src/app/(cont)/admin/vanzari/proforma/page.tsx
 * Proformă lunară pentru o firmă: cât a încasat fiecare aparat în luna aleasă.
 * Se poate tipări / salva PDF și se poate salva în Invoice (o singură dată pe firmă și lună).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { parseMonth, proformaNumber } from '@/lib/proforma';
import PrintButton from '@/components/admin/PrintButton';

export const metadata: Metadata = {
  title: 'Proformă | Admin vendormilk.online',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = (n: number) => n.toLocaleString('ro-RO', { maximumFractionDigits: 0 });
const fmtDate = (d: Date) =>
  d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });
const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

const MESSAGES: Record<string, string> = {
  gol: 'Nu există încasări de facturat în luna aleasă.',
  server: 'Nu am putut salva proforma. Încearcă din nou.',
};

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email;
  if (!email) redirect('/login');
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.role !== 'SUPER_ADMIN' || user.approvalStatus !== 'APPROVED') redirect('/');
  return user;
}

/** Cota de facturat, 0–100 (100 = toată suma încasată). */
function parseRate(v?: string | null) {
  if (!v) return 100;
  const n = Number(v.replace(',', '.'));
  if (!Number.isFinite(n)) return 100;
  return Math.min(100, Math.max(0, Math.round(n * 100) / 100));
}

async function collect(orgId: string, start: Date, end: Date) {
  const devices = await db.device.findMany({
    where: { organizationId: orgId },
    orderBy: { publicName: 'asc' },
    select: { id: true, publicName: true, serialNumber: true, city: true },
  });
  const sums = devices.length
    ? await db.saleLog.groupBy({
        by: ['deviceId'],
        where: { deviceId: { in: devices.map((d) => d.id) }, soldAt: { gte: start, lt: end } },
        _count: true,
        _sum: { amountPaid: true, litersDispensed: true },
      })
    : [];
  const byDev = new Map(sums.map((s) => [s.deviceId, s]));
  const lines = devices.map((d) => {
    const s = byDev.get(d.id);
    return {
      ...d,
      tx: s?._count ?? 0,
      liters: Number(s?._sum.litersDispensed ?? 0),
      amount: Number(s?._sum.amountPaid ?? 0),
    };
  });
  const collectedCents = lines.reduce((a, l) => a + Math.round(l.amount * 100), 0);
  return { lines, collectedCents };
}

async function saveProforma(formData: FormData) {
  'use server';
  await requireSuperAdmin();

  const orgId = String(formData.get('firma') ?? '');
  const month = parseMonth(String(formData.get('luna') ?? ''));
  const rate = parseRate(String(formData.get('comision') ?? ''));

  const org = await db.organization.findUnique({ where: { id: orgId }, select: { id: true } });
  if (!org) redirect('/admin/vanzari');

  const back = `/admin/vanzari/proforma?firma=${org.id}&luna=${month.key}&comision=${rate}`;
  const { collectedCents } = await collect(org.id, month.start, month.end);
  const amountCents = Math.round((collectedCents * rate) / 100);
  if (amountCents <= 0) redirect(`${back}&eroare=gol`);

  try {
    await db.invoice.create({
      data: {
        invoiceNumber: proformaNumber(month.key, org.id),
        amount: amountCents / 100,
        isPaid: false,
        dueDate: new Date(Date.now() + 15 * 86_400_000),
        organizationId: org.id,
      },
    });
  } catch (e) {
    // P2002 = există deja pentru firma și luna aceasta: nu o duplicăm
    if (errCode(e) !== 'P2002') redirect(`${back}&eroare=server`);
  }

  revalidatePath('/admin/vanzari');
  redirect(`${back}&ok=1`);
}

export default async function ProformaPage({
  searchParams,
}: {
  searchParams: Promise<{ firma?: string; luna?: string; comision?: string; ok?: string; eroare?: string }>;
}) {
  await requireSuperAdmin();

  const sp = await searchParams;
  if (!sp.firma) redirect('/admin/vanzari');
  const month = parseMonth(sp.luna);

  const [org, settings] = await Promise.all([
    db.organization.findUnique({ where: { id: sp.firma } }),
    db.platformSetting.findUnique({ where: { id: 'global' } }),
  ]);
  if (!org) redirect('/admin/vanzari');

  const number = proformaNumber(month.key, org.id);
  const [{ lines, collectedCents }, saved] = await Promise.all([
    collect(org.id, month.start, month.end),
    db.invoice.findUnique({ where: { invoiceNumber: number } }),
  ]);

  const rate = parseRate(sp.comision);
  const collected = collectedCents / 100;
  const billed = saved ? Number(saved.amount) : Math.round((collectedCents * rate) / 100) / 100;
  const issueDate = saved?.createdAt ?? new Date();
  const dueDate = saved?.dueDate ?? new Date(issueDate.getTime() + 15 * 86_400_000);
  const totalTx = lines.reduce((a, l) => a + l.tx, 0);
  const totalLiters = lines.reduce((a, l) => a + l.liters, 0);
  const message = sp.eroare ? MESSAGES[sp.eroare] : null;

  const backHref = `/admin/vanzari?luna=${month.key}`;
  const issuerAddress = [settings?.companyAddress, settings?.companyCity, settings?.companyCounty]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className="min-h-screen bg-slate-100 px-4 py-6 print:bg-white print:p-0"
      style={{ colorScheme: 'light' }}
    >
      <div className="mx-auto max-w-3xl">
        {/* unelte (nu se tipăresc) */}
        <div className="mb-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={backHref}
              className="inline-flex h-9 items-center gap-2 border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-6 6 6 6" />
              </svg>
              Înapoi la vânzări
            </Link>
            <PrintButton />
          </div>

          {sp.ok && (
            <p role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              Proforma a fost salvată în facturi.
            </p>
          )}
          {message && (
            <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {message}
            </p>
          )}

          <div className="flex flex-col gap-3 border border-slate-200 bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
            <form method="get" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="firma" value={org.id} />
              <input type="hidden" name="luna" value={month.key} />
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-500">
                  Cotă de facturat din încasări (%)
                </span>
                <input
                  name="comision"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  defaultValue={rate}
                  disabled={!!saved}
                  className="h-9 w-32 border border-slate-300 bg-white px-3 text-sm tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
                />
              </label>
              {!saved && (
                <button
                  type="submit"
                  className="h-9 border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Recalculează
                </button>
              )}
            </form>

            {saved ? (
              <p className="text-sm text-slate-600">
                Salvată ca <span className="font-medium text-slate-900">{saved.invoiceNumber}</span> ·{' '}
                {saved.isPaid ? 'plătită' : 'neplătită'}
              </p>
            ) : (
              <form action={saveProforma}>
                <input type="hidden" name="firma" value={org.id} />
                <input type="hidden" name="luna" value={month.key} />
                <input type="hidden" name="comision" value={rate} />
                <button
                  type="submit"
                  disabled={billed <= 0}
                  className="h-9 bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Salvează în facturi
                </button>
              </form>
            )}
          </div>
        </div>

        {/* documentul */}
        <article className="bg-white p-6 text-slate-900 shadow-sm sm:p-10 print:p-0 print:shadow-none">
          <header className="flex flex-col gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:justify-between">
            <div className="text-sm leading-relaxed">
              <p className="text-base font-semibold">{settings?.companyName ?? 'Furnizor'}</p>
              {settings?.companyCui && <p>CUI: {settings.companyCui}</p>}
              {settings?.companyReg && <p>Reg. com.: {settings.companyReg}</p>}
              {issuerAddress && <p>{issuerAddress}</p>}
              {settings?.companyEmail && <p>{settings.companyEmail}</p>}
              {settings?.companyPhone && <p>{settings.companyPhone}</p>}
            </div>
            <div className="sm:text-right">
              <h1 className="text-2xl font-semibold tracking-tight">Proformă</h1>
              <p className="mt-1 text-sm font-medium">{number}</p>
              <p className="mt-3 text-sm text-slate-600">Data: {fmtDate(issueDate)}</p>
              <p className="text-sm text-slate-600">Scadență: {fmtDate(dueDate)}</p>
            </div>
          </header>

          <section className="grid gap-6 border-b border-slate-200 py-6 text-sm sm:grid-cols-2">
            <div className="leading-relaxed">
              <p className="mb-1 text-xs font-medium text-slate-500">Client</p>
              <p className="font-semibold">{org.name}</p>
              {org.cui && <p>CUI: {org.cui}</p>}
              {org.regCom && <p>Reg. com.: {org.regCom}</p>}
              {org.address && <p>{org.address}</p>}
              {org.billingEmail && <p>{org.billingEmail}</p>}
            </div>
            <div className="leading-relaxed">
              <p className="mb-1 text-xs font-medium text-slate-500">Perioadă</p>
              <p className="font-semibold capitalize">{month.label}</p>
              <p>
                {fmtDate(month.start)} – {fmtDate(new Date(month.end.getTime() - 86_400_000))}
              </p>
            </div>
          </section>

          <section className="py-6">
            {/* desktop / tipar */}
            <div className="hidden overflow-x-auto sm:block print:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">Aparat</th>
                    <th className="pb-3 pr-4 text-right">Tranzacții</th>
                    <th className="pb-3 pr-4 text-right">Litri</th>
                    <th className="pb-3 text-right">Încasat (RON)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        Firma nu are aparate asociate.
                      </td>
                    </tr>
                  )}
                  {lines.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 pr-4">
                        <span className="block font-medium">{l.publicName}</span>
                        <span className="text-xs text-slate-500">
                          {[l.serialNumber, l.city].filter(Boolean).join(' · ')}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">{int(l.tx)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{money(l.liters)}</td>
                      <td className="py-3 text-right tabular-nums">{money(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* mobil */}
            <ul className="divide-y divide-slate-100 text-sm sm:hidden print:hidden">
              {lines.map((l) => (
                <li key={l.id} className="py-3">
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{l.publicName}</span>
                    <span className="shrink-0 tabular-nums">{money(l.amount)} RON</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {[l.serialNumber, l.city].filter(Boolean).join(' · ')} · {int(l.tx)} tranzacții ·{' '}
                    {money(l.liters)} litri
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="ml-auto w-full max-w-xs space-y-2 border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Tranzacții / litri</span>
              <span className="tabular-nums">
                {int(totalTx)} / {money(totalLiters)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Total încasat</span>
              <span className="tabular-nums">{money(collected)} RON</span>
            </div>
            {!saved && rate !== 100 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Cotă facturată</span>
                <span className="tabular-nums">{rate}%</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold">
              <span>Total proformă</span>
              <span className="tabular-nums">{money(billed)} RON</span>
            </div>
          </section>

          {(settings?.companyBank || settings?.companyIban) && (
            <footer className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
              <p className="font-medium text-slate-900">Date pentru plată</p>
              {settings?.companyBank && <p>Banca: {settings.companyBank}</p>}
              {settings?.companyIban && <p>IBAN: {settings.companyIban}</p>}
              <p>Menționați numărul proformei la plată: {number}</p>
            </footer>
          )}
        </article>
      </div>
    </div>
  );
}