/**
 * src/app/blog/page.tsx, lista publică de articole.
 * Dacă pagina /retea e într-un grup de rute cu header și footer, mută fișierul în același grup.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { SITE_URL } from '@/lib/blog';
import PostCard from '@/components/blog/PostCard';

const PAGE_SIZE = 12;

export const metadata: Metadata = {
  title: 'Blog: lapte crud, automate de lapte și ferme locale | vendormilk.online',
  description:
    'Articole despre laptele crud de la fermă, siguranță și igienă, cum funcționează automatele de lapte și cum găsești cel mai apropiat automat.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/blog`,
    title: 'Blog vendormilk.online',
    description: 'Tot ce vrei să știi despre laptele de la fermă și automatele de lapte.',
  },
};

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; pagina?: string }>;
}) {
  const sp = await searchParams;
  const categorie = (sp.categorie ?? '').trim().slice(0, 40);
  const page = Math.max(1, parseInt(sp.pagina ?? '1', 10) || 1);

  const base: Prisma.BlogPostWhereInput = { status: 'PUBLISHED', publishedAt: { lte: new Date() } };
  const where: Prisma.BlogPostWhereInput = categorie ? { ...base, category: categorie } : base;

  const [posts, total, cats] = await Promise.all([
    db.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { slug: true, title: true, excerpt: true, category: true, coverImage: true, publishedAt: true, readingMin: true },
    }),
    db.blogPost.count({ where }),
    db.blogPost.findMany({ where: { ...base, category: { not: null } }, select: { category: true }, distinct: ['category'] }),
  ]);

  const categories = cats.map((c) => c.category as string).sort((a, b) => a.localeCompare(b, 'ro'));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const featured = page === 1 && !categorie && posts.length > 2 ? posts[0] : null;
  const rest = featured ? posts.slice(1) : posts;

  const href = (p: number, cat = categorie) => {
    const q = new URLSearchParams();
    if (cat) q.set('categorie', cat);
    if (p > 1) q.set('pagina', String(p));
    const s = q.toString();
    return s ? `/blog?${s}` : '/blog';
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Blog vendormilk.online',
    url: `${SITE_URL}/blog`,
    inLanguage: 'ro-RO',
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${SITE_URL}/blog/${p.slug}`,
      datePublished: p.publishedAt?.toISOString(),
    })),
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Blog</h1>
        <p className="mt-3 text-lg leading-8 text-slate-600">
          Despre laptele de la fermă, cum îl păstrezi, cum funcționează automatele și unde găsești cel mai apropiat automat.
        </p>
      </header>

      {categories.length > 0 && (
        <nav aria-label="Categorii" className="mt-8 flex flex-wrap gap-2">
          {[{ label: 'Toate', value: '' }, ...categories.map((c) => ({ label: c, value: c }))].map((c) => {
            const active = categorie === c.value;
            return (
              <Link
                key={c.label}
                href={href(1, c.value)}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </nav>
      )}

      {posts.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            {categorie ? 'Niciun articol în această categorie' : 'Primele articole apar în curând'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {categorie ? 'Încearcă altă categorie sau vezi toate articolele.' : 'Între timp, găsește cel mai apropiat automat de lapte.'}
          </p>
          <Link href={categorie ? '/blog' : '/retea'} className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            {categorie ? 'Toate articolele' : 'Vezi rețeaua de automate'}
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-6">
          {featured && <PostCard post={featured} featured />}
          {rest.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagini" className="mt-10 flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link href={href(page - 1)} rel="prev" className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50">
              Pagina anterioară
            </Link>
          ) : (
            <span />
          )}
          <span className="text-slate-500">
            Pagina {page} din {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} rel="next" className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50">
              Pagina următoare
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  );
}