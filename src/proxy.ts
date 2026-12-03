/**
 * src/proxy.ts
 * Trimite la /login pe oricine nu are sesiune și încearcă să intre în /cont sau /admin.
 * Rolul (SUPER_ADMIN etc.) NU se verifică aici, ci pe server, în pagini (vezi lib/session.ts).
 *
 * Next.js 16: fișierul se numește proxy.ts, iar exportul devine `export const proxy = ...`.
 */
import { auth } from '@/lib/auth';

export default auth.middleware({
  loginUrl: '/login',
});

export const config = {
  matcher: ['/cont/:path*', '/admin/:path*', '/bun-venit/:path*'],
};
