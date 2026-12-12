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

  const products = await db.product.findMany({ where: { isActive: true }, orderBy: [{ category: 'asc' }, { name: 'asc' }] });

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

  const inputCls = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none';

  return (
    <>
      <SiteAnimations />
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-slate-50/40 pt-12 pb-20 sm:pt-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Consultanță & Ofertare</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Cere o <span className="vm-gradient-text">ofertă personalizată</span>
            </h1>
            <p className="mt-3 text-base text-slate-600">
              Spune-ne ce echipamente ai nevoie (cumpărare sau închiriere), iar echipa Vender-MLK îți răspunde cu o propunere completă.
            </p>
          </div>

          {params.trimis === '1' && params.cod ? (
            <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm space-y-4">
              <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">✓ Cerere trimisă</span>
              <h2 className="text-2xl font-bold text-slate-900">Cod cerere: <span className="text-blue-600">{params.cod}</span></h2>
              <p className="text-sm text-slate-600">Am înregistrat solicitarea ta. Te vom contacta în cel mai scurt timp cu oferta detaliată.</p>
              <div className="pt-2 flex gap-3">
                <Link href="/" className="rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Prima pagină</Link>
                <Link href="/retea" className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Rețea automate →</Link>
              </div>
            </div>
          ) : (
            <form action={submitRfq} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label className="block text-xs font-semibold text-slate-700 mb-1">Nume și prenume *</label><input name="contactName" required defaultValue={dbUser?.fullName ?? ''} placeholder="Ex: Andrei Popescu" className={inputCls} /></div>
                <div><label className="block text-xs font-semibold text-slate-700 mb-1">Telefon *</label><input name="contactPhone" type="tel" required defaultValue={dbUser?.phone ?? ''} placeholder="0765 000 000" className={inputCls} /></div>
                <div><label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label><input name="contactEmail" type="email" required defaultValue={dbUser?.email ?? ''} placeholder="contact@ferma.ro" className={inputCls} /></div>
                <div><label className="block text-xs font-semibold text-slate-700 mb-1">Nume Fermă / Firmă</label><input name="companyName" defaultValue={dbUser?.organization?.name ?? ''} placeholder="Ferma Lactate Bio SRL" className={inputCls} /></div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Modalitate preferată</label>
                  <select name="acquisitionType" className={`${inputCls} bg-white`}>
                    <option value="Cumpărare">Cumpărare echipament</option>
                    <option value="Închiriere">Închiriere lunară</option>
                    <option value="Ambele variante">Vreau ambele variante în ofertă</option>
                  </select>
                </div>
                <div><label className="block text-xs font-semibold text-slate-700 mb-1">Oraș / Județ</label><input name="city" placeholder="Ex: Târgoviște, Dâmbovița" className={inputCls} /></div>
              </div>

              {products.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">Echipamente din catalog (cantitate):</label>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                    {products.map((p) => (
                      <div key={p.id} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.sku} · De la {Number(p.basePrice).toFixed(0)} {p.currency}</p>
                        </div>
                        <input type="number" name={`qty_${p.id}`} min={0} max={50} defaultValue={0} className="w-20 rounded-xl border border-slate-200 px-3 py-1.5 text-center text-sm font-semibold" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Detalii suplimentare (capacitate tanc, POS, interior/exterior)</label>
                <textarea name="notes" rows={3} placeholder="Ex: Dorim 2 automate de exterior de 200L cu plată contactless..." className={inputCls} />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="gdpr"
                  required
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                />
                <span>
                  Sunt de acord cu prelucrarea datelor cu caracter personal în scopul întocmirii și transmiterii ofertei comerciale, conform{' '}
                  <Link href="/confidentialitate" target="_blank" className="font-semibold text-blue-600 hover:underline">
                    Politicii de Confidențialitate (GDPR)
                  </Link>
                  . *
                </span>
              </label>

              <button type="submit" className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer">
                Trimite cererea de ofertă →
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
