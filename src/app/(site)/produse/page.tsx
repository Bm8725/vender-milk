/**
 * src/app/(site)/cerere-oferta/page.tsx
 * Cerere de ofertă (RFQ): produs principal + alte produse opționale + date de contact.
 * Funcționează și fără cont; dacă utilizatorul e logat, datele se completează automat.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Cere o ofertă | vendormilk.online',
  description: 'Trimite o cerere de ofertă pentru produsele de automatizare din catalog.',
};

const BASE = '/cerere-oferta';
const MAX_QTY = 9999;
const MAX_EXTRA_ITEMS = 50;

const ERRORS: Record<string, string> = {
  date: 'Completează numele, un email valid și un număr de telefon valid.',
  produse: 'Alege cel puțin un produs din catalog.',
  acord: 'Bifează acordul pentru prelucrarea datelor, ca să putem trimite oferta.',
  server: 'Nu am putut trimite cererea acum. Încearcă din nou în câteva momente.',
};

/* ---------- Utilitare ---------- */

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

const qtyOf = (raw: string) => {
  const n = Math.trunc(Number(raw));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), MAX_QTY) : 0;
};

const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\-\s.]{7,20}$/;

async function currentUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;
  return db.user.findUnique({ where: { email: session.user.email }, include: { organization: true } });
}

/* ---------- Acțiune ---------- */

async function submitRfq(formData: FormData) {
  'use server';

  const slug = str(formData, 'productSlug');
  const back = (code: string) =>
    redirect(`${BASE}?eroare=${code}${slug ? `&product=${encodeURIComponent(slug)}` : ''}`);

  // Câmp-capcană pentru boți: un om nu îl vede și nu îl completează
  if (str(formData, 'website')) redirect(`${BASE}?ok=1`);

  const contactName = str(formData, 'contactName').slice(0, 100);
  const contactEmail = str(formData, 'contactEmail').slice(0, 120);
  const contactPhone = str(formData, 'contactPhone').slice(0, 20);
  const companyName = str(formData, 'companyName').slice(0, 120) || null;
  const notes = str(formData, 'notes').slice(0, 2000) || null;

  if (!contactName || !EMAIL_RE.test(contactEmail) || !PHONE_RE.test(contactPhone)) back('date');
  if (formData.get('consent') !== 'on') back('acord');

  // Produse: principalul + cele bifate în listă; cantitățile pentru același produs se adună
  const qty = new Map<string, number>();
  const notesByProduct = new Map<string, string>();

  const mainId = str(formData, 'mainProductId');
  const mainQty = qtyOf(str(formData, 'mainQty'));
  if (mainId && mainQty > 0) {
    qty.set(mainId, mainQty);
    const mainNotes = str(formData, 'mainNotes').slice(0, 500);
    if (mainNotes) notesByProduct.set(mainId, mainNotes);
  }

  let extras = 0;
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith('qty_') || typeof value !== 'string') continue;
    const q = qtyOf(value);
    if (q <= 0) continue;
    if (++extras > MAX_EXTRA_ITEMS) break;
    const id = key.slice(4);
    qty.set(id, Math.min((qty.get(id) ?? 0) + q, MAX_QTY));
  }

  if (qty.size === 0) back('produse');

  // Păstrăm doar produsele reale și active (nu ne bazăm pe ce vine din formular)
  const valid = await db.product.findMany({
    where: { id: { in: [...qty.keys()] }, isActive: true },
    select: { id: true },
  });
  if (valid.length === 0) back('produse');

  const user = await currentUser();
  const organizationId = user?.organizationId ?? null;

  const year = new Date().getFullYear();
  const base = await db.rfq.count({ where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00Z`) } } });

  let referenceCode: string | null = null;
  for (let attempt = 0; attempt < 5 && !referenceCode; attempt++) {
    const code = `RFQ-${year}-${String(base + 1 + attempt).padStart(4, '0')}`;
    try {
      const rfq = await db.rfq.create({
        data: {
          referenceCode: code,
          contactName,
          contactEmail,
          contactPhone,
          companyName,
          notes,
          organizationId,
          items: {
            create: valid.map((p) => ({
              productId: p.id,
              quantity: qty.get(p.id) ?? 1,
              customNotes: notesByProduct.get(p.id) ?? null,
            })),
          },
        },
        select: { referenceCode: true },
      });
      referenceCode = rfq.referenceCode;
    } catch (e) {
      if (errCode(e) !== 'P2002') break; // alt tip de eroare: renunțăm
    }
  }

  if (!referenceCode) back('server');

  revalidatePath('/admin/oferte');
  redirect(`${BASE}?ok=1&ref=${referenceCode}`);
}

/* ---------- Stiluri ---------- */

// text-base pe mobil: evită zoom-ul automat din iOS la focus
const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-sm';

function Field({ label, hint, className = '', children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-slate-800">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Card({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-3 text-base font-semibold text-slate-900">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">{step}</span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/* ---------- Pagina ---------- */

type SP = { product?: string; ok?: string; ref?: string; eroare?: string };

export default async function CerereOfertaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;

  /* Confirmare după trimitere */
  if (sp.ok === '1') {
    const ref = sp.ref && /^RFQ-\d{4}-\d{4,}$/.test(sp.ref) ? sp.ref : null;
    return (
      <div className="bg-slate-50">
        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">Cererea a fost trimisă</h1>
            <p className="mt-2 text-base text-slate-600">
              Echipa noastră analizează cererea și te contactează cu oferta.
            </p>
            {ref && (
              <p className="mt-5 inline-block rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
                Cod de referință: <b className="font-mono text-slate-900">{ref}</b>
              </p>
            )}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/produse" className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">
                Înapoi la produse
              </Link>
              <Link href={BASE} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Cerere nouă
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const error = sp.eroare ? ERRORS[sp.eroare] : null;
  const activeWhere = { isActive: true, OR: [{ vendorId: null }, { vendor: { isActive: true } }] };

  const [user, selected, products] = await Promise.all([
    currentUser(),
    sp.product
      ? db.product.findFirst({
          where: { slug: sp.product, ...activeWhere },
          select: { id: true, slug: true, name: true, sku: true, brand: true, images: true },
        })
      : Promise.resolve(null),
    db.product.findMany({
      where: activeWhere,
      orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
      take: 300,
      select: { id: true, name: true, sku: true, brand: true, category: { select: { name: true } } },
    }),
  ]);

  // Produsul din link trebuie să fie în listă chiar dacă a depășit limita de 300
  const list = selected && !products.some((p) => p.id === selected.id)
    ? [{ id: selected.id, name: selected.name, sku: selected.sku, brand: selected.brand, category: null }, ...products]
    : products;

  const groups = new Map<string, typeof list>();
  for (const p of list) {
    const key = p.category?.name ?? 'Necategorizat';
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  const steps: [string, string][] = [
    ['Trimiți cererea', 'Alegi produsele și lași datele de contact.'],
    ['Analizăm cerința', 'Verificăm disponibilitatea și configurația potrivită.'],
    ['Primești oferta', 'Te contactăm cu o ofertă personalizată.'],
  ];

  return (
    <div className="bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <nav aria-label="Navigare" className="flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
            <Link href="/" className="hover:text-slate-900">Acasă</Link>
            <span className="text-slate-300">/</span>
            <Link href="/produse" className="hover:text-slate-900">Produse</Link>
            <span className="text-slate-300">/</span>
            <span className="font-medium text-slate-700">Cerere ofertă</span>
          </nav>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Cere o ofertă</h1>
          <p className="mt-2 max-w-2xl text-base text-slate-600">
            Spune-ne ce produse te interesează și te contactăm cu o ofertă personalizată.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <form action={submitRfq} className="min-w-0 space-y-5">
            <input type="hidden" name="productSlug" value={selected?.slug ?? ''} />
            {/* Capcană pentru boți */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            {error && (
              <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {error}
              </p>
            )}

            <Card step={1} title="Produsul dorit">
              {selected && (
                <div className="mb-5 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                  {selected.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.images[0]} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1" />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] text-slate-400">Foto</div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-700">Produs selectat din catalog</p>
                    <p className="truncate text-sm font-semibold text-slate-900">{selected.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      <span className="font-mono">{selected.sku}</span>
                      {selected.brand ? ` · ${selected.brand}` : ''}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <Field label="Produs">
                  <select name="mainProductId" required defaultValue={selected?.id ?? ''} className={inputCls}>
                    <option value="" disabled>Alege un produs</option>
                    {[...groups.entries()].map(([cat, items]) => (
                      <optgroup key={cat} label={cat}>
                        {items.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </Field>
                <Field label="Cantitate">
                  <input name="mainQty" type="number" inputMode="numeric" min={1} max={MAX_QTY} defaultValue={1} required className={inputCls} />
                </Field>
                <Field label="Cerințe pentru acest produs (opțional)" hint="Ex: tensiune, configurație, accesorii, branding personalizat." className="sm:col-span-2">
                  <textarea name="mainNotes" rows={2} maxLength={500} className={inputCls} />
                </Field>
              </div>

              {groups.size > 0 && (
                <details className="group mt-6 rounded-xl border border-slate-200">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                    Adaugă și alte produse (opțional)
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <div className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
                    {[...groups.entries()].map(([cat, items]) => (
                      <div key={cat}>
                        <p className="sticky top-0 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{cat}</p>
                        <ul className="divide-y divide-slate-100">
                          {items.map((p) => (
                            <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                              <label htmlFor={`qty_${p.id}`} className="min-w-0 flex-1 cursor-pointer">
                                <span className="block truncate text-sm font-medium text-slate-900">{p.name}</span>
                                <span className="block truncate text-xs text-slate-500">
                                  <span className="font-mono">{p.sku}</span>
                                  {p.brand ? ` · ${p.brand}` : ''}
                                </span>
                              </label>
                              <input
                                id={`qty_${p.id}`}
                                name={`qty_${p.id}`}
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={MAX_QTY}
                                defaultValue={0}
                                aria-label={`Cantitate ${p.name}`}
                                className="h-11 w-20 shrink-0 rounded-xl border border-slate-300 bg-white px-2 text-center text-base text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:h-10 sm:text-sm"
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <p className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">Lasă 0 la produsele pe care nu le vrei în ofertă.</p>
                </details>
              )}
            </Card>

            <Card step={2} title="Date de contact">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nume și prenume">
                  <input name="contactName" required maxLength={100} autoComplete="name" defaultValue={user?.fullName ?? ''} className={inputCls} />
                </Field>
                <Field label="Companie (opțional)">
                  <input name="companyName" maxLength={120} autoComplete="organization" defaultValue={user?.organization?.name ?? ''} className={inputCls} />
                </Field>
                <Field label="Email">
                  <input name="contactEmail" type="email" required maxLength={120} autoComplete="email" inputMode="email" defaultValue={user?.email ?? ''} className={inputCls} />
                </Field>
                <Field label="Telefon">
                  <input name="contactPhone" type="tel" required maxLength={20} autoComplete="tel" inputMode="tel" defaultValue={user?.phone ?? ''} className={inputCls} />
                </Field>
              </div>
            </Card>

            <Card step={3} title="Detalii suplimentare">
              <Field label="Mesaj (opțional)" hint="Termen de livrare dorit, loc de montaj, alte cerințe.">
                <textarea name="notes" rows={4} maxLength={2000} className={inputCls} />
              </Field>

              <label className="mt-5 flex items-start gap-3 text-sm text-slate-600">
                <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-blue-600" />
                <span>Sunt de acord ca datele introduse să fie folosite pentru a-mi trimite oferta solicitată.</span>
              </label>
            </Card>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:w-auto sm:text-sm"
            >
              Trimite cererea de ofertă
            </button>
          </form>

          {/* Cum funcționează */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-slate-900">Cum funcționează</h2>
              <ol className="mt-4 space-y-4">
                {steps.map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">{i + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{title}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                Cererea de ofertă nu te obligă la nicio comandă.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}