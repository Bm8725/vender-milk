import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { RfqStatus } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { Card, CardHeader, EmptyState, PageHeader, btn } from '@/components/dashboard/ui';

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<RfqStatus, { label: string; cls: string }> = {
  NEW: { label: 'Nouă', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  IN_REVIEW: { label: 'În analiză', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  QUOTED: { label: 'Ofertă trimisă', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  ACCEPTED: { label: 'Acceptată', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Respinsă', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default async function AdminOfertePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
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

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la Super Admin' }}
          title={`Cereri de ofertă (${totalCount})`}
          subtitle={`${newCount} cereri noi neprelucrate`}
        />

        {newCount > 0 && (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse" />
              <p>
                Ai <b>{newCount}</b> {newCount === 1 ? 'cerere nouă' : 'cereri noi'} care așteaptă răspuns.
              </p>
            </div>
            {currentPage > 1 && (
              <Link href="/admin/oferte?page=1" className="text-xs font-semibold text-blue-700 hover:underline">
                Vezi cele mai noi →
              </Link>
            )}
          </div>
        )}

        {rfqs.length === 0 ? (
          <EmptyState
            icon="receipt"
            title="Nicio cerere de ofertă primită"
            text="Când un fermier completează formularul de pe /cerere-oferta, solicitarea apare aici."
          />
        ) : (
          <div className="space-y-4">
            {rfqs.map((r) => {
              const st = STATUS_BADGE[r.status] ?? STATUS_BADGE.NEW;
              const isNew = r.status === 'NEW';

              return (
                <div key={r.id} className={isNew ? 'rounded-2xl ring-2 ring-blue-500/30' : ''}>
                  <Card>
                    <CardHeader
                      title={`${isNew ? '🔵 ' : ''}${r.referenceCode} · ${r.contactName}${r.companyName ? ` (${r.companyName})` : ''}`}
                      hint={new Date(r.createdAt).toLocaleString('ro-RO')}
                      action={<span className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.cls}`}>{st.label}</span>}
                    />

                    <div className="p-5 space-y-4">
                      <div className="grid sm:grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-semibold">Telefon</p>
                          <a href={`tel:${r.contactPhone}`} className="font-semibold text-blue-600 hover:underline">{r.contactPhone}</a>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-semibold">Email</p>
                          <a href={`mailto:${r.contactEmail}`} className="font-medium text-slate-800 hover:underline">{r.contactEmail}</a>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-semibold">Cont / Fermă în sistem</p>
                          <p className="font-medium text-slate-800">{r.organization?.name ?? 'Vizitator nou'}</p>
                        </div>
                      </div>

                      {r.items.length > 0 && (
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1">
                          <p className="font-semibold text-slate-700">Echipamente solicitate:</p>
                          {r.items.map((it) => (
                            <p key={it.id} className="text-slate-600">
                              • <b>{it.quantity}x</b> {it.product.name} ({it.product.sku})
                            </p>
                          ))}
                        </div>
                      )}

                      {r.notes && (
                        <p className="text-xs text-slate-700 bg-amber-50/50 border border-amber-100 rounded-xl p-3">
                          <b>Detalii:</b> {r.notes}
                        </p>
                      )}

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <form action={updateRfqStatus} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={r.id} />
                          <select name="status" defaultValue={r.status} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                            <option value="NEW">Nouă</option>
                            <option value="IN_REVIEW">În analiză</option>
                            <option value="QUOTED">Ofertă trimisă</option>
                            <option value="ACCEPTED">Acceptată</option>
                            <option value="REJECTED">Respinsă</option>
                          </select>
                          <button type="submit" className={btn.secondary}>Salvează status</button>
                        </form>

                        <div className="flex items-center gap-2">
                          <a href={`mailto:${r.contactEmail}?subject=${encodeURIComponent(`Ofertă Vender-MLK - ${r.referenceCode}`)}`} className={btn.primary}>
                            Răspunde pe email →
                          </a>
                          <form action={deleteRfq}>
                            <input type="hidden" name="id" value={r.id} />
                            <button type="submit" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100">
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
              <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                <span>Pagina <b>{currentPage}</b> din <b>{totalPages}</b> ({totalCount} cereri)</span>
                <div className="flex gap-2">
                  {currentPage > 1 && <Link href={`/admin/oferte?page=${currentPage - 1}`} className={btn.secondary}>← Anterior</Link>}
                  {currentPage < totalPages && <Link href={`/admin/oferte?page=${currentPage + 1}`} className={btn.secondary}>Următor →</Link>}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
