import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { RfqStatus } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { Card, EmptyState, PageHeader, btn } from '@/components/dashboard/ui';

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<RfqStatus, { label: string; cls: string }> = {
  NEW: { label: 'Nouă', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  IN_REVIEW: { label: 'În analiză', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  QUOTED: { label: 'Ofertă trimisă', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  ACCEPTED: { label: 'Acceptată', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Respinsă', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default async function AdminOfertePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const currentPage = Math.max(1, Number((await searchParams)?.page) || 1);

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

  const [rfqs, totalCount, newCount] = await Promise.all([
    db.rfq.findMany({
      include: { organization: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.rfq.count(),
    db.rfq.count({ where: { status: 'NEW' } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-5xl mx-auto p-3 sm:p-6 space-y-4">
        <PageHeader back={{ href: '/admin', label: 'Super Admin' }} title={`Cereri de ofertă (${totalCount})`} subtitle={`${newCount} cereri noi neprelucrate`} />

        {newCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs sm:text-sm text-blue-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
              <span>Ai <b>{newCount}</b> {newCount === 1 ? 'cerere nouă' : 'cereri noi'} de ofertă.</span>
            </div>
            {currentPage > 1 && <Link href="/admin/oferte?page=1" className="font-semibold text-blue-700 hover:underline">Pagina 1 →</Link>}
          </div>
        )}

        {rfqs.length === 0 ? (
          <EmptyState icon="receipt" title="Nicio cerere de ofertă primită" text="Solicitările trimise de pe /cerere-oferta vor apărea aici." />
        ) : (
          <div className="space-y-3">
            {rfqs.map((r) => {
              const st = STATUS_BADGE[r.status] ?? STATUS_BADGE.NEW;
              const isNew = r.status === 'NEW';
              return (
                <div key={r.id} className={isNew ? 'rounded-2xl ring-2 ring-blue-500/40' : ''}>
                  <Card>
                    <div className="p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {isNew && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                            <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{r.referenceCode}</span>
                            <h3 className="font-semibold text-sm sm:text-base text-slate-900">
                              {r.contactName}{r.companyName && <span className="text-slate-500 font-normal"> · {r.companyName}</span>}
                            </h3>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{new Date(r.createdAt).toLocaleString('ro-RO')}</p>
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                        <a href={`tel:${r.contactPhone}`} className="font-semibold text-blue-600 hover:underline">📞 {r.contactPhone}</a>
                        <a href={`mailto:${r.contactEmail}`} className="hover:underline truncate">✉️ {r.contactEmail}</a>
                        <span>🏢 <b className="font-medium text-slate-700">{r.organization?.name ?? 'Vizitator nou'}</b></span>
                      </div>

                      {r.items.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {r.items.map((it) => (
                            <span key={it.id} className="rounded-lg bg-slate-100 border border-slate-200/70 px-2 py-1 text-[11px] text-slate-700">
                              <b>{it.quantity}×</b> {it.product.name} <span className="text-slate-400">({it.product.sku})</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {r.notes && <p className="text-xs text-slate-700 bg-amber-50/70 border border-amber-200/60 rounded-lg px-3 py-2"><b>Notă:</b> {r.notes}</p>}

                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <form action={updateRfqStatus} className="flex items-center gap-1.5 w-full sm:w-auto">
                          <input type="hidden" name="id" value={r.id} />
                          <select name="status" defaultValue={r.status} className="flex-1 sm:flex-initial rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700">
                            <option value="NEW">Nouă</option>
                            <option value="IN_REVIEW">În analiză</option>
                            <option value="QUOTED">Ofertă trimisă</option>
                            <option value="ACCEPTED">Acceptată</option>
                            <option value="REJECTED">Respinsă</option>
                          </select>
                          <button type="submit" className={`${btn.secondary} !py-1.5 !px-3 !text-xs`}>Salvează</button>
                        </form>

                        <div className="flex items-center gap-1.5 w-full sm:w-auto">
                          <a href={`mailto:${r.contactEmail}?subject=${encodeURIComponent(`Ofertă Vender-MLK - ${r.referenceCode}`)}`} className={`${btn.primary} !py-1.5 !px-3 !text-xs flex-1 sm:flex-initial text-center`}>
                            Email →
                          </a>
                          <form action={deleteRfq}>
                            <input type="hidden" name="id" value={r.id} />
                            <button type="submit" className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100">
                              Șterge
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-600">
                <span>Pagina <b>{currentPage}</b> din <b>{totalPages}</b> ({totalCount} total)</span>
                <div className="flex items-center gap-1">
                  {currentPage > 1 && <Link href={`/admin/oferte?page=${currentPage - 1}`} className={`${btn.secondary} !py-1.5 !px-2.5 !text-xs`}>←</Link>}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <Link key={p} href={`/admin/oferte?page=${p}`} className={`rounded-lg px-2.5 py-1.5 font-semibold ${p === currentPage ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'}`}>
                      {p}
                    </Link>
                  ))}
                  {currentPage < totalPages && <Link href={`/admin/oferte?page=${currentPage + 1}`} className={`${btn.secondary} !py-1.5 !px-2.5 !text-xs`}>→</Link>}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
