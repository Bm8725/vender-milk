/**
 * src/app/produse/page.tsx
 * Catalog public de produse de automatizare.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

export const metadata: Metadata = {
  title: 'Produse și echipamente de automatizare | vendormilk.online',
  description:
    'Catalog de produse de automatizare: controllere, senzori, actuatoare, variatoare și echipamente pentru lapte. Cere o ofertă direct din pagină.',
};

const PAGE_SIZE = 12;

const SORTS: Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput }> = {
  noi: { label: 'Cele mai noi', orderBy: { createdAt: 'desc' } },
  nume: { label: 'Nume (A-Z)', orderBy: { name: 'asc' } },
  'pret-asc': { label: 'Preț crescător', orderBy: { basePrice: 'asc' } },
  'pret-desc': { label: 'Preț descrescător', orderBy: { basePrice: 'desc' } },
};

const formatLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

type Params = { page?: string; cat?: string; q?: string; brand?: string; sort?: string };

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

export default async function CatalogProdusePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const query = (params?.q ?? '').trim().slice(0, 80);
  const brand = (params?.brand ?? '').trim().slice(0, 80);
  const sortKey = params?.sort && SORTS[params.sort] ? params.sort : 'noi';

  // Categorii active, cu numărul de produse active vizibile public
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
      where: { isActive: true, brand: { not: null } },
      distinct: ['brand'],
      select: { brand: true },
      orderBy: { brand: 'asc' },
    }),
  ]);

  const brands = brandRows.map((b) => b.brand).filter((b): b is string => !!b);
  const tops = categoryRows.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categoryRows.filter((c) => c.parentId === id);
  const totalOf = (id: string) => (categoryRows.find((c) => c.id === id)?._count.products ?? 0) + childrenOf(id).reduce((a, c) => a + c._count.products, 0);

  const activeCat = categoryRows.find((c) => c.slug === params?.cat) ?? null;
  const activeParent = activeCat?.parentId ? categoryRows.find((c) => c.id === activeCat.parentId) ?? null : null;
  // O categorie principală include și subcategoriile ei
  const catIds = activeCat ? [activeCat.id, ...childrenOf(activeCat.id).map((c) => c.id)] : null;

  const and: Prisma.ProductWhereInput[] = [
    // Produsele unei companii dezactivate nu se mai văd public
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

  const href = (o: { page?: number; cat?: string | null; brand?: string | null; q?: string | null; sort?: string | null }) => {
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

  const hasFilters = Boolean(activeCat || brand || query);

  const tree = (
    <nav aria-label="Categorii" className="space-y-0.5 text-sm">
      <Link
        href={href({ cat: null })}
        className={`flex items-center justify-between rounded-lg px-3 py-2 ${!activeCat ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
      >
        <span>Toate produsele</span>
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
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 ${topActive ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <span className="truncate">{t.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-slate-400">{totalOf(t.id)}</span>
              </Link>
              {open && kids.length > 0 && (
                <div className="ml-3 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2">
                  {kids.map((c) => (
                    <Link
                      key={c.id}
                      href={href({ cat: c.slug })}
                      aria-current={activeCat?.id === c.id ? 'page' : undefined}
                      className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[13px] ${activeCat?.id === c.id ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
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

  return (
    <div className="bg-slate-50">
      {/* Antet */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <nav aria-label="Navigare" className="flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
            <Link href="/" className="hover:text-slate-900">
              Acasă
            </Link>
            <span className="text-slate-300">/</span>
            {activeCat ? (
              <>
                <Link href="/produse" className="hover:text-slate-900">
                  Produse
                </Link>
                {activeParent && (
                  <>
                    <span className="text-slate-300">/</span>
                    <Link href={href({ cat: activeParent.slug })} className="hover:text-slate-900">
                      {activeParent.name}
                    </Link>
                  </>
                )}
                <span className="text-slate-300">/</span>
                <span className="font-medium text-slate-700">{activeCat.name}</span>
              </>
            ) : (
              <span className="font-medium text-slate-700">Produse</span>
            )}
          </nav>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Catalog</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                {activeCat ? activeCat.name : 'Produse și echipamente de automatizare'}
              </h1>
              <p className="mt-2 text-base text-slate-600">
                {totalCount} {totalCount === 1 ? 'produs' : 'produse'}
                {hasFilters ? ' care se potrivesc filtrelor' : ' în catalog'}. Cere o ofertă direct din pagina produsului.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          {/* Categorii */}
          <aside>
            <details className="group rounded-2xl border border-slate-200 bg-white lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                {activeCat ? activeCat.name : 'Categorii'}
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="border-t border-slate-100 p-2">{tree}</div>
            </details>

            <div className="sticky top-24 hidden rounded-2xl border border-slate-200 bg-white p-3 lg:block">
              <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Categorii</p>
              {tree}
            </div>
          </aside>

          <div className="min-w-0 space-y-5">
            {/* Căutare, brand, sortare */}
            <form
              action="/produse"
              method="GET"
              className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
            >
              {activeCat && <input type="hidden" name="cat" value={activeCat.slug} />}
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Caută după nume, SKU sau brand"
                aria-label="Caută"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <select
                name="brand"
                defaultValue={brand}
                aria-label="Brand"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800"
              >
                <option value="">Toate brandurile</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                name="sort"
                defaultValue={sortKey}
                aria-label="Sortare"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800"
              >
                {Object.entries(SORTS).map(([k, s]) => (
                  <option key={k} value={k}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                <button type="submit" className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
                  Aplică
                </button>
                {hasFilters && (
                  <Link href="/produse" className="inline-flex items-center rounded-xl px-3 text-sm font-medium text-slate-600 hover:text-slate-900">
                    Resetează
                  </Link>
                )}
              </div>
            </form>

            {/* Produse */}
            {products.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-slate-900">Niciun produs găsit</p>
                <p className="mt-1 text-sm text-slate-500">Încearcă alt termen de căutare sau resetează filtrele.</p>
                <Link href="/produse" className="mt-4 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Vezi tot catalogul
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((p) => {
                  const specsEntries =
                    p.specs && typeof p.specs === 'object' && !Array.isArray(p.specs)
                      ? Object.entries(p.specs as Record<string, unknown>).slice(0, 3)
                      : [];
                  const price = Number(p.basePrice).toLocaleString('ro-RO', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  });

                  return (
                    <article
                      key={p.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
                    >
                      <Link href={`/produse/${p.slug}`} className="relative block aspect-[4/3] border-b border-slate-100 bg-white">
                        {p.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            loading="lazy"
                            className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-slate-50 text-xs font-medium text-slate-400">
                            Fără imagine
                          </div>
                        )}
                        {p.category && (
                          <span className="absolute left-3 top-3 rounded-md border border-slate-200 bg-white/90 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {p.category.name}
                          </span>
                        )}
                      </Link>

                      <div className="flex flex-1 flex-col p-4">
                        {p.brand && <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{p.brand}</p>}
                        <Link
                          href={`/produse/${p.slug}`}
                          className="mt-0.5 line-clamp-2 text-base font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {p.name}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">
                          <span className="font-mono">{p.sku}</span>
                          {' · '}
                          Vândut de <span className="font-medium text-slate-700">{p.vendor?.name ?? 'Vendormilk'}</span>
                        </p>

                        {p.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{p.description}</p>}

                        {specsEntries.length > 0 && (
                          <ul className="mt-3 flex flex-wrap gap-1.5">
                            {specsEntries.map(([k, v]) => (
                              <li key={k} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                                {formatLabel(k)}: <b className="font-semibold text-slate-800">{String(v)}</b>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-auto flex items-end justify-between gap-2 border-t border-slate-100 pt-4">
                          <div>
                            <p className="text-[11px] font-medium text-slate-400">Preț de bază</p>
                            <p className="text-lg font-semibold tabular-nums text-slate-900">
                              {price} <span className="text-xs font-medium text-slate-500">{p.currency}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/produse/${p.slug}`}
                              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Detalii
                            </Link>
                            <Link
                              href={`/cerere-oferta?product=${p.slug}`}
                              className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Cere ofertă
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Paginație */}
            {totalPages > 1 && (
              <nav
                aria-label="Paginare"
                className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex-row"
              >
                <span>
                  Pagina <b className="text-slate-900">{currentPage}</b> din <b className="text-slate-900">{totalPages}</b> · {totalCount} produse
                </span>
                <div className="flex items-center gap-1">
                  {currentPage > 1 && (
                    <Link href={href({ page: currentPage - 1 })} aria-label="Pagina anterioară" className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50">
                      ←
                    </Link>
                  )}
                  {pageList(currentPage, totalPages).map((n, i) =>
                    n === '…' ? (
                      <span key={`gap-${i}`} className="px-1.5 text-slate-400">
                        …
                      </span>
                    ) : (
                      <Link
                        key={n}
                        href={href({ page: n })}
                        aria-current={n === currentPage ? 'page' : undefined}
                        className={`rounded-lg px-3 py-1.5 font-medium ${n === currentPage ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                      >
                        {n}
                      </Link>
                    )
                  )}
                  {currentPage < totalPages && (
                    <Link href={href({ page: currentPage + 1 })} aria-label="Pagina următoare" className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50">
                      →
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