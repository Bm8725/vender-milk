/**
 * src/app/produse/page.tsx
 * Public product catalog — corporate layout: category tree, search / brand / sort filters,
 * active-filter chips, product cards with "Add to cart", pagination.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { addProductToCart } from '@/lib/cart';
import AddToCartButton from '@/components/site/AddToCartButton';

export const metadata: Metadata = {
  title: 'Products | vendormilk.online',
  description:
    'Catalog of automation products: controllers, sensors, actuators, drives and milk vending equipment. Order online or request a quote.',
};

const PAGE_SIZE = 12;

// Produsele ascunse sau ale companiilor dezactivate nu se văd public
const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

// Cheile rămân în URL ca până acum (noi, nume, pret-asc, pret-desc); etichetele sunt în engleză.
const SORTS: Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput }> = {
  noi: { label: 'Newest', orderBy: { createdAt: 'desc' } },
  nume: { label: 'Name (A–Z)', orderBy: { name: 'asc' } },
  'pret-asc': { label: 'Price: low to high', orderBy: { basePrice: 'asc' } },
  'pret-desc': { label: 'Price: high to low', orderBy: { basePrice: 'desc' } },
};

const formatLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const money = (n: number) =>
  n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const isHttp = (u: string) => /^https?:\/\//i.test(u);

type Params = {
  page?: string;
  cat?: string;
  q?: string;
  brand?: string;
  sort?: string;
  adaugat?: string;
  p?: string;
};

function pageList(current: number, total: number): (number | '…')[] {
  const nums = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}

/** Acceptă doar adrese interne din catalog (fără open redirect). */
function safeReturn(raw: string) {
  return /^\/produse(\?[^#\s]*)?$/.test(raw) ? raw : '/produse';
}

async function addToCart(formData: FormData) {
  'use server';
  const slug = String(formData.get('slug') ?? '');
  const returnTo = safeReturn(String(formData.get('returnTo') ?? ''));

  const product = await db.product.findFirst({ where: { slug, ...visible }, select: { id: true } });
  if (!product) redirect('/produse');

  await addProductToCart(product.id, 1);

  // Timestamp-ul se schimbă la fiecare adăugare, deci animația butonului pornește de fiecare dată.
  // Ancora păstrează poziția în listă după redirect.
  const sep = returnTo.includes('?') ? '&' : '?';
  redirect(`${returnTo}${sep}adaugat=${Date.now()}&p=${encodeURIComponent(slug)}#p-${encodeURIComponent(slug)}`);
}

const labelCls = 'text-[11px] font-semibold uppercase tracking-wider text-slate-500';
const fieldCls =
  'w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900';

export default async function CatalogProdusePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const query = (params?.q ?? '').trim().slice(0, 80);
  const brand = (params?.brand ?? '').trim().slice(0, 80);
  const sortKey = params?.sort && SORTS[params.sort] ? params.sort : 'noi';
  const addedKey = params?.adaugat && /^\d{1,16}$/.test(params.adaugat) ? params.adaugat : null;
  const addedSlug = addedKey ? (params?.p ?? '').slice(0, 200) : '';

  // Active categories, with the number of publicly visible products
  const [categoryRows, brandRows] = await Promise.all([
    db.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true, OR: [{ vendorId: null }, { vendor: { isActive: true } }] },
            },
          },
        },
      },
    }),
    db.product.findMany({
      where: { ...visible, brand: { not: null } },
      distinct: ['brand'],
      select: { brand: true },
      orderBy: { brand: 'asc' },
    }),
  ]);

  const brands = brandRows.map((b) => b.brand).filter((b): b is string => !!b);
  const tops = categoryRows.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categoryRows.filter((c) => c.parentId === id);
  const totalOf = (id: string) =>
    (categoryRows.find((c) => c.id === id)?._count.products ?? 0) +
    childrenOf(id).reduce((a, c) => a + c._count.products, 0);

  const activeCat = categoryRows.find((c) => c.slug === params?.cat) ?? null;
  const activeParent = activeCat?.parentId
    ? (categoryRows.find((c) => c.id === activeCat.parentId) ?? null)
    : null;
  // A top category also includes its subcategories
  const catIds = activeCat ? [activeCat.id, ...childrenOf(activeCat.id).map((c) => c.id)] : null;

  const and: Prisma.ProductWhereInput[] = [
    { OR: [{ vendorId: null }, { vendor: { isActive: true } }] },
  ];
  if (catIds) and.push({ categoryId: { in: catIds } });
  if (brand) and.push({ brand: { equals: brand, mode: 'insensitive' } });
  if (query) {
    and.push({
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { sku: { contains: query, mode: 'insensitive' } },
        { brand: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    });
  }
  const where: Prisma.ProductWhereInput = { isActive: true, AND: and };

  const [products, totalCount] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: SORTS[sortKey].orderBy,
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        category: { select: { name: true } },
        vendor: { select: { name: true } },
      },
    }),
    db.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const from = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = from === 0 ? 0 : from + products.length - 1;

  const href = (o: {
    page?: number;
    cat?: string | null;
    brand?: string | null;
    q?: string | null;
    sort?: string | null;
  }) => {
    const v = {
      page: o.page ?? 1,
      cat: o.cat === undefined ? activeCat?.slug : o.cat,
      brand: o.brand === undefined ? brand : o.brand,
      q: o.q === undefined ? query : o.q,
      sort: o.sort === undefined ? sortKey : o.sort,
    };
    const sp = new URLSearchParams();
    if (v.page > 1) sp.set('page', String(v.page));
    if (v.cat) sp.set('cat', v.cat);
    if (v.brand) sp.set('brand', v.brand);
    if (v.q) sp.set('q', v.q);
    if (v.sort && v.sort !== 'noi') sp.set('sort', v.sort);
    const s = sp.toString();
    return `/produse${s ? `?${s}` : ''}`;
  };

  const listHref = href({ page: currentPage });
  const hasFilters = Boolean(activeCat || brand || query);

  const catLinkCls = (active: boolean, small = false) =>
    `flex items-center justify-between gap-2 border-l-2 px-3 ${small ? 'py-1.5 text-[13px]' : 'py-2 text-sm'} ${
      active
        ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
        : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`;

  const tree = (
    <nav aria-label="Categories" className="space-y-0.5">
      <Link
        href={href({ cat: null })}
        aria-current={!activeCat ? 'page' : undefined}
        className={catLinkCls(!activeCat)}
      >
        <span>All products</span>
      </Link>
      {tops
        .filter((t) => totalOf(t.id) > 0)
        .map((t) => {
          const kids = childrenOf(t.id).filter((c) => c._count.products > 0);
          const topActive = activeCat?.id === t.id;
          const open = topActive || activeCat?.parentId === t.id;
          return (
            <div key={t.id}>
              <Link
                href={href({ cat: t.slug })}
                aria-current={topActive ? 'page' : undefined}
                className={catLinkCls(topActive)}
              >
                <span className="truncate">{t.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-slate-400">{totalOf(t.id)}</span>
              </Link>
              {open && kids.length > 0 && (
                <div className="ml-3 mt-0.5 space-y-0.5 border-l border-slate-200">
                  {kids.map((c) => (
                    <Link
                      key={c.id}
                      href={href({ cat: c.slug })}
                      aria-current={activeCat?.id === c.id ? 'page' : undefined}
                      className={catLinkCls(activeCat?.id === c.id, true)}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-slate-400">{c._count.products}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
    </nav>
  );

  const chipCls =
    'inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-900';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400"
          >
            <Link href="/" className="hover:text-slate-700">Home</Link>
            <span aria-hidden="true" className="text-slate-300">/</span>
            {activeCat ? (
              <>
                <Link href="/produse" className="hover:text-slate-700">Products</Link>
                {activeParent && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">/</span>
                    <Link href={href({ cat: activeParent.slug })} className="hover:text-slate-700">
                      {activeParent.name}
                    </Link>
                  </>
                )}
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span className="text-slate-700">{activeCat.name}</span>
              </>
            ) : (
              <span className="text-slate-700">Products</span>
            )}
          </nav>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {activeCat ? activeCat.name : 'Products'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            {totalCount} {totalCount === 1 ? 'product' : 'products'}
            {hasFilters ? ' match your filters' : ' in the catalog'}. Add items to your cart, or request a
            quote for volume orders.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          {/* Categories */}
          <aside>
            <details className="group border border-slate-200 bg-white lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-700 [&::-webkit-details-marker]:hidden">
                {activeCat ? activeCat.name : 'Categories'}
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="border-t border-slate-100 p-2">{tree}</div>
            </details>

            <div className="sticky top-24 hidden border border-slate-200 bg-white p-3 lg:block">
              <p className={`${labelCls} px-3 pb-2 pt-1`}>Categories</p>
              {tree}
            </div>
          </aside>

          <div className="min-w-0 space-y-5">
            {addedKey && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
              >
                <span className="flex items-center gap-2 font-medium">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                  Added to your cart.
                </span>
                <Link href="/cos" className="text-xs font-semibold uppercase tracking-wider underline underline-offset-4">
                  View cart
                </Link>
              </div>
            )}

            {/* Search, brand, sort */}
            <form
              action="/produse"
              method="GET"
              className="grid gap-3 border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto] lg:items-end"
            >
              {activeCat && <input type="hidden" name="cat" value={activeCat.slug} />}
              <div>
                <label htmlFor="f-q" className={`${labelCls} mb-1.5 block`}>Search</label>
                <input
                  id="f-q"
                  type="search"
                  name="q"
                  defaultValue={query}
                  placeholder="Name, SKU or brand"
                  className={fieldCls}
                />
              </div>
              <div>
                <label htmlFor="f-brand" className={`${labelCls} mb-1.5 block`}>Brand</label>
                <select id="f-brand" name="brand" defaultValue={brand} className={fieldCls}>
                  <option value="">All brands</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="f-sort" className={`${labelCls} mb-1.5 block`}>Sort by</label>
                <select id="f-sort" name="sort" defaultValue={sortKey} className={fieldCls}>
                  {Object.entries(SORTS).map(([k, s]) => (
                    <option key={k} value={k}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 px-5 py-2.5 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                >
                  Apply
                </button>
              </div>
            </form>

            {/* Active filters + result range */}
            {(hasFilters || totalCount > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {activeCat && (
                    <Link href={href({ cat: null })} className={chipCls} aria-label={`Remove category filter: ${activeCat.name}`}>
                      {activeCat.name} <span aria-hidden="true" className="text-slate-400">×</span>
                    </Link>
                  )}
                  {brand && (
                    <Link href={href({ brand: null })} className={chipCls} aria-label={`Remove brand filter: ${brand}`}>
                      {brand} <span aria-hidden="true" className="text-slate-400">×</span>
                    </Link>
                  )}
                  {query && (
                    <Link href={href({ q: null })} className={chipCls} aria-label={`Remove search: ${query}`}>
                      “{query}” <span aria-hidden="true" className="text-slate-400">×</span>
                    </Link>
                  )}
                  {hasFilters && (
                    <Link href="/produse" className="text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900">
                      Clear all
                    </Link>
                  )}
                </div>
                {totalCount > 0 && (
                  <p className="text-xs text-slate-500">
                    Showing <b className="text-slate-900">{from}–{to}</b> of <b className="text-slate-900">{totalCount}</b>
                  </p>
                )}
              </div>
            )}

            {/* Products */}
            {products.length === 0 ? (
              <div className="border border-slate-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-slate-900">No products found</p>
                <p className="mt-1 text-sm text-slate-500">Try a different search term or clear the filters.</p>
                <Link
                  href="/produse"
                  className="mt-5 inline-flex border border-slate-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-50"
                >
                  View full catalog
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => {
                  const specsEntries =
                    p.specs && typeof p.specs === 'object' && !Array.isArray(p.specs)
                      ? Object.entries(p.specs as Record<string, unknown>).slice(0, 3)
                      : [];
                  const first = p.images?.[0];
                  // DB images are served through the img/[i] route (not embedded in the HTML)
                  const imgSrc = first
                    ? isHttp(first)
                      ? first
                      : `/produse/${encodeURIComponent(p.slug)}/img/0?v=${p.updatedAt.getTime()}`
                    : null;

                  return (
                    <article
                      key={p.id}
                      id={`p-${p.slug}`}
                      className="group flex scroll-mt-24 flex-col overflow-hidden border border-slate-200 bg-white transition-colors hover:border-slate-400"
                    >
                      <Link
                        href={`/produse/${p.slug}`}
                        className="relative block aspect-[4/3] border-b border-slate-100 bg-white"
                        aria-label={`View details: ${p.name}`}
                      >
                        {imgSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgSrc}
                            alt={p.name}
                            loading="lazy"
                            className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-slate-50 text-xs font-medium text-slate-400">
                            No image available
                          </div>
                        )}
                        {p.category && (
                          <span className="absolute left-3 top-3 border border-slate-200 bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            {p.category.name}
                          </span>
                        )}
                      </Link>

                      <div className="flex flex-1 flex-col p-4">
                        {p.brand && (
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{p.brand}</p>
                        )}
                        <Link
                          href={`/produse/${p.slug}`}
                          className="mt-0.5 line-clamp-2 text-base font-semibold leading-snug text-slate-900 hover:underline"
                        >
                          {p.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">
                          <span className="font-mono">{p.sku}</span>
                          <span className="mx-1.5 text-slate-300">|</span>
                          Sold by <span className="font-medium text-slate-700">{p.vendor?.name ?? 'Vendormilk'}</span>
                        </p>

                        {p.description && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{p.description}</p>
                        )}

                        {specsEntries.length > 0 && (
                          <ul className="mt-3 flex flex-wrap gap-1.5">
                            {specsEntries.map(([k, v]) => (
                              <li key={k} className="border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                                {formatLabel(k)}: <b className="font-semibold text-slate-800">{String(v)}</b>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-auto border-t border-slate-100 pt-4">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Base price</p>
                          <p className="text-lg font-semibold tabular-nums text-slate-900">
                            {money(Number(p.basePrice))}{' '}
                            <span className="text-xs font-medium text-slate-500">{p.currency}</span>
                          </p>

                          <div className="mt-3 flex gap-2">
                            <form action={addToCart} className="min-w-0 flex-1">
                              <input type="hidden" name="slug" value={p.slug} />
                              <input type="hidden" name="returnTo" value={listHref} />
                              <AddToCartButton
                                variant="block"
                                addedKey={addedKey && addedSlug === p.slug ? addedKey : null}
                              />
                            </form>
                            <Link
                              href={`/produse/${p.slug}`}
                              className="inline-flex items-center border border-slate-300 px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wider text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-50"
                            >
                              Details
                            </Link>
                          </div>
                          <Link
                            href={`/cerere-oferta?product=${p.slug}`}
                            className="mt-2.5 inline-block text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                          >
                            Request a quote →
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="flex flex-col items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex-row"
              >
                <span className="text-xs">
                  Page <b className="text-slate-900">{currentPage}</b> of <b className="text-slate-900">{totalPages}</b>
                </span>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {currentPage > 1 && (
                    <Link
                      href={href({ page: currentPage - 1 })}
                      aria-label="Previous page"
                      className="border border-slate-300 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider hover:border-slate-900"
                    >
                      Prev
                    </Link>
                  )}
                  {pageList(currentPage, totalPages).map((n, i) =>
                    n === '…' ? (
                      <span key={`gap-${i}`} className="px-1.5 text-slate-400">…</span>
                    ) : (
                      <Link
                        key={n}
                        href={href({ page: n })}
                        aria-current={n === currentPage ? 'page' : undefined}
                        className={`min-w-[2.25rem] px-3 py-1.5 text-center text-xs font-semibold ${
                          n === currentPage
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-300 text-slate-700 hover:border-slate-900'
                        }`}
                      >
                        {n}
                      </Link>
                    ),
                  )}
                  {currentPage < totalPages && (
                    <Link
                      href={href({ page: currentPage + 1 })}
                      aria-label="Next page"
                      className="border border-slate-300 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider hover:border-slate-900"
                    >
                      Next
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}