/**
 * src/app/produse/[slug]/page.tsx
 * Detaliu produs: galerie, preț, descriere, specificații, produse similare.
 * Cumpărarea online urmează; deocamdată CTA principal e „Cere ofertă”.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

type Props = { params: Promise<{ slug: string }> };

const MAX_GALLERY = 8;

// Produsele ascunse sau ale companiilor dezactivate nu se văd public
const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const formatLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const money = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

// Galerie fără JavaScript: radio-uri ascunse + CSS. Șir static, fără date de la utilizator.
const GALLERY_CSS = `
.pg-item{display:none}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:checked ~ .pg-main .pg-m${i}`).join(',')}{display:flex}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:checked ~ .pg-thumbs label[for=pg${i}]`).join(',')}{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.25)}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:focus-visible ~ .pg-thumbs label[for=pg${i}]`).join(',')}{outline:2px solid #2563eb;outline-offset:2px}
`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findFirst({
    where: { slug, ...visible },
    select: { name: true, brand: true, description: true },
  });
  if (!p) return { title: 'Produs negăsit | vendormilk.online' };
  return {
    title: `${p.name}${p.brand ? ` – ${p.brand}` : ''} | vendormilk.online`,
    description: p.description?.slice(0, 160) ?? `Detalii și specificații tehnice pentru ${p.name}. Cere o ofertă.`,
  };
}

export default async function ProdusDetailPage({ params }: Props) {
  const { slug } = await params;

  const product = await db.product.findFirst({
    where: { slug, ...visible },
    include: {
      category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } },
      vendor: { select: { name: true } },
    },
  });
  if (!product) notFound();

  // Produse similare: aceeași categorie. Fără poze, ca să nu încărcăm imagini mari degeaba.
  const related = product.categoryId
    ? await db.product.findMany({
        where: { ...visible, categoryId: product.categoryId, id: { not: product.id } },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, slug: true, name: true, brand: true, basePrice: true, currency: true },
      })
    : [];

  const images = product.images.slice(0, MAX_GALLERY);
  const specs =
    product.specs && typeof product.specs === 'object' && !Array.isArray(product.specs)
      ? Object.entries(product.specs as Record<string, unknown>)
      : [];
  const price = money(Number(product.basePrice));
  const quoteHref = `/cerere-oferta?product=${product.slug}`;
  const seller = product.vendor?.name ?? 'Vendormilk';

  const facts: [string, React.ReactNode][] = [
    ['SKU', <span key="sku" className="font-mono">{product.sku}</span>],
    ...(product.brand ? ([['Brand', product.brand]] as [string, React.ReactNode][]) : []),
    ...(product.category ? ([['Categorie', product.category.name]] as [string, React.ReactNode][]) : []),
    ['Vândut de', seller],
  ];

  return (
    <div className="bg-slate-50 pb-24 lg:pb-0">
      <style dangerouslySetInnerHTML={{ __html: GALLERY_CSS }} />

      {/* Breadcrumb */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <nav aria-label="Navigare" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <Link href="/" className="hover:text-slate-900">Acasă</Link>
            <span className="text-slate-300">/</span>
            <Link href="/produse" className="hover:text-slate-900">Produse</Link>
            {product.category?.parent && (
              <>
                <span className="text-slate-300">/</span>
                <Link href={`/produse?cat=${product.category.parent.slug}`} className="hover:text-slate-900">
                  {product.category.parent.name}
                </Link>
              </>
            )}
            {product.category && (
              <>
                <span className="text-slate-300">/</span>
                <Link href={`/produse?cat=${product.category.slug}`} className="hover:text-slate-900">
                  {product.category.name}
                </Link>
              </>
            )}
            <span className="text-slate-300">/</span>
            <span className="max-w-[16rem] truncate font-medium text-slate-700">{product.name}</span>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Galerie */}
          <div className="min-w-0">
            {images.length === 0 ? (
              <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-400">
                Fără imagine
              </div>
            ) : images.length === 1 ? (
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[0]} alt={product.name} className="h-full w-full object-contain p-6" />
              </div>
            ) : (
              <div>
                {images.map((_, i) => (
                  <input
                    key={i}
                    type="radio"
                    name="pg"
                    id={`pg${i}`}
                    defaultChecked={i === 0}
                    aria-label={`Imaginea ${i + 1} din ${images.length}`}
                    className="sr-only"
                  />
                ))}
                <div className="pg-main aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {images.map((src, i) => (
                    <div key={i} className={`pg-item pg-m${i} h-full w-full items-center justify-center`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`${product.name} – imaginea ${i + 1}`} className="h-full w-full object-contain p-6" />
                    </div>
                  ))}
                </div>
                <div className="pg-thumbs mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {images.map((src, i) => (
                    <label
                      key={i}
                      htmlFor={`pg${i}`}
                      className="flex h-16 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:border-slate-300"
                    >
                      {/* Pozele salvate în DB (data URL) nu se repetă în pagină: arătăm doar numărul */}
                      {src.startsWith('data:') ? (
                        i + 1
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-full w-full object-contain p-1.5" />
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Informații și acțiuni */}
          <div className="min-w-0">
            {product.brand && (
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">{product.brand}</p>
            )}
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{product.name}</h1>
            <p className="mt-2 text-sm text-slate-500">
              <span className="font-mono">{product.sku}</span>
              {' · '}Vândut de <span className="font-medium text-slate-700">{seller}</span>
            </p>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-500">Preț de bază</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
                {price} <span className="text-base font-medium text-slate-500">{product.currency}</span>
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Prețul final se stabilește în oferta personalizată, în funcție de cantitate și configurație.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={quoteHref}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:text-sm"
                >
                  Cere ofertă
                </Link>
                <button
                  type="button"
                  disabled
                  className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-6 py-3.5 text-base font-semibold text-slate-400 sm:text-sm"
                >
                  Adaugă în coș
                  <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                    în curând
                  </span>
                </button>
              </div>
            </div>

            <dl className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
                  <dt className="shrink-0 text-slate-500">{k}</dt>
                  <dd className="min-w-0 break-words text-right font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Navigare între secțiuni */}
        <nav aria-label="Secțiuni produs" className="mt-10 max-w-full overflow-x-auto">
          <div className="inline-flex gap-1 rounded-xl bg-slate-200/70 p-1 text-sm font-medium">
            {product.description && (
              <a href="#descriere" className="whitespace-nowrap rounded-lg px-4 py-2 text-slate-700 hover:bg-white">
                Descriere
              </a>
            )}
            {specs.length > 0 && (
              <a href="#specificatii" className="whitespace-nowrap rounded-lg px-4 py-2 text-slate-700 hover:bg-white">
                Specificații tehnice
              </a>
            )}
            {related.length > 0 && (
              <a href="#similare" className="whitespace-nowrap rounded-lg px-4 py-2 text-slate-700 hover:bg-white">
                Produse similare
              </a>
            )}
          </div>
        </nav>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {product.description && (
            <section id="descriere" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-semibold text-slate-900">Descriere</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
                {product.description}
              </p>
            </section>
          )}

          {specs.length > 0 && (
            <section
              id="specificatii"
              className={`scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white ${product.description ? '' : 'lg:col-span-2'}`}
            >
              <h2 className="px-5 pb-3 pt-5 text-base font-semibold text-slate-900 sm:px-6 sm:pt-6">Specificații tehnice</h2>
              <dl className="divide-y divide-slate-100 border-t border-slate-100">
                {specs.map(([k, v], i) => (
                  <div
                    key={k}
                    className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 px-5 py-3 text-sm sm:px-6 ${i % 2 ? 'bg-slate-50/60' : ''}`}
                  >
                    <dt className="text-slate-500">{formatLabel(k)}</dt>
                    <dd className="break-words font-medium text-slate-900">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        {/* Produse similare */}
        {related.length > 0 && (
          <section id="similare" className="mt-10 scroll-mt-24">
            <h2 className="text-base font-semibold text-slate-900">Produse similare</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/produse/${r.slug}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md"
                >
                  {r.brand && <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{r.brand}</p>}
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700">{r.name}</p>
                  <p className="mt-auto pt-4 text-sm font-semibold tabular-nums text-slate-900">
                    {money(Number(r.basePrice))} <span className="text-xs font-medium text-slate-500">{r.currency}</span>
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10">
          <Link href="/produse" className="text-sm font-medium text-blue-700 hover:underline">
            ← Înapoi la catalog
          </Link>
        </div>
      </div>

      {/* Bară fixă pe mobil */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500">Preț de bază</p>
            <p className="truncate text-lg font-semibold tabular-nums text-slate-900">
              {price} <span className="text-xs font-medium text-slate-500">{product.currency}</span>
            </p>
          </div>
          <Link href={quoteHref} className="shrink-0 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
            Cere ofertă
          </Link>
        </div>
      </div>
    </div>
  );
}