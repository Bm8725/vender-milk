import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { RfqStatus } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { EmptyState, PageHeader, btn } from '@/components/dashboard/ui';

const PAGE_SIZE = 10;

const STATUS_META: Record<RfqStatus, { label: string; cls: string }> = {
  NEW: { label: 'Nouă', cls: 'bg-blue-500/10 text-blue-700 border-blue-400/30' },
  IN_REVIEW: { label: 'Analiză', cls: 'bg-amber-500/10 text-amber-700 border-amber-400/30' },
  QUOTED: { label: 'Ofertată', cls: 'bg-purple-500/10 text-purple-700 border-purple-400/30' },
  ACCEPTED: { label: 'Acceptată', cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-400/30' },
  REJECTED: { label: 'Respinsă', cls: 'bg-slate-500/10 text-slate-600 border-slate-400/30' },
};

const TABS = [
  { key: 'ALL', label: 'Toate' },
  { key: 'NEW', label: 'Noi' },
  { key: 'IN_REVIEW', label: 'În analiză' },
  { key: 'QUOTED', label: 'Ofertate' },
  { key: 'ACCEPTED', label: 'Acceptate' },
  { key: 'REJECTED', label: 'Respinse' },
];

export default async function AdminOfertePage({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const params = await searchParams;
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const activeStatus = params?.status && params.status in STATUS_META ? (params.status as RfqStatus) : undefined;
  const where = activeStatus ? { status: activeStatus } : {};

  async function updateRfqStatus(formData: FormData) {
    'use server';
    const id = formData.get('id') as string;
    const status = formData.get('status') as RfqStatus;
    if (!id || !status) return;
    await db.rfq.update({ where: { id }, data: { status } });
    revalidatePath('/admin/oferte');
    revalidatePath('/admin');
  }

  async function deleteRfq(formData: FormData) {
    'use server';
    const id = formData.get('id') as string;
    if (!id) return;
    await db.rfqItem.deleteMany({ where: { rfqId: id } });
    await db.rfq.delete({ where: { id } });
    revalidatePath('/admin/oferte');
    revalidatePath('/admin');
  }

  const [rfqs, filteredCount, totalCount, newCount] = await Promise.all([
    db.rfq.findMany({
      where,
      include: { organization: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.rfq.count({ where }),
    db.rfq.count(),
    db.rfq.count({ where: { status: 'NEW' } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const href = (p: number, st?: string) => `/admin/oferte?page=${p}${st && st !== 'ALL' ? `&status=${st}` : ''}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-200/60">
      <main className="max-w-5xl mx-auto p-3 sm:p-5 space-y-3">
        <PageHeader back={{ href: '/admin', label: 'Admin' }} title={`Cereri ofertă (${totalCount})`} subtitle={`${newCount} noi`} />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/60 backdrop-blur-md p-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-1">
            {TABS.map((t) => {
              const active = (activeStatus ?? 'ALL') === t.key;
              return (
                <Link key={t.key} href={href(1, t.key)} className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all flex items-center gap-1.5 ${active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-white/80'}`}>
                  {t.label}
                  {t.key === 'NEW' && newCount > 0 && (
                    <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-blue-500 text-white' : 'bg-blue-500/15 text-blue-700'}`}>{newCount}</span>
                  )}
                </Link>
              );
            })}
          </div>
          {newCount > 0 && activeStatus !== 'NEW' && (
            <Link href={href(1, 'NEW')} className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:underline">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
              {newCount} noi
            </Link>
          )}
        </div>
        {rfqs.length === 0 ? (
          <EmptyState icon="receipt" title="Nicio cerere găsită" text="Nu există cereri pentru filtrul selectat." />
        ) : (
          <div className="space-y-2.5">
            {rfqs.map((r) => {
              const st = STATUS_META[r.status] ?? STATUS_META.NEW;
              const isNew = r.status === 'NEW';
              return (
                <div key={r.id} className={`rounded-2xl backdrop-blur-xl transition-all p-3 sm:p-3.5 space-y-2 border ${isNew ? 'bg-white/85 border-blue-400/50 ring-1 ring-blue-500/30 shadow-sm' : 'bg-white/70 border-white/80 hover:bg-white/80'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {isNew && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                      <span className="font-mono font-bold text-slate-600 bg-slate-900/5 px-1.5 py-0.5 rounded">{r.referenceCode}</span>
                      <span className="font-semibold text-sm text-slate-900">{r.contactName}</span>
                      {r.companyName && <span className="text-slate-500">· {r.companyName}</span>}
                      <span className="text-slate-400 text-[11px]">{new Date(r.createdAt).toLocaleDateString('ro-RO')}</span>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 bg-white/50 rounded-xl px-2.5 py-1.5 border border-slate-200/50">
                    <a href={`tel:${r.contactPhone}`} className="font-semibold text-blue-600 hover:underline">{r.contactPhone}</a>
                    <span className="text-slate-300">•</span>
                    <a href={`mailto:${r.contactEmail}`} className="hover:underline truncate max-w-[200px] sm:max-w-none">{r.contactEmail}</a>
                    <span className="text-slate-300">•</span>
                    <span className="font-medium text-slate-700">{r.organization?.name ?? 'Vizitator'}</span>
                  </div>

                  {(r.items.length > 0 || r.notes) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {r.items.map((it) => (
                        <span key={it.id} className="rounded-md bg-slate-900/[0.04] border border-slate-200/70 px-2 py-0.5 text-slate-700">
                          <b>{it.quantity}×</b> {it.product.name} <span className="text-slate-400">({it.product.sku})</span>
                        </span>
                      ))}
                      {r.notes && (
                        <span className="rounded-md bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 text-amber-950 truncate max-w-full">
                          <b>Notă:</b> {r.notes}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200/50 flex flex-wrap items-center justify-between gap-2">
                    <form action={updateRfqStatus} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={r.id} />
                      <select name="status" defaultValue={r.status} className="rounded-lg border border-slate-200/80 bg-white/80 px-2 py-1 text-xs font-medium text-slate-700">
                        <option value="NEW">Nouă</option>
                        <option value="IN_REVIEW">În analiză</option>
                        <option value="QUOTED">Ofertă trimisă</option>
                        <option value="ACCEPTED">Acceptată</option>
                        <option value="REJECTED">Respinsă</option>
                      </select>
                      <button type="submit" className={`${btn.secondary} !py-1 !px-2.5 !text-xs !bg-white/80`}>OK</button>
                    </form>

                    <div className="flex items-center gap-1.5">
                      <a href={`mailto:${r.contactEmail}?subject=${encodeURIComponent(`Ofertă Vender-MLK - ${r.referenceCode}`)}`} className={`${btn.primary} !py-1 !px-3 !text-xs`}>
                        Email →
                      </a>
                      <form action={deleteRfq}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="rounded-lg border border-red-300/60 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-500/20">
                          Șterge
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              );
            })}

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/60 backdrop-blur-md px-3.5 py-2 text-xs text-slate-600 shadow-sm">
                <span>Pag. <b>{currentPage}/{totalPages}</b> ({filteredCount})</span>
                <div className="flex items-center gap-1">
                  {currentPage > 1 && (
                    <Link href={href(currentPage - 1, activeStatus)} className={`${btn.secondary} !py-1 !px-2 !text-xs !bg-white/80`}>
                      ←
                    </Link>
                  )}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Link
                      key={p}
                      href={href(p, activeStatus)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                        p === currentPage
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-white/70 border border-slate-200/80 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {p}
                    </Link>
                  ))}
                  {currentPage < totalPages && (
                    <Link href={href(currentPage + 1, activeStatus)} className={`${btn.secondary} !py-1 !px-2 !text-xs !bg-white/80`}>
                      →
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
