import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

const BASE_URL = 'https://vendormilk.online'; // 

export const revalidate = 3600; // regenerează cel mult o dată pe oră

// Rutele sunt cele de pe homepage-ul live. Actualizează data când schimbi conținutul paginii.
const STATIC_PAGES: { path: string; lastModified: string }[] = [
  { path: '/', lastModified: '2026-12-01' },
  { path: '/produse', lastModified: '2026-12-01' },
  { path: '/retea', lastModified: '2026-12-01' },
  { path: '/despre', lastModified: '2026-11-15' },
  { path: '/blog', lastModified: '2026-12-10' },
  { path: '/contact', lastModified: '2026-11-15' },
  { path: '/cerere-oferta', lastModified: '2026-11-15' },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, devices] = await Promise.all([
    db.product.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
    }),
    db.device.findMany({
      where: { isPublicOnMap: true },
      select: { id: true },
    }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${BASE_URL}${p.path}`,
    lastModified: new Date(p.lastModified),
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${BASE_URL}/produse/${p.slug}`, // verifică ruta reală
    lastModified: p.updatedAt,
  }));

  // Fără lastModified: updatedAt se schimbă la fiecare telemetrie
  const deviceRoutes: MetadataRoute.Sitemap = devices.map((d) => ({
    url: `${BASE_URL}/automate/${d.id}`,
  }));

  return [...staticRoutes, ...productRoutes, ...deviceRoutes];
}