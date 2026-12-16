/**
 * src/app/(site)/cos/page.tsx
 * Coșul:
 * Plata online nu există încă, deci „comanda” se face prin ofertă.
 * UI-ul arată ca un checkout clasic + badge-uri de plată.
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

const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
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

function applyQuantities(fd: FormData, cart: CartItem[]): CartItem[] {
  const next: CartItem[] = [];
  for (const item of cart) {
    const raw = fd.get(`qty_${item.id}`);
    const q =
      typeof raw === 'string' && raw.trim() !== ''
        ? Math.trunc(Number(raw))
        : item.q;
    if (Number.isFinite(q) && q > 0) next.push({ id: item.id, q: Math.min(q, MAX_QTY) });
  }
  return next;
}

async function currentUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;
  return db.user.findUnique({
    where: { email: session.user.email },
    include: { organization: true },
  });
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
  const next = applyQuantities(formData, parseCart(jar.get(CART_COOKIE)?.value)).filter(
    (i) => i.id !== id,
  );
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
  const base = await db.rfq.count({
    where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00Z`) } },
  });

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

const inputCls =
  'w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {children}
    </div>
  );
}

/* ---------- Iconițe metode de plată (doar vizual) ---------- */

function PaymentIcons() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {/* Visa */}
      <div className="flex h-8 w-12 items-center justify-center border border-slate-200 bg-white px-1" title="Visa">
        <svg viewBox="0 0 48 16" className="h-4 w-auto" aria-hidden="true">
          <path fill="#1A1F71" d="M19.5 2.5h-3.2l-2 11h3.2l2-11zm13.4 7.2l1.7-4.6.9 4.6h-2.6zm3.5 3.8h3l-2.6-11h-2.8c-.6 0-1.1.3-1.3.9l-4.6 10.1h3.2l.6-1.7h4l.5 1.7zm-8.3-3.5c0-3.5-4.8-3.7-4.8-5.3 0-.5.5-.9 1.5-.9 1.3 0 2.5.3 3.4.6l.6-2.8c-.9-.3-2.1-.6-3.5-.6-3.7 0-6.3 2-6.3 4.8 0 2.1 1.9 3.2 3.3 3.9 1.5.7 2 .9 2 1.5 0 .8-.9 1.1-1.8 1.1-1.5 0-2.4-.4-3.6-.8l-.6 2.9c1.1.5 2.9.8 4.3.8 4.1 0 6.8-2 6.8-5.1zM12.2 2.5L7 13.5H3.7L1.2 4.2C1.1 3.7.9 3.5.5 3.3.1 3.1-.5 2.9-1.2 2.7l.1-.2h5.4c.7 0 1.3.5 1.5 1.3l1.3 7.1 3.3-8.4h3.3z" />
        </svg>
      </div>

      {/* Mastercard */}
      <div className="flex h-8 w-12 items-center justify-center border border-slate-200 bg-white" title="Mastercard">
        <svg viewBox="0 0 48 30" className="h-5 w-auto" aria-hidden="true">
          <circle cx="18" cy="15" r="10" fill="#EB001B" />
          <circle cx="30" cy="15" r="10" fill="#F79E1B" />
          <path d="M24 7.5a10 10 0 0 1 0 15 10 10 0 0 1 0-15z" fill="#FF5F00" />
        </svg>
      </div>

      {/* Google Pay */}
      <div className="flex h-8 items-center justify-center border border-slate-200 bg-white px-2" title="Google Pay">
        <span className="text-[11px] font-semibold tracking-tight text-slate-700">
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
          <span className="ml-0.5 text-slate-600">Pay</span>
        </span>
      </div>

      {/* Apple Pay */}
      <div className="flex h-8 items-center justify-center border border-slate-200 bg-white px-2" title="Apple Pay">
        <span className="flex items-center gap-0.5 text-[11px] font-semibold text-slate-800">
          <svg viewBox="0 0 17 20" className="h-3.5 w-auto" fill="currentColor" aria-hidden="true">
            <path d="M13.9 10.5c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.4.7 1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3-.1 0-2.1-.8-2.2-3.4zM11.5 3.8c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1.1 1.6-1 2.6 1 .1 1.9-.5 2.6-1.2z" />
          </svg>
          Pay
        </span>
      </div>
    </div>
  );
}

/* ---------- Pagina ---------- */

export default async function CosPage({
  searchParams,
}: {
  searchParams: Promise<{ eroare?: string }>;
}) {
  const sp = await searchParams;
  const error = sp.eroare ? ERRORS[sp.eroare] : null;

  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);

  const [user, rows] = await Promise.all([
    currentUser(),
    cart.length
      ? db.product.findMany({
          where: { id: { in: cart.map((i) => i.id) }, ...visible },
          select: {
            id: true,
            slug: true,
            name: true,
            sku: true,
            brand: true,
            basePrice: true,
            currency: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines = cart.flatMap((i) => {
    const p = byId.get(i.id);
    return p ? [{ ...p, q: i.q, unit: Number(p.basePrice) }] : [];
  });

  const totals = new Map<string, number>();
  for (const l of lines) totals.set(l.currency, (totals.get(l.currency) ?? 0) + l.unit * l.q);
  const pieces = lines.reduce((a, l) => a + l.q, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Navigare"
          className="mb-6 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400"
        >
          <Link href="/" className="hover:text-slate-700">
            Acasă
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link href="/produse" className="hover:text-slate-700">
            Produse
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-slate-700">Coș</span>
        </nav>

        {/* Header */}
        <div className="mb-8 border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Coșul tău
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            {lines.length > 0
              ? `${lines.length} ${lines.length === 1 ? 'produs' : 'produse'} · ${pieces} bucăți`
              : 'Nu ai niciun produs în coș.'}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {lines.length === 0 ? (
          /* Empty state */
          <div className="border border-dashed border-slate-300 bg-white px-8 py-16 text-center">
            <p className="text-sm text-slate-600">
              Adaugă produse din catalog și revino aici pentru checkout.
            </p>
            <Link
              href="/produse"
              className="mt-6 inline-flex h-11 items-center justify-center border border-slate-900 bg-slate-900 px-6 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Mergi la catalog
            </Link>
          </div>
        ) : (
          <form action={saveQuantities} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <button type="submit" formNoValidate tabIndex={-1} aria-hidden="true" className="sr-only">
              Actualizează
            </button>

            {/* Honeypot */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            {/* ========== Lista de produse ========== */}
            <div className="min-w-0">
              <div className="border border-slate-200 bg-white">
                <div className="hidden border-b border-slate-200 bg-slate-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid sm:grid-cols-[1fr_6.5rem_7rem] sm:gap-4">
                  <span>Produs</span>
                  <span className="text-center">Cantitate</span>
                  <span className="text-right">Subtotal</span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {lines.map((l) => (
                    <li
                      key={l.id}
                      className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-[1fr_6.5rem_7rem] sm:items-center sm:gap-4"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/produse/${l.slug}`}
                          className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-slate-700"
                        >
                          {l.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">
                          <span className="font-mono tracking-tight">{l.sku}</span>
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
                          className="mt-2 text-xs font-medium text-slate-400 transition hover:text-red-600"
                        >
                          Șterge
                        </button>
                      </div>

                      <div className="flex items-center gap-3 sm:justify-center">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                          Cant.
                        </span>
                        <input
                          name={`qty_${l.id}`}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={MAX_QTY}
                          defaultValue={l.q}
                          aria-label={`Cantitate ${l.name}`}
                          className="h-10 w-20 border border-slate-300 bg-white text-center text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                        />
                      </div>

                      <div className="flex items-center justify-between sm:justify-end">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                          Subtotal
                        </span>
                        <p className="text-sm font-semibold tabular-nums text-slate-900">
                          {money(l.unit * l.q)}{' '}
                          <span className="text-xs font-medium text-slate-500">{l.currency}</span>
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  formNoValidate
                  className="h-10 border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Actualizează cantitățile
                </button>
                <button
                  type="submit"
                  formAction={clearCart}
                  formNoValidate
                  className="text-sm font-medium text-slate-400 transition hover:text-red-600"
                >
                  Golește coșul
                </button>
                <Link
                  href="/produse"
                  className="ml-auto text-sm font-medium text-slate-600 transition hover:text-slate-900"
                >
                  ← Continuă cumpărăturile
                </Link>
              </div>
            </div>

            {/* ========== Checkout panel ========== */}
            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <div className="border border-slate-200 bg-white">
                {/* Sumar */}
                <div className="border-b border-slate-200 px-5 py-5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Sumar comandă
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Produse</dt>
                      <dd className="font-medium tabular-nums text-slate-900">{pieces} buc.</dd>
                    </div>
                    {[...totals.entries()].map(([cur, sum]) => (
                      <div key={cur} className="flex justify-between gap-4 border-t border-slate-100 pt-3">
                        <dt className="text-slate-500">Total estimativ</dt>
                        <dd className="text-xl font-semibold tabular-nums text-slate-900">
                          {money(sum)}{' '}
                          <span className="text-sm font-medium text-slate-500">{cur}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                    Preț de bază. Oferta finală poate diferi în funcție de cantitate.
                  </p>
                </div>

                {/* Date contact */}
                <div className="space-y-4 px-5 py-5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Date de facturare / contact
                  </h2>

                  <Field label="Nume și prenume">
                    <input
                      name="contactName"
                      required
                      maxLength={100}
                      autoComplete="name"
                      defaultValue={user?.fullName ?? ''}
                      className={inputCls}
                    />
                  </Field>

                  <Field label="Companie (opțional)">
                    <input
                      name="companyName"
                      maxLength={120}
                      autoComplete="organization"
                      defaultValue={user?.organization?.name ?? ''}
                      className={inputCls}
                    />
                  </Field>

                  <Field label="Email">
                    <input
                      name="contactEmail"
                      type="email"
                      required
                      maxLength={120}
                      autoComplete="email"
                      inputMode="email"
                      defaultValue={user?.email ?? ''}
                      className={inputCls}
                    />
                  </Field>

                  <Field label="Telefon">
                    <input
                      name="contactPhone"
                      type="tel"
                      required
                      maxLength={20}
                      autoComplete="tel"
                      inputMode="tel"
                      defaultValue={user?.phone ?? ''}
                      className={inputCls}
                    />
                  </Field>

                  <Field label="Mesaj / observații (opțional)">
                    <textarea name="notes" rows={2} maxLength={2000} className={inputCls} />
                  </Field>

                  <label className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
                    <input
                      type="checkbox"
                      name="consent"
                      required
                      className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    <span>
                      Sunt de acord ca datele introduse să fie folosite pentru a-mi trimite oferta.
                    </span>
                  </label>

                  {/* ===== CHECKOUT BUTTON ===== */}
                  <button
                    type="submit"
                    formAction={submitCartRfq}
                    className="flex h-12 w-full items-center justify-center gap-2 bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    Checkout · Cere ofertă
                  </button>

                  <p className="text-center text-[11px] text-slate-400">
                    Nu te obligă la nicio comandă. Plata online vine în curând.
                  </p>

                  {/* ===== Metode de plată (iconițe) ===== */}
                  <div className="border-t border-slate-100 pt-4">
                    <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Metode de plată acceptate
                    </p>
                    <PaymentIcons />
                  </div>
                </div>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}