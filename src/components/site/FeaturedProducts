/**
 * src/components/site/FeaturedProducts.tsx
 * Secțiunea „Produsele noastre” de pe prima pagină.
 * Componentă de server: ia câteva produse active din magazin (Prisma) și le arată ca niște carduri.
 * Dacă nu există produse sau baza de date nu răspunde, arată cele 4 categorii, ca înainte.
 */
import Image from 'next/image';
import Link from 'next/link';
import { db } from '@/lib/db';
import { Icon, type IconName } from '@/components/site/icons';
import Reveal from '@/components/site/Reveal';

const eyebrow = 'text-sm font-semibold uppercase tracking-wider text-blue-600';
const h2 = 'mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl';

const CATEGORIES: { icon: IconName; title: string; text: string; href: string }[] = [
  { icon: 'machine', title: 'Automate de lapte', text: 'Pentru interior sau exterior, cu răcire și plată cu cardul.', href: '/produse?categorie=automate' },
  { icon: 'tank', title: 'Tancuri de răcire', text: 'Tancuri pentru păstrarea și schimbul laptelui.', href: '/produse?categorie=tancuri' },
  { icon: 'box', title: 'Consumabile', text: 'Sticle, capace și soluții de igienizare.', href: '/produse?categorie=consumabile' },
  { icon: 'wrench', title: 'Piese de schimb', text: 'Pompe, electrovalve, senzori și plăci de comandă.', href: '/produse?categorie=piese' },
];

const HOW_MANY = 4;

type Featured = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  price: number;
  currency: string;
  image: string | null;
  category: string | null;
};

async function getFeatured(): Promise<Featured[]> {
  try {
    const rows = await db.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        basePrice: true,
        currency: true,
        images: true,
        category: { select: { name: true } },
      },
    });

    // Întâi produsele care au poză, ca secțiunea să arate bine.
    const sorted = [...rows].sort((a, b) => Number(b.images.length > 0) - Number(a.images.length > 0));

    return sorted.slice(0, HOW_MANY).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      price: Number(p.basePrice),
      currency: p.currency || 'RON',
      image: p.images[0] ?? null,
      category: p.category?.name ?? null,
    }));
  } catch {
    return [];
  }
}

function formatPrice(value: number, currency: string) {
  try {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

export default async function FeaturedProducts() {
  const products = await getFeatured();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8" aria-labelledby="produse-title">
      <Reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className={eyebrow}>Catalog</p>
          <h2 id="produse-title" className={h2}>Produsele noastre</h2>
        </div>
        <Link href="/produse" className="group inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
          Vezi tot catalogul <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      </Reveal>

      {products.length > 0 ? (
        <>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <li key={p.id}>
                <Reveal delay={i * 100} className="h-full">
                  <Link
                    href={`/produse/${p.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <div className="relative aspect-[4/3] bg-gradient-to-b from-slate-50 to-slate-100">
                      {p.image ? (
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          unoptimized
                          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                          className="object-contain p-6 transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-slate-300">
                          <Icon name="machine" className="h-14 w-14" />
                        </span>
                      )}
                      {p.category && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
                          {p.category}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      {p.brand && (
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{p.brand}</p>
                      )}
                      <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-slate-900">{p.name}</h3>

                      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                        <p className="text-lg font-bold tracking-tight text-slate-900">{formatPrice(p.price, p.currency)}</p>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700">
                          Detalii
                          <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>

          {/* Scurtături pe categorii */}
          <Reveal delay={200}>
            <nav aria-label="Categorii de produse" className="mt-8 flex flex-wrap items-center gap-2.5">
              <span className="text-sm text-slate-500">Caută după categorie:</span>
              {CATEGORIES.map((c) => (
                <Link
                  key={c.title}
                  href={c.href}
                  className="inline-flex min-h-10 items-center rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {c.title}
                </Link>
              ))}
            </nav>
          </Reveal>
        </>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.title} delay={i * 100}>
              <Link
                href={c.href}
                className="group block h-full rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <Icon name={c.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-base font-semibold text-slate-900">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.text}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}