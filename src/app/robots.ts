/**
 * 
 * robots.ts
 * web appȘ www.vemdormilk.online
 */


import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/admin/automate'],
        disallow: [
          '/api/',
          '/cont/',
          '/bun-venit',
          '/in-asteptare',
          '/login',
        ],
      },
    ],
    sitemap: 'https://vendormilk.online',
    host: 'https://vendormilk.online',
  };
}

