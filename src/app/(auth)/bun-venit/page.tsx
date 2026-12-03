/**
 * src/app/(auth)/bun-venit/page.tsx
 * Punctul de intrare DUPĂ autentificare. Doar redirecționează:
 *   cont în așteptare / respins  → /in-asteptare
 *   SUPER_ADMIN aprobat          → /admin
 *   fermier / angajat            → /cont
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAppUser, type Intent } from '@/lib/session';

async function Redirector({ searchParams }: { searchParams: Promise<{ tip?: string }> }) {
  const { tip } = await searchParams;
  const intent: Intent | undefined = tip === 'admin' ? 'admin' : tip === 'fermier' ? 'fermier' : undefined;

  const user = await getAppUser(intent);
  if (!user) redirect('/login');

  if (user.approvalStatus !== 'APPROVED') redirect('/in-asteptare');
  if (user.role === 'SUPER_ADMIN') redirect('/admin');
  redirect('/cont');
  return null;
}

export default function BunVenitPage({ searchParams }: { searchParams: Promise<{ tip?: string }> }) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sm text-slate-500">Se încarcă...</p>}>
      <Redirector searchParams={searchParams} />
    </Suspense>
  );
}