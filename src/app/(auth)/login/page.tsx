/**
 * src/app/(auth)/login/page.tsx
 */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { mesajEroare } from '@/lib/auth-errors';
import GoogleButton from '@/components/auth/GoogleButton';
import Footer from '@/components/layout/Footer';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) throw res.error;

      router.push('/bun-venit');
      router.refresh();
    } catch (err: any) {
      setError(mesajEroare(err, 'Email sau parolă incorectă.'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* Zona principală Split-Screen */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* === COLOANA STÂNGĂ: FORMULARUL DE AUTENTIFICARE === */}
        <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 relative bg-white">
          {/* Accent discret pe mobil */}
          <div
            aria-hidden="true"
            className="lg:hidden pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-blue-50/70 to-transparent"
          />

          <div className="relative z-10 w-full max-w-[400px] mx-auto">
            {/* Logo / Badge Brand */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100/80 mb-6">
                <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                <span className="text-xs font-semibold tracking-wide text-blue-700 uppercase">
                  vendormilk.online
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Bine ai revenit
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Autentifică-te pentru a accesa portalul de management și livrări.
              </p>
            </div>

            {/* Mesaj de eroare */}
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50/90 text-red-700 text-sm border border-red-200/80"
              >
                <svg
                  className="w-4 h-4 mt-0.5 shrink-0 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Autentificare Google */}
            <GoogleButton callbackURL="/bun-venit" onError={setError} />

            {/* Separator */}
            <div className="relative flex py-2 items-center my-6">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                sau continuă cu email
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {/* Formular Email & Parolă */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Adresă de email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nume@ferma.ro"
                  className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Parolă
                  </label>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50/50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ascunde parola' : 'Arată parola'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 transition"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-medium rounded-xl text-sm shadow-sm shadow-blue-600/25 transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 mt-2"
              >
                {loading && (
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                <span>{loading ? 'Se procesează...' : 'Autentificare'}</span>
              </button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-7">
              Nu ai încă un cont?{' '}
              <Link
                href="/inregistrare"
                className="text-blue-600 font-semibold hover:text-blue-700 hover:underline transition"
              >
                Creează cont
              </Link>
            </p>
          </div>
        </div>
        {/* === COLOANA DREAPTĂ: PANOU VIZUAL CORPORATE B2B === */}
        <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-slate-950 overflow-hidden flex-col justify-between p-12 xl:p-16 text-white">
          {/* Straturi grafice pure CSS */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* Gradient profund */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-[#0a1628] to-slate-950" />

            {/* Grid arhitectural luminos */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `
                  linear-gradient(to right, rgba(59, 130, 246, 0.35) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(59, 130, 246, 0.35) 1px, transparent 1px)
                `,
                backgroundSize: '48px 48px',
                maskImage: 'radial-gradient(ellipse 85% 80% at 60% 45%, #000 30%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(ellipse 85% 80% at 60% 45%, #000 30%, transparent 100%)',
              }}
            />

            {/* Sfere de lumină ambientale (Glows) */}
            <div className="absolute -top-24 -right-24 w-[500px] h-[500px] rounded-full bg-blue-600/20 blur-[120px]" />
            <div className="absolute bottom-12 left-12 w-[380px] h-[380px] rounded-full bg-sky-500/15 blur-[100px]" />
          </div>

          {/* Partea de sus a panoului */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center font-bold text-blue-400 shadow-inner">
                V
              </div>
              <div>
                <p className="text-sm font-semibold tracking-wide text-white">
                  VendorMilk Enterprise
                </p>
                <p className="text-xs text-slate-400">
                  Portal Parteneri & Procesatori
                </p>
              </div>
            </div>
          </div>

          {/* Centru: Card Glassmorphism cu previzualizare UI */}
          <div className="relative z-10 my-auto max-w-lg">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div>
                  <p className="text-sm font-medium text-white">
                    Monitorizare în timp real
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Flux colectare & calitate lapte
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Activ
                </span>
              </div>

              {/* Mini-statistici stilizate */}
              <div className="grid grid-cols-3 gap-3 my-5">
                <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Trasabilitate</p>
                  <p className="text-base font-semibold text-white mt-1">100%</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Parametri</p>
                  <p className="text-base font-semibold text-blue-400 mt-1">Verificați</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Raportare</p>
                  <p className="text-base font-semibold text-white mt-1">Instant</p>
                </div>
              </div>

              {/* Bară de progres decorativă */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Sincronizare loturi & avize</span>
                  <span className="text-blue-400 font-medium">Automatizat</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-blue-500 to-sky-400" />
                </div>
              </div>
            </div>

            {/* Text descriptiv sub card */}
            <div className="mt-8">
              <h2 className="text-xl xl:text-2xl font-semibold text-white leading-snug">
                Gestionare digitală completă pentru partenerii din industria lactatelor.
              </h2>
              <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                Centralizează livrările, analizele de laborator și documentele comerciale într-un singur portal securizat.
              </p>
            </div>
          </div>

          {/* Partea de jos a panoului */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-500 pt-6 border-t border-white/10">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Infrastructură securizată SSL
            </span>
            <span>vendormilk.online</span>
          </div>
        </div>
      </div>

      {/* Footer-ul ocupă toată lățimea și stă lipit jos */}
      <div className="w-full mt-auto border-t border-slate-200/80 bg-white">
        <Footer />
      </div>
    </div>
  );
}
