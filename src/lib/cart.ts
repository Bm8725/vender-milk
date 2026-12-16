/**
 * src/lib/cart.ts
 * Logica coșului (cookie vm_cart), partajată între pagini.
 * Format: [{ id: productId, q: quantity }] — același pe care îl citește checkout-ul.
 */
import { cookies } from 'next/headers';

export const CART_COOKIE = 'vm_cart';
export const MAX_QTY = 9999;
export const MAX_CART_ITEMS = 50;

export type CartItem = { id: string; q: number };

export function parseCart(raw: string | undefined): CartItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: CartItem[] = [];
    for (const x of arr) {
      if (x && typeof x.id === 'string' && Number.isInteger(x.q) && x.q > 0) {
        out.push({ id: x.id.slice(0, 64), q: Math.min(x.q, MAX_QTY) });
      }
      if (out.length >= MAX_CART_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** Adaugă un produs în coș (sau mărește cantitatea). Se apelează doar din server actions. */
export async function addProductToCart(productId: string, qty: number) {
  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);
  const existing = cart.find((i) => i.id === productId);
  if (existing) existing.q = Math.min(existing.q + qty, MAX_QTY);
  else if (cart.length < MAX_CART_ITEMS) cart.push({ id: productId, q: qty });

  jar.set(CART_COOKIE, JSON.stringify(cart), {
    httpOnly: false, // citit și de bara de navigare, pentru numărul de produse (fără date sensibile)
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === 'production',
  });
}