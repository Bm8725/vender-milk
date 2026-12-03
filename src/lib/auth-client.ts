/**
 * src/lib/auth-client.ts
 * Clientul de autentificare din browser (formulare, buton Google, deconectare).
 */
'use client';

import { createAuthClient } from '@neon/auth/next';

export const authClient = createAuthClient();