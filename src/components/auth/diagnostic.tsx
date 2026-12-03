/**
 * src/app/(auth)/diagnostic/page.tsx
 * TEMPORAR: arată ce vede serverul după autentificare. ȘTERGE-L după ce rezolvăm.
 * Nu afișează valori de cookie, doar numele lor.
 */
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

async function Diag() {
  const out: Record<string, unknown> = {};

  try {
    const jar = await cookies();
    out.cookies = jar.getAll().map((c) => c.name);
  } catch (e: any) {
    out.cookiesError = String(e?.message ?? e);
  }

  try {
    const res: any = await auth.getSession();
    const user = res?.data?.user;
    out.session = user ? { id: user.id, email: user.email, emailVerified: user.emailVerified } : null;
    out.sessionError = res?.error ? { message: res.error.message, code: res.error.code } : null;

    if (user?.email) {
      try {
        const u = await db.user.findUnique({ where: { email: String(user.email).toLowerCase() } });
        out.dbUser = u ? { role: u.role, approvalStatus: u.approvalStatus, organizationId: u.organizationId } : null;
      } catch (e: any) {
        out.dbError = String(e?.message ?? e);
      }
    }
  } catch (e: any) {
    out.sessionThrew = String(e?.message ?? e);
  }

  return (
    <pre className="p-6 text-sm bg-slate-900 text-slate-100 rounded-xl overflow-auto whitespace-pre-wrap">
      {JSON.stringify(out, null, 2)}
    </pre>
  );
}

export default function DiagnosticPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-lg font-bold text-slate-900 mb-4">Diagnostic sesiune (temporar)</h1>
      <Suspense fallback={<p>Se încarcă...</p>}>
        <Diag />
      </Suspense>
    </div>
  );
}