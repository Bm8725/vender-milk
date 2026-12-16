/**
 * src/app/produse/[slug]/img/[i]/route.ts
 * (în același folder cu pagina de detalii: produse/[slug]/img/[i]/route.ts)
 *
 * Servește pozele produsului salvate în baza de date (data URL) ca imagini obișnuite.
 * Astfel pagina nu mai conține poze în HTML, iar browserul le ține în cache.
 */
import { db } from '@/lib/db';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_INDEX = 7;

export async function GET(req: Request, { params }: { params: Promise<{ slug: string; i: string }> }) {
  const { slug, i } = await params;
  const index = Number(i);
  if (!Number.isInteger(index) || index < 0 || index > MAX_INDEX) return new Response('Not found', { status: 404 });

  // Aceleași reguli de vizibilitate ca pe pagina produsului
  const product = await db.product.findFirst({
    where: { slug, isActive: true, OR: [{ vendorId: null }, { vendor: { isActive: true } }] },
    select: { images: true },
  });
  const src = product?.images[index];
  if (!src) return new Response('Not found', { status: 404 });

  if (/^https?:\/\//i.test(src)) return Response.redirect(src, 302);

  const comma = src.indexOf(',');
  const meta = comma > 5 ? src.slice(5, comma) : ''; // ex: "image/png;base64"
  const mime = meta.split(';')[0].toLowerCase();
  if (!meta.endsWith(';base64') || !ALLOWED.has(mime)) return new Response('Not found', { status: 404 });

  const bytes = Buffer.from(src.slice(comma + 1), 'base64');
  // Cu ?v=<versiune> adresa se schimbă la fiecare editare, deci putem ține poza mult în cache
  const versioned = new URL(req.url).searchParams.has('v');

  return new Response(bytes as unknown as BodyInit, {
    headers: {
      'Content-Type': mime,
      'Content-Length': String(bytes.length),
      'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}