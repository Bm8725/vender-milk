/**
 * src/app/(auth)/in-asteptare/page.tsx
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAppUser } from '@/lib/session';
import AuthCard from '@/components/auth/AuthCard';
import LogoutButton from '@/components/auth/LogoutButton';

async function Continut() {
  const user = await getAppUser();
  if (!user) redirect('/login');
  if (user.approvalStatus === 'APPROVED') redirect('/bun-venit');

  const respins = user.approvalStatus === 'REJECTED';

  return (
    <AuthCard title={respins ? 'Cerere respinsă' : 'Cont în așteptare'} subtitle={user.email}>
      <p className="text-sm text-slate-600 text-center mb-6">
        {respins
          ? 'Cererea ta de cont de administrator a fost respinsă. Dacă crezi că e o greșeală, contactează echipa Vender-MLK.'
          : 'Cererea ta de cont de administrator a fost trimisă. Vei avea acces după ce un administrator o aprobă. Revino mai târziu sau reîncarcă pagina.'}
      </p>
      <div className="flex justify-center">
        <LogoutButton />
      </div>
    </AuthCard>
  );
}

export default function InAsteptarePage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sm text-slate-500">Se încarcă...</p>}>
      <Continut />
    </Suspense>
  );
}