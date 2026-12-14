import Link from 'next/link';
import { ProductCategory, Prisma } from '@prisma/client';
import { db } from '@/lib/db';

const PAGE_SIZE = 12;

const formatLabel = (str: string) =>
  str.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export default async function CatalogProdusePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; cat?: string; q?: string }>;
}) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params?.page) || 1);
  const query = params?.q?.trim() || '';
  const categories = Object.values(ProductCategory);
  const activeCat =
    params?.cat && categories.includes(params.cat as ProductCategory)
      ? (params.cat as ProductCategory)
      : undefined;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    ...(activeCat ? { category: activeCat } : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { sku: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [products, totalCount] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const href = (p: number, cat?: string, q?: string) => {
    const sp = new URLSearchParams();
    if (p > 1) sp.set('page', String(p));
    if (cat && cat !== 'ALL') sp.set('cat', cat);
    if (q) sp.set('q', q);
    return `/produse${sp.toString() ? `?${sp.toString()}` : ''}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/30 to-slate-200/50">
      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-5">
        {/* Header + Search Glass */}
        <div className="rounded-3xl border border-white/80 bg-white/70 backdrop-blur-xl p-5 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-500/10 border border-blue-400/30 px-2.5 py-0.5 rounded-full mb-1.5">
                Catalog Echipamente
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Produse & Utilaje <span className="text-slate-400 font-normal text-lg">({totalCount})</span>
              </h1>
            </div>

            <form action="/produse" method="GET" className="flex items-center gap-2 w-full md:w-auto">
              {activeCat && <input type="hidden" name="cat" value={activeCat} />}
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Caută după nume sau SKU..."
                className="w-full md:w-64 rounded-xl border border-slate-200/80 bg-white/85 px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition-colors shrink-0">
                Caută
              </button>
              {(query || activeCat) && (
                <Link href="/produse" className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white">
                  Reset
                </Link>
              )}
            </form>
          </div>

          {/* Filtre categorii */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/60">
            <Link
              href={href(1, 'ALL', query)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                !activeCat ? 'bg-slate-900 text-white shadow-sm' : 'bg-white/60 text-slate-600 hover:bg-white border border-slate-200/60'
              }`}
            >
              Toate
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={href(1, cat, query)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeCat === cat ? 'bg-slate-900 text-white shadow-sm' : 'bg-white/60 text-slate-600 hover:bg-white border border-slate-200/60'
                }`}
              >
                {formatLabel(cat)}
              </Link>
            ))}
          </div>
        </div>
        {/* Grid Produse */}
        {products.length === 0 ? (
          <div className="rounded-3xl border border-white/80 bg-white/70 backdrop-blur-xl p-12 text-center space-y-2">
            <p className="text-base font-semibold text-slate-800">Niciun produs găsit</p>
            <p className="text-xs text-slate-500">Încearcă alt termen de căutare sau resetează filtrele.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p) => {
              const specsEntries =
                p.specs && typeof p.specs === 'object' && !Array.isArray(p.specs)
                  ? Object.entries(p.specs).slice(0, 3)
                  : [];
              const price = Number(p.basePrice).toLocaleString('ro-RO', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              });

              return (
                <article
                  key={p.id}
                  className="group flex flex-col justify-between rounded-2xl border border-white/85 bg-white/75 backdrop-blur-xl overflow-hidden shadow-[0_8px_30px_rgba(15,23,42,0.04)] hover:bg-white/95 hover:shadow-[0_12px_35px_rgba(15,23,42,0.08)] transition-all"
                >
                  <div>
                    {/* Imagine + Badges */}
                    <div className="relative aspect-[4/3] bg-slate-100/80 border-b border-slate-200/50 overflow-hidden">
                      {p.images?.[0] ? (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-xs font-medium text-slate-400">
                          Fără imagine
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 rounded-lg bg-white/85 backdrop-blur-md border border-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
                        {formatLabel(p.category)}
                      </span>
                      <span className="absolute top-2.5 right-2.5 rounded-lg bg-slate-900/75 backdrop-blur-md px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {p.sku}
                      </span>
                    </div>

                    {/* Info produs */}
                    <div className="p-4 space-y-2.5">
                      <Link
                        href={`/produse/${p.slug}`}
                        className="block font-bold text-base text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1"
                      >
                        {p.name}
                      </Link>
                      {p.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{p.description}</p>
                      )}

                      {specsEntries.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {specsEntries.map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md bg-slate-900/[0.04] border border-slate-200/70 px-2 py-0.5 text-[11px] text-slate-600"
                            >
                              {formatLabel(k)}: <b className="text-slate-800">{String(v)}</b>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Preț & Acțiuni */}
                  <div className="px-4 py-3 bg-white/50 border-t border-slate-200/60 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-slate-400">Preț de bază</p>
                      <p className="text-sm sm:text-base font-bold text-slate-900">
                        {price} <span className="text-xs font-semibold text-slate-500">{p.currency}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/produse/${p.slug}`}
                        className="rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white"
                      >
                        Detalii
                      </Link>
                      <Link
                        href={`/cerere-oferta?product=${p.slug}`}
                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm"
                      >
                        Ofertă →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Paginație */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/65 backdrop-blur-md px-4 py-2.5 text-xs text-slate-600 shadow-sm">
            <span>
              Pagina <b className="text-slate-900">{currentPage}</b> din <b className="text-slate-900">{totalPages}</b> ({totalCount} produse)
            </span>
            <div className="flex items-center gap-1">
              {currentPage > 1 && (
                <Link
                  href={href(currentPage - 1, activeCat, query)}
                  className="rounded-lg border border-slate-200/80 bg-white/80 px-2.5 py-1 font-semibold hover:bg-white"
                >
                  ←
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={href(p, activeCat, query)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    p === currentPage
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white/70 border border-slate-200/80 text-slate-700 hover:bg-white'
                  }`}
                >
                  {p}
                </Link>
              ))}
              {currentPage < totalPages && (
                <Link
                  href={href(currentPage + 1, activeCat, query)}
                  className="rounded-lg border border-slate-200/80 bg-white/80 px-2.5 py-1 font-semibold hover:bg-white"
                >
                  →
                </Link>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
