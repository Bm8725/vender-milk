/**
 * src/proxy.ts
 * Trimite la /login pe oricine nu are sesiune și încearcă să intre în /cont sau /admin.
 * middleware
 *
 * Next.js 16: 
 */
import { auth } from '@/lib/auth';

export default auth.middleware({
  loginUrl: '/login',
});

export const config = {
  matcher: ['/cont/:path*', '/admin/:path*', '/bun-venit/:path*'],
};
