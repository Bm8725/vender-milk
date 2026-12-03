/**
 * src/lib/auth.ts
 * Instanța de autentificare de pe server (Neon Auth / Managed Better Auth).
 */
import { createNeonAuth } from '@neon/auth/next/server';

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
  logLevel: 'debug', // temporar, ca să vezi erorile în terminal; scoate-l după ce merge
});