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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* === STÂNGA: FORMULAR SAAS CURAT === */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-14 lg:px-16">
        <div className="w-full max-w-[380px] mx-auto">
          {/* Brand Logo */}
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-600/25">
              V
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              vendormilk<span className="text-blue-600">.online</span>
            </span>
          </div>

          {/* Titlu & Subtitlu */}
          <div className="mb-7">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              Intră în cont
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Bine ai revenit! Introdu datele pentru a accesa portalul.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100 flex items-center gap-2.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <GoogleButton callbackURL="/bun-venit" onError={setError} />

          <div className="relative flex py-2 items-center my-6">
            <div className="flex-grow border-t border-slate-200" />
            <span className="flex-shrink mx-3 text-xs font-medium text-slate-400">
              sau cu adresa de email
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nume@ferma.ro"
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Parolă
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 pr-10 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ascunde parola' : 'Arată parola'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-blue-600 transition"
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
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold rounded-xl text-sm shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Se procesează...' : 'Autentificare'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-7">
            Nu ai încă un cont?{' '}
            <Link
              href="/inregistrare"
              className="text-blue-600 font-semibold hover:underline"
            >
              Creează cont
            </Link>
          </p>
        </div>
      </div>

      {/* === DREAPTA: ILUSTRAȚIE UI SAAS PE ALBASTRU & ALB === */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 overflow-hidden items-center justify-center p-12">
        {/* Forme geometrice albe & albastre pe fundal (stil Dribbble SaaS) */}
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

        {/* Compoziție centrală cu carduri albe plutitoare */}
        <div className="relative z-10 w-full max-w-md">
          {/* Card Principal Alb (Previzualizare Portal Lapte) */}
          <div className="bg-white rounded-3xl p-6 shadow-2xl shadow-blue-950/30 border border-white/80">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  {/* Iconiță picătură / flux */}
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.25c-3.5 4.2-6 7.4-6 10.5a6 6 0 1012 0c0-3.1-2.5-6.3-6-10.5z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Colectare Zilnică</p>
                  <p className="text-xs text-slate-400">Centralizare ferme partenere</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-600">
                +14.8%
              </span>
            </div>

            {/* Grafic minimalist albastru pe alb */}
            <div className="my-5">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <span className="text-2xl font-bold text-slate-900">48.250 L</span>
                  <span className="text-xs text-slate-400 ml-2">volum recepționat</span>
                </div>
                <span className="text-xs font-medium text-blue-600">Calitate A+</span>
              </div>

              {/* Bare grafice stilizate */}
              <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                <div className="bg-blue-100 rounded-lg h-10" />
                <div className="bg-blue-200 rounded-lg h-14" />
                <div className="bg-blue-300 rounded-lg h-12" />
                <div className="bg-blue-400 rounded-lg h-20" />
                <div className="bg-blue-500 rounded-lg h-16" />
                <div className="bg-blue-600 rounded-lg h-24 shadow-sm shadow-blue-600/30" />
                <div className="bg-sky-400 rounded-lg h-18" />
              </div>
            </div>

            {/* Rânduri status curate */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Analize grăsime & proteină</span>
                <span className="font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  Validate
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Avize & facturare electronică</span>
                <span className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Sincronizate
                </span>
              </div>
            </div>
          </div>

          {/* Card Secundar Plutitor (jos-dreapta) */}
          <div className="mt-4 ml-auto w-72 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl shadow-blue-950/25 border border-white flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Lot #409 recepționat</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Temperatură optimă: <span className="font-semibold text-blue-600">3.8°C</span>
              </p>
            </div>
          </div>

          {/* Text simplu dedesubt */}
          <div className="mt-8 text-center text-white">
            <h2 className="text-xl font-bold tracking-tight">
              Tot fluxul tău de colectare într-un singur loc
            </h2>
            <p className="text-sm text-blue-100/85 mt-1.5 leading-relaxed">
              Urmărește livrările, parametrii de calitate și documentele în timp real.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
