/**
 * sitemap.ts
 * Fișierul sitemap.xml este generat automat de Next.js, dar poți adăuga aici linkuri suplimentare.
 *  https://nextjs.org/docs/app/building-your-application/routing/sitemaps
 * www.vendormilk.online
 */

import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

const BASE_URL = 'https://vendormilk.online';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    // Pagina publică cu automatele online (inclusă cu prioritate mare)
    {
      url: `${BASE_URL}/admin/automate`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.95,
    },
    {
      url: `${BASE_URL}/retea-automate`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    // Produse
    {
      url: `${BASE_URL}/automate-de-lapte`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/tancuri-de-racire`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/consumabile`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/piese-de-schimb`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // Companie
    {
      url: `${BASE_URL}/despre-noi`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/cere-oferta`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // Pagini legale
    {
      url: `${BASE_URL}/termeni-si-conditii`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/confidentialitate`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/politica-cookie`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  // Rute dinamice pentru fiecare aparat public din rețea
  let deviceRoutes: MetadataRoute.Sitemap = [];

  try {
    const publicDevices = await db.device.findMany({
      where: { isPublicOnMap: true },
      select: { id: true, updatedAt: true },
    });

    deviceRoutes = publicDevices.map((device) => ({
      url: `${BASE_URL}/automate/${device.id}`,
      lastModified: device.updatedAt ?? new Date(),
      changeFrequency: 'hourly',
      priority: 0.85,
    }));
  } catch (error) {
    console.error('Sitemap: Nu s-au putut prelua automatele publice', error);
  }

  return [...staticRoutes, ...deviceRoutes];
}

