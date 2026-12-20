/**
 * src/app/(auth)/in-asteptare/page.tsx
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getAppUser } from '@/lib/session';
import LogoutButton from '@/components/auth/LogoutButton';

async function Continut() {
  const user = await getAppUser();
  if (!user) redirect('/login');
  if (user.approvalStatus === 'APPROVED') redirect('/bun-venit');

  const respins = user.approvalStatus === 'REJECTED';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* === STÂNGA: STATUS CERERE & ACȚIUNI === */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-14 lg:px-16">
        <div className="w-full max-w-[400px] mx-auto">
          {/* Brand Logo */}
          <div className="flex items-center gap-2.5 mb-10">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-600/25">
              V
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              vendormilk<span className="text-blue-600">.online</span>
            </span>
          </div>

          {/* Iconiță centrală animată */}
          <div className="mb-6">
            {respins ? (
              <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            ) : (
              <div className="relative w-14 h-14 flex items-center justify-center">
                {/* Inele animate cu ping subtil */}
                <span className="absolute inset-0 rounded-2xl bg-blue-500/20 animate-ping" style={{ animationDuration: '2.5s' }} />
                <div className="relative w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                  <svg className="w-7 h-7 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            )}
          </div>

          {/* Titlu & Email */}
          <div className="mb-5">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-3 ${
                respins
                  ? 'bg-red-50 text-red-600'
                  : 'bg-amber-50 text-amber-700 border border-amber-200/60'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  respins ? 'bg-red-600' : 'bg-amber-500 animate-pulse'
                }`}
              />
              {respins ? 'Acces neaprobat' : 'Verificare în curs'}
            </span>

            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              {respins ? 'Cerere respinsă' : 'Cont în așteptare'}
            </h1>
            <p className="text-xs font-medium text-slate-400 mt-1 break-all">
              {user.email}
            </p>
          </div>

          {/* Mesaj explicativ */}
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {respins
              ? 'Cererea ta de cont de administrator a fost respinsă. Dacă crezi că e o greșeală, contactează echipa Vender-MLK.'
              : 'Cererea ta de cont de administrator a fost trimisă. Vei avea acces după ce un administrator o aprobă. Revino mai târziu sau reîncarcă pagina.'}
          </p>

          {/* Mini-Stepper vizual de progres (doar când e în așteptare) */}
          {!respins && (
            <div className="mb-7 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-3 text-xs">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="font-medium text-slate-800">Cont înregistrat</span>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="relative w-5 h-5 rounded-full bg-amber-100 border border-amber-400 flex items-center justify-center shrink-0">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                </span>
                <span className="font-semibold text-slate-900">Aprobare administrator Vender-MLK</span>
              </div>

              <div className="flex items-center gap-3 text-xs opacity-45">
                <span className="w-5 h-5 rounded-full border border-slate-300 bg-white shrink-0" />
                <span className="text-slate-600">Activare acces complet</span>
              </div>
            </div>
          )}

          {/* Buton Deconectare */}
          <div className="pt-2">
            <LogoutButton />
          </div>
        </div>
      </div>

      {/* === DREAPTA: ILUSTRAȚIE ANIMATĂ DE VERIFICARE SECURITATE === */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 overflow-hidden items-center justify-center p-12">
        {/* Forme geometrice & grid subtil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-[480px] h-[480px] rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-[520px] h-[520px] rounded-full bg-sky-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1.5px, transparent 1.5px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Compoziție animată centrală */}
        <div className="relative z-10 w-full max-w-md flex flex-col items-center">
          {/* Radar vizual cu inele rotative */}
          <div className="relative w-56 h-56 flex items-center justify-center mb-8">
            <div
              className="absolute inset-0 rounded-full border border-dashed border-white/25 animate-spin"
              style={{ animationDuration: '24s' }}
            />
            <div
              className="absolute inset-6 rounded-full border border-white/20 animate-spin"
              style={{ animationDuration: '16s', animationDirection: 'reverse' }}
            />
            <div className="absolute inset-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 animate-pulse" />

            {/* Scut central alb */}
            <div className="relative w-20 h-20 rounded-3xl bg-white text-blue-600 shadow-2xl shadow-blue-950/40 flex items-center justify-center">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          </div>

          {/* Card alb informativ */}
          <div className="w-full bg-white rounded-3xl p-5 shadow-2xl shadow-blue-950/30 border border-white/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Control Acces Administrativ</p>
                  <p className="text-[11px] text-slate-500">Validare manuală pentru siguranța rețelei</p>
                </div>
              </div>
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600" />
              </span>
            </div>
          </div>

          {/* Text dedesubt */}
          <div className="mt-7 text-center text-white">
            <h2 className="text-xl font-bold tracking-tight">
              Securitate la nivel de platformă
            </h2>
            <p className="text-sm text-blue-100/85 mt-1.5 leading-relaxed">
              Fiecare cont de administrator este verificat individual înainte de activare.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InAsteptarePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
            <span className="h-4 w-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
            <span>Se verifică statusul contului...</span>
          </div>
        </div>
      }
    >
      <Continut />
    </Suspense>
  );
}
