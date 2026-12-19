import type { MetadataRoute } from 'next';

const BASE_URL = 'https://vendormilk.online'; // aliniază cu domeniul primar din Vercel

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/cont/',
          '/automate/',
          '/bun-venit',
          '/in-asteptare',
          '/login',
          '/inregistrare',
          '/cos$',
          '/*?*sort=',
          '/*?*utm_',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}