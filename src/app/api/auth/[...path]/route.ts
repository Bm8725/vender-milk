/**
 * src/app/api/auth/[...path]/route.ts
 * Rutele de autentificare (login, înregistrare, Google, sesiune). Aici se pun cookie-urile de sesiune.
 */
import { auth } from '@/lib/auth';

export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();