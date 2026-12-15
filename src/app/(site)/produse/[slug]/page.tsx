/**
 * src/app/produse/[slug]/page.tsx
 * Detaliu produs: galerie, preț, caracteristici principale, descriere, specificații,
 * produse similare. Cumpărarea online urmează; deocamdată CTA principal e „Cere ofertă”.
 * Folosește doar câmpurile existente din Product (fără modificări de schemă).
 */
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

type Props = { params: Promise<{ slug: string }> };

const MAX_GALLERY = 8;
const LONG_DESCRIPTION = 500; // peste atâtea caractere, descrierea are „Citește mai mult”

// Produsele ascunse sau ale companiilor dezactivate nu se văd public
const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const formatLabel = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const money = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const isHttp = (u: string) => /^https?:\/\//i.test(u);

// Galerie fără JavaScript: radio-uri ascunse + CSS. Șir static, fără date de la utilizator.
const GALLERY_CSS = `
.pg-item{display:none}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:checked ~ .pg-main .pg-m${i}`).join(',')}{display:flex}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:checked ~ .pg-thumbs label[for=pg${i}]`).join(',')}{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.25)}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:focus-visible ~ .pg-thumbs label[for=pg${i}]`).join(',')}{outline:2px solid #2563eb;outline-offset:2px}
`;

const STEPS: [string, string][] = [
  ['Trimiți cererea', 'Alegi produsul și cantitatea, lași datele de contact.'],
  ['Analizăm cerința', 'Verificăm configurația potrivită pentru tine.'],
  ['Primești oferta', 'Te contactăm cu o ofertă personalizată.'],
];

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function Panel({ id, title, children, className = '' }: { id?: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={`scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white ${className}`}>
      <h2 id={id ? `${id}-title` : undefined} className="border-b border-slate-100 px-5 py-4 text-base font-semibold text-slate-900 sm:px-6">
        {title}
      </h2>
      {children}
    </section>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findFirst({
    where: { slug, ...visible },
    select: { name: true, brand: true, description: true, images: true },
  });
  if (!p) return { title: 'Produs negăsit | vendormilk.online' };

  const title = `${p.name}${p.brand ? ` – ${p.brand}` : ''} | vendormilk.online`;
  const description = p.description?.slice(0, 160) ?? `Detalii și specificații tehnice pentru ${p.name}. Cere o ofertă.`;
  const ogImage = p.images.find(isHttp); // pozele din baza de date (data URL) nu merg în previzualizări
  return {
    title,
    description,
    openGraph: { title, description, ...(ogImage ? { images: [ogImage] } : {}) },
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
  const highlights = specs.slice(0, 4);
  const price = money(Number(product.basePrice));
  const quoteHref = `/cerere-oferta?product=${product.slug}`;
  const seller = product.vendor?.name ?? 'Vendormilk';
  const description = product.description?.trim() ?? '';
  const longDescription = description.length > LONG_DESCRIPTION;

  const facts: [string, ReactNode][] = [
    ['SKU', <span key="sku" className="font-mono">{product.sku}</span>],
    ...(product.brand ? ([['Brand', product.brand]] as [string, ReactNode][]) : []),
    ...(product.category ? ([['Categorie', product.category.name]] as [string, ReactNode][]) : []),
    ['Vândut de', seller],
    ['Preț de bază', `${price} ${product.currency}`],
  ];

  // Date structurate pentru Google (fără câmpuri care nu există în catalog)
  const httpImages = images.filter(isHttp);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(description ? { description: description.slice(0, 500) } : {}),
    ...(httpImages.length ? { image: httpImages } : {}),
    ...(product.category ? { category: product.category.name } : {}),
    offers: {
      '@type': 'Offer',
      price: Number(product.basePrice).toFixed(2),
      priceCurrency: product.currency,
      seller: { '@type': 'Organization', name: seller },
    },
  };

  return (
    <div className="bg-slate-50 pb-24 lg:pb-0">
      <style dangerouslySetInnerHTML={{ __html: GALLERY_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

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

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* ===== Partea de sus: galerie + informații ===== */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          {/* Galerie */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            {images.length === 0 ? (
              <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-400">
                Fără imagine
              </div>
            ) : images.length === 1 ? (
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[0]} alt={product.name} className="h-full w-full object-contain p-8" />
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
                      <img src={src} alt={`${product.name} – imaginea ${i + 1}`} className="h-full w-full object-contain p-8" />
                    </div>
                  ))}
                </div>
                <div className="pg-thumbs mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {images.map((src, i) => (
                    <label
                      key={i}
                      htmlFor={`pg${i}`}
                      className="flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:border-slate-300"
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
            <div className="flex flex-wrap items-center gap-2">
              {product.brand && (
                <span className="text-sm font-semibold uppercase tracking-wider text-blue-700">{product.brand}</span>
              )}
              {product.category && (
                <Link
                  href={`/produse?cat=${product.category.slug}`}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {product.category.name}
                </Link>
              )}
            </div>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{product.name}</h1>
            <p className="mt-2 text-sm text-slate-500">
              SKU <span className="font-mono text-slate-700">{product.sku}</span>
              <span className="mx-2 text-slate-300">|</span>
              Vândut de <span className="font-medium text-slate-700">{seller}</span>
            </p>

            {/* Preț și acțiuni */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Preț de bază</p>
              <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight text-slate-900">
                {price} <span className="text-lg font-medium text-slate-500">{product.currency}</span>
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Prețul final se stabilește în oferta personalizată, în funcție de cantitate și configurație.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={quoteHref}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:text-sm"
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

              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <li className="flex gap-2"><Check />Cererea de ofertă nu te obligă la nicio comandă</li>
                <li className="flex gap-2"><Check />Ofertă personalizată pentru cantitatea ta</li>
                <li className="flex gap-2"><Check />Vândut de {seller}</li>
              </ul>
            </div>

            {/* Caracteristici principale */}
            {highlights.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-slate-900">Caracteristici principale</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  {highlights.map(([k, v]) => (
                    <div key={k} className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3">
                      <dt className="truncate text-xs text-slate-500">{formatLabel(k)}</dt>
                      <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
                {specs.length > highlights.length && (
                  <a href="#specificatii" className="mt-3 inline-block text-sm font-medium text-blue-700 hover:underline">
                    Vezi toate specificațiile →
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ===== Conținut: descriere, specificații, detalii ===== */}
        <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
          <div className="min-w-0 space-y-6">
            {description && (
              <Panel id="descriere" title="Descriere">
                <div className="p-5 sm:p-6">
                  {longDescription ? (
                    <>
                      <input id="desc-toggle" type="checkbox" className="peer sr-only" aria-label="Afișează toată descrierea" />
                      <p className="line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-slate-600 peer-checked:line-clamp-none sm:text-base">
                        {description}
                      </p>
                      <label
                        htmlFor="desc-toggle"
                        className="mt-3 inline-block cursor-pointer text-sm font-medium text-blue-700 hover:underline peer-checked:hidden peer-focus-visible:underline"
                      >
                        Citește mai mult
                      </label>
                      <label
                        htmlFor="desc-toggle"
                        className="mt-3 hidden cursor-pointer text-sm font-medium text-blue-700 hover:underline peer-checked:inline-block"
                      >
                        Citește mai puțin
                      </label>
                    </>
                  ) : (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">{description}</p>
                  )}
                </div>
              </Panel>
            )}

            {specs.length > 0 && (
              <Panel id="specificatii" title="Specificații tehnice">
                <dl className="divide-y divide-slate-100">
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
              </Panel>
            )}
          </div>

          <aside className="min-w-0 space-y-6">
            <Panel title="Detalii produs">
              <dl className="divide-y divide-slate-100">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm sm:px-6">
                    <dt className="shrink-0 text-slate-500">{k}</dt>
                    <dd className="min-w-0 break-words text-right font-medium text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <Panel title="Cum funcționează oferta">
              <ol className="space-y-4 p-5 sm:p-6">
                {STEPS.map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{title}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="border-t border-slate-100 p-5 sm:px-6">
                <Link
                  href={quoteHref}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Cere ofertă pentru acest produs
                </Link>
              </div>
            </Panel>
          </aside>
        </div>

        {/* ===== Produse similare ===== */}
        {related.length > 0 && (
          <section id="similare" aria-labelledby="similare-title" className="mt-12 scroll-mt-24">
            <div className="flex items-end justify-between gap-4">
              <h2 id="similare-title" className="text-lg font-semibold text-slate-900">Produse similare</h2>
              {product.category && (
                <Link href={`/produse?cat=${product.category.slug}`} className="text-sm font-medium text-blue-700 hover:underline">
                  Vezi toată categoria →
                </Link>
              )}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/produse/${r.slug}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md"
                >
                  {r.brand && <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{r.brand}</p>}
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700">{r.name}</p>
                  <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {money(Number(r.basePrice))} <span className="text-xs font-medium text-slate-500">{r.currency}</span>
                    </p>
                    <span className="text-xs font-medium text-blue-700 group-hover:underline">Detalii →</span>
                  </div>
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
            <p className="truncate text-[11px] text-slate-500">{product.name}</p>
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