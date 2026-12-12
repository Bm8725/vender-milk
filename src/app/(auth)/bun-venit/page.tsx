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

function WelcomeSplashScreen() {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-4">
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-teal-200/30 blur-3xl" />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-3xl border border-emerald-100/80 bg-white/80 p-8 text-center shadow-xl shadow-emerald-900/5 backdrop-blur-md">
        <div className="relative mb-6 flex h-16 w-16 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-2xl bg-emerald-400 opacity-20" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/30">
            <svg
              className="h-8 w-8 animate-pulse"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
        </div>

        <h1 className="mb-2 text-xl font-bold tracking-tight text-slate-800">
          Bine ai revenit!
        </h1>
        <p className="mb-6 text-sm text-slate-500">
          Verificăm drepturile de acces și pregătim spațiul tău de lucru...
        </p>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-1/2 animate-[pulse_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
        </div>

        <div className="mt-6 flex items-center gap-1.5 text-xs font-medium text-emerald-700/70">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Conexiune securizată</span>
        </div>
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
    <Suspense fallback={<WelcomeSplashScreen />}>
      <Redirector searchParams={searchParams} />
    </Suspense>
  );
}
