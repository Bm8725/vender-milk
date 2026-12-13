import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vender-MLK Dozator Lapte',
    short_name: 'Vender-MLK',
    description: 'Sistem de vânzare și plată automată lapte proaspăt',
    start_url: '/',
    display: 'standalone', // Ascunde complet bara de adrese Chrome (arată ca o aplicație nativă)
    orientation: 'portrait', // Blochează ecranul pe verticală (sau schimbă în 'landscape' dacă telefonul e montat culcat)
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [
      {
        src: '/favicon.png', // Va folosi iconița ta de 512x512 px
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
