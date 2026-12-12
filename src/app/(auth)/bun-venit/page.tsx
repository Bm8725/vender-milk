/**
 * src/app/(auth)/bun-venit/page.tsx
 * Punctul de intrare DUPĂ autentificare. Doar redirecționează:
 * cont în așteptare / respins → /in-asteptare
 * SUPER_ADMIN aprobat → /admin
 * fermier / angajat → /cont
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAppUser, type Intent } from '@/lib/session';

async function Redirector({ searchParams }: { searchParams: Promise<{ tip?: string }> }) {
  const { tip } = await searchParams;
  const intent: Intent | undefined =
    tip === 'admin' ? 'admin' : tip === 'fermier' ? 'fermier' : undefined;

  const user = await getAppUser(intent);
  if (!user) redirect('/login');
  if (user.approvalStatus !== 'APPROVED') redirect('/in-asteptare');
  if (user.role === 'SUPER_ADMIN') redirect('/admin');
  redirect('/cont');
  return null;
}

function CorporateLoader() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-slate-50 px-4">
      <div className="flex flex-col items-center">
        {/* Spinner fin, minimalist */}
        <div className="relative mb-5 flex h-10 w-10 items-center justify-center">
          <div className="absolute h-full w-full rounded-full border-2 border-slate-200" />
          <div className="h-full w-full animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        </div>

        {/* Mesaj clar, profesional */}
        <h1 className="text-base font-medium tracking-tight text-slate-900">
          Autentificare în curs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Se încarcă spațiul de lucru...
        </p>
      </div>
    </div>
  );
}

export default function BunVenitPage({
  searchParams,
}: {
  searchParams: Promise<{ tip?: string }>;
}) {
  return (
    <Suspense fallback={<CorporateLoader />}>
      <Redirector searchParams={searchParams} />
    </Suspense>
  );
}
