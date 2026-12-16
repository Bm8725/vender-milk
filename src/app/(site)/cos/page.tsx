/**
 * src/app/(site)/cos/page.tsx
 * Coșul: produsele adăugate din pagina de detalii. Se trimite ca cerere de ofertă (Rfq).
 * Plata online nu există încă, deci „comanda” se face prin ofertă.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Coș | vendormilk.online',
  robots: { index: false, follow: false },
};

const BASE = '/cos';
const CART_COOKIE = 'vm_cart';
const MAX_QTY = 9999;
const MAX_ITEMS = 50;

const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const ERRORS: Record<string, string> = {
  date: 'Completează numele, un email valid și un număr de telefon valid.',
  acord: 'Bifează acordul pentru prelucrarea datelor, ca să putem trimite oferta.',
  gol: 'Coșul este gol. Adaugă cel puțin un produs.',
  server: 'Nu am putut trimite cererea acum. Încearcă din nou în câteva momente.',
};

const money = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\-\s.]{7,20}$/;
const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

/* ---------- Coș (cookie) ---------- */

type CartItem = { id: string; q: number };
type Jar = Awaited<ReturnType<typeof cookies>>;

function parseCart(raw: string | undefined): CartItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: CartItem[] = [];
    for (const x of arr) {
      if (x && typeof x.id === 'string' && Number.isInteger(x.q) && x.q > 0) {
        out.push({ id: x.id.slice(0, 64), q: Math.min(x.q, MAX_QTY) });
      }
      if (out.length >= MAX_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function writeCart(jar: Jar, items: CartItem[]) {
  if (items.length === 0) {
    jar.delete(CART_COOKIE);
    return;
  }
  jar.set(CART_COOKIE, JSON.stringify(items), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === 'production',
  });
}

// Aplică cantitățile din formular (qty_<id>) peste coșul din cookie; 0 elimină produsul
function applyQuantities(fd: FormData, cart: CartItem[]): CartItem[] {
  const next: CartItem[] = [];
  for (const item of cart) {
    const raw = fd.get(`qty_${item.id}`);
    const q = typeof raw === 'string' && raw.trim() !== '' ? Math.trunc(Number(raw)) : item.q;
    if (Number.isFinite(q) && q > 0) next.push({ id: item.id, q: Math.min(q, MAX_QTY) });
  }
  return next;
}

async function currentUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;
  return db.user.findUnique({ where: { email: session.user.email }, include: { organization: true } });
}

/* ---------- Acțiuni ---------- */

async function saveQuantities(formData: FormData) {
  'use server';
  const jar = await cookies();
  writeCart(jar, applyQuantities(formData, parseCart(jar.get(CART_COOKIE)?.value)));
  revalidatePath(BASE);
  redirect(BASE);
}

async function removeItem(formData: FormData) {
  'use server';
  const id = str(formData, 'remove');
  const jar = await cookies();
  const next = applyQuantities(formData, parseCart(jar.get(CART_COOKIE)?.value)).filter((i) => i.id !== id);
  writeCart(jar, next);
  revalidatePath(BASE);
  redirect(BASE);
}

async function clearCart() {
  'use server';
  (await cookies()).delete(CART_COOKIE);
  revalidatePath(BASE);
  redirect(BASE);
}

async function submitCartRfq(formData: FormData) {
  'use server';
  const back = (code: string) => redirect(`${BASE}?eroare=${code}`);

  // Câmp-capcană pentru boți
  if (str(formData, 'website')) redirect('/cerere-oferta?ok=1');

  const contactName = str(formData, 'contactName').slice(0, 100);
  const contactEmail = str(formData, 'contactEmail').slice(0, 120);
  const contactPhone = str(formData, 'contactPhone').slice(0, 20);
  const companyName = str(formData, 'companyName').slice(0, 120) || null;
  const notes = str(formData, 'notes').slice(0, 2000) || null;

  if (!contactName || !EMAIL_RE.test(contactEmail) || !PHONE_RE.test(contactPhone)) back('date');
  if (formData.get('consent') !== 'on') back('acord');

  const jar = await cookies();
  const cart = applyQuantities(formData, parseCart(jar.get(CART_COOKIE)?.value));
  if (cart.length === 0) back('gol');

  // Doar produse reale și vizibile
  const valid = await db.product.findMany({
    where: { id: { in: cart.map((i) => i.id) }, ...visible },
    select: { id: true },
  });
  const validIds = new Set(valid.map((p) => p.id));
  const items = cart.filter((i) => validIds.has(i.id));
  if (items.length === 0) back('gol');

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
          items: { create: items.map((i) => ({ productId: i.id, quantity: i.q })) },
        },
        select: { referenceCode: true },
      });
      referenceCode = rfq.referenceCode;
    } catch (e) {
      if (errCode(e) !== 'P2002') break;
    }
  }
  if (!referenceCode) back('server');

  jar.delete(CART_COOKIE);
  revalidatePath('/admin/oferte');
  redirect(`/cerere-oferta?ok=1&ref=${referenceCode}`);
}

/* ---------- Stiluri ---------- */

// text-base pe mobil: evită zoom-ul automat din iOS la focus
const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-sm';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

/* ---------- Pagina ---------- */

export default async function CosPage({ searchParams }: { searchParams: Promise<{ eroare?: string }> }) {
  const sp = await searchParams;
  const error = sp.eroare ? ERRORS[sp.eroare] : null;

  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);

  const [user, rows] = await Promise.all([
    currentUser(),
    cart.length
      ? db.product.findMany({
          where: { id: { in: cart.map((i) => i.id) }, ...visible },
          select: { id: true, slug: true, name: true, sku: true, brand: true, basePrice: true, currency: true },
        })
      : Promise.resolve([]),
  ]);

  // Păstrăm ordinea din coș și scoatem produsele care nu mai există sau au fost ascunse
  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines = cart.flatMap((i) => {
    const p = byId.get(i.id);
    return p ? [{ ...p, q: i.q, unit: Number(p.basePrice) }] : [];
  });

  const totals = new Map<string, number>();
  for (const l of lines) totals.set(l.currency, (totals.get(l.currency) ?? 0) + l.unit * l.q);
  const pieces = lines.reduce((a, l) => a + l.q, 0);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <nav aria-label="Navigare" className="flex items-center gap-x-1.5 py-3 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">Acasă</Link>
          <span aria-hidden="true">/</span>
          <Link href="/produse" className="hover:text-slate-900">Produse</Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-700">Coș</span>
        </nav>

        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Coșul tău</h1>
        <p className="mt-1 text-sm text-slate-500">
          {lines.length > 0
            ? `${lines.length} ${lines.length === 1 ? 'produs' : 'produse'}, ${pieces} buc. Trimite lista ca cerere de ofertă.`
            : 'Nu ai niciun produs în coș.'}
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800">
            {error}
          </p>
        )}

        {lines.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed border-slate-300 p-10 text-center">
            <p className="text-sm text-slate-600">Adaugă produse din catalog și revino aici ca să ceri oferta.</p>
            <Link href="/produse" className="mt-4 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Mergi la produse
            </Link>
          </div>
        ) : (
          <form action={saveQuantities} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            {/* Enter într-un câmp trebuie să salveze cantitățile, nu să șteargă un produs */}
            <button type="submit" formNoValidate tabIndex={-1} aria-hidden="true" className="sr-only">
              Actualizează
            </button>

            {/* Câmp-capcană pentru boți */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            {/* Produse */}
            <div className="min-w-0">
              <ul className="divide-y divide-slate-100 border-y border-slate-200">
                {lines.map((l) => (
                  <li key={l.id} className="flex gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <Link href={`/produse/${l.slug}`} className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700">
                        {l.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-mono">{l.sku}</span>
                        {l.brand ? ` · ${l.brand}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {money(l.unit)} {l.currency} / buc
                      </p>
                      <button
                        type="submit"
                        formAction={removeItem}
                        formNoValidate
                        name="remove"
                        value={l.id}
                        className="mt-2 text-xs font-medium text-red-600 hover:underline"
                      >
                        Șterge din coș
                      </button>
                    </div>
                    <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                      <input
                        name={`qty_${l.id}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={MAX_QTY}
                        defaultValue={l.q}
                        aria-label={`Cantitate ${l.name}`}
                        className="h-11 w-20 rounded-lg border border-slate-300 bg-white text-center text-base text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:h-10 sm:text-sm"
                      />
                      <p className="text-sm font-semibold tabular-nums text-slate-900">
                        {money(l.unit * l.q)} <span className="text-xs font-medium text-slate-500">{l.currency}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  formNoValidate
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Actualizează cantitățile
                </button>
                <button
                  type="submit"
                  formAction={clearCart}
                  formNoValidate
                  className="text-sm font-medium text-slate-500 hover:text-red-600 hover:underline"
                >
                  Golește coșul
                </button>
                <Link href="/produse" className="ml-auto text-sm font-medium text-blue-700 hover:underline">
                  ← Continuă cumpărăturile
                </Link>
              </div>
            </div>

            {/* Sumar și date de contact */}
            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-base font-semibold text-slate-900">Sumar</h2>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Produse</dt>
                    <dd className="font-medium text-slate-900">{pieces} buc.</dd>
                  </div>
                  {[...totals.entries()].map(([cur, sum]) => (
                    <div key={cur} className="flex justify-between gap-4">
                      <dt className="text-slate-500">Total estimativ</dt>
                      <dd className="text-lg font-semibold tabular-nums text-slate-900">
                        {money(sum)} <span className="text-xs font-medium text-slate-500">{cur}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-slate-500">
                  Calculat la prețul de bază. Oferta finală poate diferi, în funcție de cantitate și configurație.
                </p>
              </div>

              <div className="space-y-3 pt-4">
                <h2 className="text-base font-semibold text-slate-900">Date de contact</h2>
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
                <Field label="Mesaj (opțional)">
                  <textarea name="notes" rows={3} maxLength={2000} className={inputCls} />
                </Field>

                <label className="flex items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600" />
                  <span>Sunt de acord ca datele introduse să fie folosite pentru a-mi trimite oferta solicitată.</span>
                </label>

                <button
                  type="submit"
                  formAction={submitCartRfq}
                  className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  Trimite cererea de ofertă
                </button>
                <p className="text-center text-xs text-slate-500">Nu te obligă la nicio comandă.</p>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}