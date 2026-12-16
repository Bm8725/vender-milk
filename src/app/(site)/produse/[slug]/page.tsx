/**
 * src/app/produse/[slug]/page.tsx
 * Detaliu produs, stil e-commerce compact: galerie cu miniaturi, preț, cantitate,
 * „Adaugă în coș”, „Cere ofertă”, distribuire, descriere, specificații, produse similare.
 * Pozele vin prin ruta img/[i]/route.ts (nu mai sunt în HTML).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import ShareButton from '@/components/site/ShareButton';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ adaugat?: string }>;
};

const MAX_GALLERY = 8;
const MAX_QTY = 9999;
const MAX_CART_ITEMS = 50;
const CART_COOKIE = 'vm_cart';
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
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:checked ~ .pg-thumbs label[for=pg${i}]`).join(',')}{border-color:#0f172a;box-shadow:0 0 0 1px #0f172a}
${Array.from({ length: MAX_GALLERY }, (_, i) => `#pg${i}:focus-visible ~ .pg-thumbs label[for=pg${i}]`).join(',')}{outline:2px solid #2563eb;outline-offset:2px}
`;

const STEPS: [string, string][] = [
  ['Trimiți cererea', 'Alegi produsul și cantitatea.'],
  ['Analizăm cerința', 'Verificăm configurația potrivită.'],
  ['Primești oferta', 'Te contactăm cu o ofertă personalizată.'],
];

const sectionTitle = 'border-b border-slate-200 pb-2 text-base font-semibold text-slate-900';

/* ---------- Coș (cookie) ---------- */

type CartItem = { id: string; q: number };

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
      if (out.length >= MAX_CART_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function addToCart(formData: FormData) {
  'use server';
  const slug = String(formData.get('slug') ?? '');
  const qty = Math.min(Math.max(Math.trunc(Number(formData.get('qty'))) || 1, 1), MAX_QTY);

  const product = await db.product.findFirst({ where: { slug, ...visible }, select: { id: true } });
  if (!product) redirect('/produse');

  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);
  const existing = cart.find((i) => i.id === product.id);
  if (existing) existing.q = Math.min(existing.q + qty, MAX_QTY);
  else if (cart.length < MAX_CART_ITEMS) cart.push({ id: product.id, q: qty });

  jar.set(CART_COOKIE, JSON.stringify(cart), {
    httpOnly: false, // citit și de bara de navigare, pentru numărul de produse (nu conține date sensibile)
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === 'production',
  });

  redirect(`/produse/${encodeURIComponent(slug)}?adaugat=1`);
}

/* ---------- Mici componente ---------- */

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

/* ---------- Metadate ---------- */
/* ---------- Metadate ---------- */

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findFirst({
    where: { slug, ...visible },
    select: { name: true, brand: true, description: true, images: true, updatedAt: true },
  });
  if (!p) return { title: 'Produs negăsit | vendormilk.online' };

  const title = `${p.name}${p.brand ? ` – ${p.brand}` : ''} | vendormilk.online`;
  const description =
    p.description?.slice(0, 160) ?? `Detalii și specificații tehnice pentru ${p.name}. Cere o ofertă.`;

  const baseUrl = 'https://vendormilk.online';
  const version = p.updatedAt.getTime();

  // Dacă prima poză este URL extern (http/https), îl folosim direct.
  // Altfel, construim URL-ul complet către ruta ta img/0
  const ogImage =
    p.images.length > 0
      ? isHttp(p.images[0])
        ? p.images[0]
        : `${baseUrl}/produse/${encodeURIComponent(slug)}/img/0?v=${version}`
      : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${baseUrl}/produse/${encodeURIComponent(slug)}`,
      type: 'website',
      ...(ogImage ? { images: [{ url: ogImage, alt: p.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}


/* ---------- Pagina ---------- */

export default async function ProdusDetailPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { adaugat } = await searchParams;

  const product = await db.product.findFirst({
    where: { slug, ...visible },
    include: {
      category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } },
      vendor: { select: { name: true } },
    },
  });
  if (!product) notFound();

  // Produse similare: aceeași categorie. Fără poze, ca să nu încărcăm imagini degeaba.
  const related = product.categoryId
    ? await db.product.findMany({
        where: { ...visible, categoryId: product.categoryId, id: { not: product.id } },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, slug: true, name: true, brand: true, basePrice: true, currency: true },
      })
    : [];

  const images = product.images.slice(0, MAX_GALLERY);
  // Pozele din DB se cer de la ruta img/[i]; ?v= schimbă adresa la fiecare editare, deci cache-ul rămâne corect
  const version = product.updatedAt.getTime();
  const imgSrc = (src: string, i: number) =>
    isHttp(src) ? src : `/produse/${encodeURIComponent(product.slug)}/img/${i}?v=${version}`;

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

  const facts: [string, string][] = [
    ['SKU', product.sku],
    ...(product.brand ? ([['Brand', product.brand]] as [string, string][]) : []),
    ...(product.category ? ([['Categorie', product.category.name]] as [string, string][]) : []),
    ['Vândut de', seller],
  ];

  // Date structurate pentru Google (doar pozele cu adresă completă)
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

  const tabCls =
    '-mb-px whitespace-nowrap border-b-2 border-transparent py-3 text-slate-600 hover:border-slate-900 hover:text-slate-900';

  return (
    <div className="bg-white pb-20 lg:pb-0">
      <style dangerouslySetInnerHTML={{ __html: GALLERY_CSS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Navigare" className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 py-3 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">Acasă</Link>
          <span aria-hidden="true">/</span>
          <Link href="/produse" className="hover:text-slate-900">Produse</Link>
          {product.category?.parent && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/produse?cat=${product.category.parent.slug}`} className="hover:text-slate-900">
                {product.category.parent.name}
              </Link>
            </>
          )}
          {product.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/produse?cat=${product.category.slug}`} className="hover:text-slate-900">
                {product.category.name}
              </Link>
            </>
          )}
        </nav>

        {adaugat === '1' && (
          <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            <span className="flex items-center gap-2 font-medium">
              <Check />
              Produsul a fost adăugat în coș.
            </span>
            <span className="flex gap-4 font-semibold">
              <Link href="/cos" className="underline underline-offset-2">Vezi coșul</Link>
              <Link href="/produse" className="underline underline-offset-2">Continuă cumpărăturile</Link>
            </span>
          </div>
        )}

        {/* ===== Galerie + cumpărare ===== */}
        <div className="grid gap-6 pb-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
          {/* Galerie: miniaturi în stânga pe desktop, sub poză pe mobil */}
          <div className="min-w-0">
            {images.length === 0 ? (
              <div className="flex aspect-[5/4] items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
                Fără imagine
              </div>
            ) : images.length === 1 ? (
              <div className="flex aspect-[5/4] items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgSrc(images[0], 0)} alt={product.name} className="h-full w-full object-contain p-6" />
              </div>
            ) : (
              <div className="flex flex-col-reverse gap-3 lg:flex-row">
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
                <div className="pg-thumbs flex gap-2 overflow-x-auto p-0.5 lg:w-[4.5rem] lg:shrink-0 lg:flex-col lg:overflow-visible">
                  {images.map((src, i) => (
                    <label
                      key={i}
                      htmlFor={`pg${i}`}
                      className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white hover:border-slate-400"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgSrc(src, i)} alt={`Miniatura ${i + 1}`} loading="lazy" className="h-full w-full object-contain p-1" />
                    </label>
                  ))}
                </div>
                <div className="pg-main aspect-[5/4] min-w-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {images.map((src, i) => (
                    <div key={i} className={`pg-item pg-m${i} h-full w-full items-center justify-center`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc(src, i)}
                        alt={`${product.name} – imaginea ${i + 1}`}
                        loading={i === 0 ? 'eager' : 'lazy'}
                        className="h-full w-full object-contain p-6"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Informații și cumpărare */}
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
                {product.brand ?? product.category?.name ?? 'Produs'}
              </p>
              <ShareButton title={product.name} text={`${product.name} (${product.sku})`} />
            </div>
            <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[1.75rem]">
              {product.name}
            </h1>
            <p className="mt-1.5 text-xs text-slate-500">
              SKU <span className="font-mono text-slate-700">{product.sku}</span>
              <span className="mx-1.5 text-slate-300">|</span>
              Vândut de <span className="font-medium text-slate-700">{seller}</span>
            </p>

            {highlights.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm text-slate-700">
                {highlights.map(([k, v]) => (
                  <li key={k} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
                    <span>
                      <span className="text-slate-500">{formatLabel(k)}:</span>{' '}
                      <span className="font-medium text-slate-900">{String(v)}</span>
                    </span>
                  </li>
                ))}
                {specs.length > highlights.length && (
                  <li>
                    <a href="#specificatii" className="text-xs font-medium text-blue-700 hover:underline">
                      Toate specificațiile →
                    </a>
                  </li>
                )}
              </ul>
            )}

            <div className="mt-5 border-t border-slate-200 pt-5">
              <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
                {price} <span className="text-base font-medium text-slate-500">{product.currency}</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Preț de bază. Oferta finală depinde de cantitate și configurație.</p>

              <form action={addToCart} className="mt-4 flex gap-2">
                <input type="hidden" name="slug" value={product.slug} />
                <input
                  name="qty"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_QTY}
                  defaultValue={1}
                  aria-label="Cantitate"
                  className="h-12 w-20 shrink-0 rounded-lg border border-slate-300 bg-white text-center text-base text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 flex-1 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  Adaugă în coș
                </button>
              </form>
              <Link
                href={quoteHref}
                className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Cere ofertă pentru acest produs
              </Link>

              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <li className="flex items-center gap-1.5"><Check />Coșul se trimite ca cerere de ofertă</li>
                <li className="flex items-center gap-1.5"><Check />Fără obligația de a comanda</li>
                <li className="flex items-center gap-1.5"><Check />Vândut de {seller}</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ===== Secțiuni ===== */}
        <nav aria-label="Secțiuni produs" className="flex gap-6 overflow-x-auto border-b border-slate-200 text-sm font-medium">
          {description && <a href="#descriere" className={tabCls}>Descriere</a>}
          {specs.length > 0 && <a href="#specificatii" className={tabCls}>Specificații</a>}
          <a href="#detalii" className={tabCls}>Detalii și ofertă</a>
          {related.length > 0 && <a href="#similare" className={tabCls}>Similare</a>}
        </nav>

        <div className="grid gap-x-12 gap-y-10 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-10">
            {description && (
              <section id="descriere" className="scroll-mt-20">
                <h2 className={sectionTitle}>Descriere</h2>
                <div className="mt-3">
                  {longDescription ? (
                    <>
                      <input id="desc-toggle" type="checkbox" className="peer sr-only" aria-label="Afișează toată descrierea" />
                      <p className="line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-slate-600 peer-checked:line-clamp-none">
                        {description}
                      </p>
                      <label
                        htmlFor="desc-toggle"
                        className="mt-2 inline-block cursor-pointer text-sm font-medium text-blue-700 hover:underline peer-checked:hidden peer-focus-visible:underline"
                      >
                        Citește mai mult
                      </label>
                      <label
                        htmlFor="desc-toggle"
                        className="mt-2 hidden cursor-pointer text-sm font-medium text-blue-700 hover:underline peer-checked:inline-block"
                      >
                        Citește mai puțin
                      </label>
                    </>
                  ) : (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{description}</p>
                  )}
                </div>
              </section>
            )}

            {specs.length > 0 && (
              <section id="specificatii" className="scroll-mt-20">
                <h2 className={sectionTitle}>Specificații tehnice</h2>
                <dl className="text-sm">
                  {specs.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-slate-100 py-2">
                      <dt className="text-slate-500">{formatLabel(k)}</dt>
                      <dd className="break-words font-medium text-slate-900">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>

          <aside id="detalii" className="min-w-0 scroll-mt-20 space-y-8">
            <section>
              <h2 className={sectionTitle}>Detalii produs</h2>
              <dl className="text-sm">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2">
                    <dt className="shrink-0 text-slate-500">{k}</dt>
                    <dd className={`min-w-0 break-words text-right font-medium text-slate-900 ${k === 'SKU' ? 'font-mono text-[13px]' : ''}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section>
              <h2 className={sectionTitle}>Cum funcționează oferta</h2>
              <ol className="mt-3 space-y-3">
                {STEPS.map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                      {i + 1}
                    </span>
                    <p className="text-sm text-slate-600">
                      <span className="font-semibold text-slate-900">{title}.</span> {text}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>

        {/* ===== Produse similare ===== */}
        {related.length > 0 && (
          <section id="similare" className="scroll-mt-20 border-t border-slate-200 py-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900">Produse similare</h2>
              {product.category && (
                <Link href={`/produse?cat=${product.category.slug}`} className="text-sm font-medium text-blue-700 hover:underline">
                  Toată categoria →
                </Link>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/produse/${r.slug}`}
                  className="group flex flex-col rounded-lg border border-slate-200 p-3 hover:border-slate-400"
                >
                  {r.brand && <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{r.brand}</p>}
                  <p className="line-clamp-2 text-sm font-medium text-slate-900 group-hover:text-blue-700">{r.name}</p>
                  <p className="mt-auto pt-3 text-sm font-semibold tabular-nums text-slate-900">
                    {money(Number(r.basePrice))} <span className="text-xs font-medium text-slate-500">{r.currency}</span>
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Bară fixă pe mobil */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-slate-500">{product.name}</p>
            <p className="truncate text-base font-semibold tabular-nums text-slate-900">
              {price} <span className="text-xs font-medium text-slate-500">{product.currency}</span>
            </p>
          </div>
          <Link href={quoteHref} className="shrink-0 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-800">
            Ofertă
          </Link>
          <form action={addToCart} className="shrink-0">
            <input type="hidden" name="slug" value={product.slug} />
            <input type="hidden" name="qty" value="1" />
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              În coș
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}