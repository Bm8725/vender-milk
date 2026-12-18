import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'vendormilk.online',
    short_name: 'vendormilk',
    description: 'Digitalizarea afacerilor cu automate de vending.',
    start_url: '/',
    display: 'standalone',
    background_color: '#e0f2fe',
    theme_color: '#ffffff',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
