/**
 * src/components/layout/Navbar.tsx
 * Citește sesiunea pe server (nume + email), fără apel la baza de date.
 * Învelit în Suspense, cum cere Next.js cu cacheComponents; până se încarcă, apare varianta „neautentificat”.
 */
import { Suspense } from 'react';
import { auth } from '@/lib/auth';
import NavbarClient, { type NavUser } from './NavbarClient';

async function NavbarWithSession() {
  let user: NavUser | null = null;
  try {
    const { data } = await auth.getSession();
    const u = data?.user;
    if (u?.email) user = { name: u.name ?? null, email: u.email };
  } catch {
    user = null;
  }
  return <NavbarClient user={user} />;
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavbarClient user={null} />}>
      <NavbarWithSession />
    </Suspense>
  );
}