/**
 * src/app/api/retea-fundal/route.ts
 * Imaginea de fundal (hartă Mapbox) pentru secțiunea „Rețeaua” de pe prima pagină.
 *
 * Se cere de la Mapbox o singură dată, apoi e ținută în cache (CDN + cache de date),
 * deci vizitatorii NU consumă încărcări Mapbox. Tokenul rămâne pe server.
 *
 * IMPORTANT: valorile din MAP_VIEW trebuie să fie aceleași cu cele din src/app/(site)/page.tsx,
 * pentru ca punctele automatelor să cadă exact pe hartă.
 */
const MAP_VIEW = { lng: 24.95, lat: 45.9, zoom: 5.85, w: 1000, h: 640 };

const STYLE = 'mapbox/light-v11';

export async function GET() {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN;
  if (!token) return new Response('Lipsește tokenul Mapbox', { status: 404 });

  const { lng, lat, zoom, w, h } = MAP_VIEW;
  const url =
    `https://api.mapbox.com/styles/v1/${STYLE}/static/${lng},${lat},${zoom},0,0/${w}x${h}@2x` +
    `?access_token=${token}&logo=false&attribution=false`;

  try {
    const res = await fetch(url, {
      // Dacă tokenul are restricție pe URL, Mapbox verifică acest header.
      headers: { Referer: process.env.NEXT_PUBLIC_SITE_URL || 'https://vendormilk.online' },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return new Response('Mapbox a refuzat cererea', { status: 502 });

    const body = await res.arrayBuffer();
    return new Response(body, {
      headers: {
        'Content-Type': res.headers.get('content-type') ?? 'image/png',
        // 1 zi în browser, 7 zile în CDN; între timp se poate servi și varianta veche
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    });
  } catch {
    return new Response('Eroare la încărcarea hărții', { status: 502 });
  }
}