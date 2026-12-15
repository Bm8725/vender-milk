import crypto from 'crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import SiteAnimations from '@/components/site/animations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cere ofertă | vendormilk.online',
  description: 'Solicită o ofertă personalizată pentru automate de lapte, tancuri de răcire sau consumabile.',
};

export default async function CerereOfertaPage({
  searchParams,
}: {
  searchParams: Promise<{ trimis?: string; cod?: string }>;
}) {
  const params = await searchParams;
  const { data: session } = await auth.getSession();
  const dbUser = session?.user
    ? await db.user.findUnique({ where: { email: session.user.email }, include: { organization: true } })
    : null;
const products = await db.product.findMany({ 
  where: { isActive: true }, 
  orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }] 
});

  async function submitRfq(formData: FormData) {
    'use server';
    const contactName = (formData.get('contactName') as string)?.trim();
    const contactEmail = (formData.get('contactEmail') as string)?.trim();
    const contactPhone = (formData.get('contactPhone') as string)?.trim();
    const companyName = (formData.get('companyName') as string)?.trim() || null;
    const acquisitionType = (formData.get('acquisitionType') as string)?.trim() || 'Cumpărare';
    const city = (formData.get('city') as string)?.trim() || '';
    const extraNotes = (formData.get('notes') as string)?.trim() || '';
    const gdprAccepted = formData.get('gdpr') === 'on';

    if (!contactName || !contactEmail || !contactPhone || !gdprAccepted) return;

    const selectedItems: { productId: string; quantity: number }[] = [];
    for (const p of products) {
      const qty = Number(formData.get(`qty_${p.id}`) || 0);
      if (qty > 0) selectedItems.push({ productId: p.id, quantity: qty });
    }

    const referenceCode = `RFQ-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const notes = [`Modalitate: ${acquisitionType}`, city && `Localitate: ${city}`, extraNotes, 'Acord GDPR: Da']
      .filter(Boolean)
      .join(' | ');

    await db.rfq.create({
      data: {
        referenceCode,
        status: 'NEW',
        organizationId: dbUser?.organizationId ?? null,
        contactName,
        contactEmail,
        contactPhone,
        companyName,
        notes,
        ...(selectedItems.length > 0 ? { items: { create: selectedItems } } : {}),
      },
    });

    redirect(`/cerere-oferta?trimis=1&cod=${encodeURIComponent(referenceCode)}`);
  }

  const inputCls = 'w-full rounded-xl border border-slate-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10';
  const labelCls = 'mb-1.5 block text-xs font-semibold tracking-tight text-slate-800';

  return (
    <>
      <SiteAnimations />
      <section className="min-h-screen bg-slate-50/70 pt-12 pb-20 sm:pt-16">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="border-b border-slate-900/10 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Consultanță &amp; Ofertare B2B</p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-slate-950 sm:text-5xl">Solicită o ofertă personalizată</h1>
            <p className="mt-3 max-w-2xl text-base text-slate-600">
              Spune-ne ce echipamente ai nevoie (cumpărare sau închiriere), iar echipa vendormilk.online îți pregătește o propunere completă.
            </p>
          </div>

          {params.trimis === '1' && params.cod ? (
            <div className="space-y-5 rounded-2xl border border-slate-900/15 bg-white p-8 shadow-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Solicitare înregistrată
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Cod referință</p>
                <h2 className="mt-1 font-mono text-2xl font-bold text-slate-950 sm:text-3xl">{params.cod}</h2>
                <p className="mt-2 text-sm text-slate-600">Am înregistrat solicitarea ta și te vom contacta în cel mai scurt timp cu oferta detaliată.</p>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-slate-900/10 pt-5">
                <Link href="/" className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">Prima pagină</Link>
                <Link href="/retea" className="rounded-xl border border-slate-900/15 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50">Rețea automate →</Link>
              </div>
            </div>
          ) : (
            <form action={submitRfq} className="divide-y divide-slate-900/10 rounded-2xl border border-slate-900/10 bg-white shadow-xs">
              <div className="space-y-4 p-6 sm:p-8">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">01. Date de contact</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className={labelCls}>Nume și prenume *</label><input name="contactName" required defaultValue={dbUser?.fullName ?? ''} placeholder="Ex: Andrei Popescu" className={inputCls} /></div>
                  <div><label className={labelCls}>Telefon *</label><input name="contactPhone" type="tel" required defaultValue={dbUser?.phone ?? ''} placeholder="0765 000 000" className={inputCls} /></div>
                  <div><label className={labelCls}>Email *</label><input name="contactEmail" type="email" required defaultValue={dbUser?.email ?? ''} placeholder="contact@ferma.ro" className={inputCls} /></div>
                  <div><label className={labelCls}>Nume Fermă / Firmă</label><input name="companyName" defaultValue={dbUser?.organization?.name ?? ''} placeholder="Ferma Lactate Bio SRL" className={inputCls} /></div>
                </div>
              </div>

              <div className="space-y-4 p-6 sm:p-8">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">02. Detalii proiect</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Modalitate preferată</label>
                    <select name="acquisitionType" className={inputCls}>
                      <option value="Cumpărare">Cumpărare echipament</option>
                      <option value="Închiriere">Închiriere lunară</option>
                      <option value="Ambele variante">Vreau ambele variante în ofertă</option>
                    </select>
                  </div>
                  <div><label className={labelCls}>Oraș / Județ</label><input name="city" placeholder="Ex: Târgoviște, Dâmbovița" className={inputCls} /></div>
                </div>
                <div>
                  <label className={labelCls}>Detalii suplimentare (capacitate tanc, POS, interior/exterior)</label>
                  <textarea name="notes" rows={3} placeholder="Ex: Dorim 2 automate de exterior de 200L cu plată contactless..." className={inputCls} />
                </div>
              </div>

              {products.length > 0 && (
                <div className="space-y-3 p-6 sm:p-8">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">03. Echipamente din catalog</h2>
                    <span className="text-xs text-slate-500">Cantitate dorită</span>
                  </div>
                  <div className="divide-y divide-slate-900/10 rounded-xl border border-slate-900/10">
                    {products.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div>
                          <p className="text-sm font-semibold text-slate-950">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.sku} · De la {Number(p.basePrice).toFixed(0)} {p.currency}</p>
                        </div>
                        <input type="number" name={`qty_${p.id}`} min={0} max={50} defaultValue={0} aria-label={`Cantitate ${p.name}`} className="w-20 rounded-lg border border-slate-900/15 bg-slate-50/50 px-2.5 py-1.5 text-center text-sm font-semibold text-slate-950 focus:border-slate-950 focus:bg-white focus:outline-none" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-4 bg-slate-50/50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" name="gdpr" required className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950" />
                  <span>Sunt de acord cu prelucrarea datelor conform <Link href="/confidentialitate" className="font-semibold text-slate-950 underline underline-offset-2">Politicii de confidențialitate</Link>. *</span>
                </label>
                <button type="submit" className="shrink-0 rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">Trimite solicitarea</button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
