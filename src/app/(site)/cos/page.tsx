/**
 * src/app/(site)/cos/page.tsx
 * Cart — list + summary + shipping + Checkout button
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Cart | vendormilk.online',
  robots: { index: false, follow: false },
};

const BASE = '/cos';
const CART_COOKIE = 'vm_cart';
const MAX_QTY = 9999;
const MAX_ITEMS = 50;

const SHIPPING_THRESHOLD = 200; // lei
const SHIPPING_COST = 30;       // lei
const SHIPPING_CURRENCY = 'RON';

const press =
  'select-none touch-manipulation transition-all duration-100 ease-out active:scale-[0.95] active:brightness-90 active:shadow-inner';

const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const money = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

/* ---------- Cart (cookie) ---------- */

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

/* ---------- Actions ---------- */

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

/* ---------- Page ---------- */

export default async function CosPage() {
  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);

  const rows = cart.length
    ? await db.product.findMany({
        where: { id: { in: cart.map((i) => i.id) }, ...visible },
        select: {
          id: true,
          slug: true,
          name: true,
          sku: true,
          brand: true,
          basePrice: true,
          currency: true,
          images: true,
        },
      })
    : [];

  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines = cart.flatMap((i) => {
    const p = byId.get(i.id);
    if (!p) return [];
    const { images, ...rest } = p;
    return [{ ...rest, image: images?.[0] ?? null, q: i.q, unit: Number(p.basePrice) }];
  });

  const totals = new Map<string, number>();
  for (const l of lines) totals.set(l.currency, (totals.get(l.currency) ?? 0) + l.unit * l.q);
  const pieces = lines.reduce((a, l) => a + l.q, 0);

  // Shipping (doar pe RON)
  const ronSubtotal = totals.get(SHIPPING_CURRENCY) ?? 0;
  const shipping =
    ronSubtotal > 0 && ronSubtotal < SHIPPING_THRESHOLD ? SHIPPING_COST : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400"
        >
          <Link href="/" className="hover:text-slate-700">
            Home
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link href="/produse" className="hover:text-slate-700">
            Products
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-slate-700">Cart</span>
        </nav>

        {/* Header */}
        <div className="mb-6 border-b border-slate-200 pb-5 sm:mb-8 sm:pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Your cart
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {lines.length > 0
              ? `${lines.length} ${lines.length === 1 ? 'product' : 'products'} · ${pieces} ${pieces === 1 ? 'item' : 'items'}`
              : 'Your cart is empty.'}
          </p>
        </div>

        {lines.length === 0 ? (
          <div className="border border-dashed border-slate-300 bg-white px-6 py-12 text-center sm:px-8 sm:py-16">
            <p className="text-sm text-slate-600">Add products from the catalog and come back here.</p>
            <Link
              href="/produse"
              className={`mt-6 inline-flex h-11 items-center justify-center bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 ${press}`}
            >
              Go to catalog
            </Link>
          </div>
        ) : (
          <form action={saveQuantities} className="grid gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <button type="submit" formNoValidate tabIndex={-1} aria-hidden="true" className="sr-only">
              Update
            </button>

            {/* Product list */}
            <div className="min-w-0">
              <div className="border border-slate-200 bg-white">
                <div className="hidden border-b border-slate-200 bg-slate-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid sm:grid-cols-[minmax(0,1fr)_6.5rem_7rem] sm:gap-4">
                  <span>Product</span>
                  <span className="text-center">Quantity</span>
                  <span className="text-right">Subtotal</span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {lines.map((l) => (
                    <li
                      key={l.id}
                      className="grid grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_6.5rem_7rem] sm:items-center sm:px-5 sm:py-5"
                    >
                      <div className="flex min-w-0 gap-3 sm:gap-4">
                        <Link
                          href={`/produse/${l.slug}`}
                          className="block h-20 w-20 shrink-0 overflow-hidden border border-slate-200 bg-slate-100 sm:h-24 sm:w-24"
                        >
                          {l.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={l.image}
                              alt={l.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <svg
                                className="h-8 w-8"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A1.5 1.5 0 0021.75 19.5v-15A1.5 1.5 0 0020.25 3H3.75A1.5 1.5 0 002.25 4.5v15A1.5 1.5 0 003.75 21z"
                                />
                              </svg>
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/produse/${l.slug}`}
                            className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-slate-700"
                          >
                            {l.name}
                          </Link>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            <span className="font-mono tracking-tight">{l.sku}</span>
                            {l.brand ? ` · ${l.brand}` : ''}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {money(l.unit)} {l.currency} / pc
                          </p>
                          <button
                            type="submit"
                            formAction={removeItem}
                            formNoValidate
                            name="remove"
                            value={l.id}
                            className={`mt-1 -ml-1 px-1 py-1.5 text-xs font-medium text-slate-400 hover:text-red-600 ${press}`}
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:contents">
                        <div className="flex items-center gap-3 sm:justify-center">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                            Qty
                          </span>
                          <input
                            name={`qty_${l.id}`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={MAX_QTY}
                            defaultValue={l.q}
                            aria-label={`Quantity ${l.name}`}
                            className="h-11 w-24 border border-slate-300 bg-white text-center text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 sm:h-10 sm:w-20"
                          />
                        </div>

                        <div className="flex items-center justify-end">
                          <p className="text-sm font-semibold tabular-nums text-slate-900">
                            {money(l.unit * l.q)}{' '}
                            <span className="text-xs font-medium text-slate-500">{l.currency}</span>
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
                <button
                  type="submit"
                  formNoValidate
                  className={`h-11 border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 sm:h-10 ${press}`}
                >
                  Update quantities
                </button>
                <button
                  type="submit"
                  formAction={clearCart}
                  formNoValidate
                  className={`h-11 border border-transparent px-2 text-sm font-medium text-slate-500 hover:text-red-600 sm:h-10 ${press}`}
                >
                  Clear cart
                </button>
                <Link
                  href="/produse"
                  className={`col-span-2 py-2 text-center text-sm font-medium text-slate-600 hover:text-slate-900 sm:col-span-1 sm:ml-auto sm:py-0 ${press}`}
                >
                  ← Continue shopping
                </Link>
              </div>
            </div>

            {/* Summary + CTA */}
            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <div className="border border-slate-200 bg-white">
                <div className="px-4 py-5 sm:px-5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Summary
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Items</dt>
                      <dd className="font-medium tabular-nums text-slate-900">{pieces} pcs</dd>
                    </div>

                    {[...totals.entries()].map(([cur, sum]) => {
                      const isRon = cur === SHIPPING_CURRENCY;
                      const finalTotal = isRon ? sum + shipping : sum;

                      return (
                        <div key={cur} className="space-y-2 border-t border-slate-100 pt-3">
                          <div className="flex justify-between gap-4 text-slate-600">
                            <dt>Subtotal</dt>
                            <dd className="tabular-nums">{money(sum)} {cur}</dd>
                          </div>

                          {isRon && (
                            <div className="flex justify-between gap-4 text-slate-600">
                              <dt>Shipping</dt>
                              <dd className="tabular-nums">
                                {shipping === 0 ? (
                                  <span className="font-medium text-emerald-600">Free</span>
                                ) : (
                                  <>{money(shipping)} {cur}</>
                                )}
                              </dd>
                            </div>
                          )}

                          <div className="flex items-baseline justify-between gap-4 pt-1">
                            <dt className="font-medium text-slate-700">Total</dt>
                            <dd className="text-xl font-semibold tabular-nums text-slate-900">
                              {money(finalTotal)}{' '}
                              <span className="text-sm font-medium text-slate-500">{cur}</span>
                            </dd>
                          </div>
                        </div>
                      );
                    })}
                  </dl>

                  <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                    {shipping === 0 && ronSubtotal > 0
                      ? 'Free shipping over 200 lei.'
                      : 'Shipping 30 lei (typical for ~2 kg). Free over 200 lei.'}
                  </p>

                  {/* CHECKOUT */}
                  <Link
                    href="/checkout"
                    className={`mt-5 flex h-12 w-full items-center justify-center gap-2 bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 ${press}`}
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
                    Checkout
                  </Link>

                  {/* Request a quote */}
                  <Link
                    href="/cerere-oferta"
                    className={`mt-3 flex h-11 w-full items-center justify-center border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 ${press}`}
                  >
                    Request a quote
                  </Link>
                </div>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}