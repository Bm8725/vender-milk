/**
 * src/app/(auth)/inregistrare/page.tsx
 * Pasul 1: alegi tipul de cont (Fermier / Administrator). Pasul 2: datele contului.
 */
'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { mesajEroare } from '@/lib/auth-errors';
import GoogleButton from '@/components/auth/GoogleButton';

type Tip = 'fermier' | 'admin';

const TIPURI: { key: Tip; titlu: string; descriere: string }[] = [
  {
    key: 'fermier',
    titlu: 'Fermier',
    descriere:
      'Închiriezi aparate de lapte, le urmărești în timp real și îți inviți angajații. Acces imediat.',
  },
  {
    key: 'admin',
    titlu: 'Administrator',
    descriere:
      'Echipa vendormilk.online. Contul trebuie aprobat de un administrator existent înainte de folosire.',
  },
];

function InregistrareForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get('tip');

  const [tip, setTip] = useState<Tip | null>(
    initial === 'admin' || initial === 'fermier' ? initial : null
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tip) return;
    setError(null);

    if (password !== confirm) {
      setError('Parolele nu coincid.');
      return;
    }

    setLoading(true);
    try {
      const res = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
      });
      if (res.error) throw res.error;

      router.push(`/bun-venit?tip=${tip}`);
      router.refresh();
    } catch (err: any) {
      setError(mesajEroare(err, 'Eroare la înregistrare.'));
      setLoading(false);
    }
  };

  const esteAdmin = tip === 'admin';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* === STÂNGA: FORMULAR ÎNREGISTRARE ÎN 2 PAȘI === */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-14 lg:px-16">
        <div className="w-full max-w-[400px] mx-auto">
          {/* Brand Logo */}
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-600/25">
              V
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              vendormilk<span className="text-blue-600">.online</span>
            </span>
          </div>

          {/* PASUL 1: ALEGEREA TIPULUI DE CONT */}
          {!tip ? (
            <>
              <div className="mb-7">
                <span className="inline-block text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mb-3">
                  Pasul 1 din 2
                </span>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
                  Creează cont
                </h1>
                <p className="text-sm text-slate-500 mt-1.5">
                  Alege tipul de cont potrivit activității tale.
                </p>
              </div>

              <div className="space-y-3.5" role="radiogroup" aria-label="Tip cont">
                {TIPURI.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="radio"
                    aria-checked={false}
                    onClick={() => setTip(t.key)}
                    className="group w-full text-left p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:bg-blue-50/40 transition-all focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                          {t.key === 'fermier' ? (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.25c-3.5 4.2-6 7.4-6 10.5a6 6 0 1012 0c0-3.1-2.5-6.3-6-10.5z" />
                            </svg>
                          ) : (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          )}
                        </div>
                        <span className="font-bold text-slate-900 text-base">
                          {t.titlu}
                        </span>
                      </div>
                      <svg
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-2.5 leading-relaxed">
                      {t.descriere}
                    </p>
                  </button>
                ))}
              </div>

              <p className="text-center text-sm text-slate-500 mt-8">
                Ai deja un cont?{' '}
                <Link href="/login" className="text-blue-600 font-semibold hover:underline">
                  Autentifică-te
                </Link>
              </p>
            </>
          ) : (
            /* PASUL 2: DATELE CONTULUI */
            <>
              <div className="mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setTip(null);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 transition mb-3"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  Schimbă tipul de cont
                </button>

                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
                  {esteAdmin ? 'Cont de administrator' : 'Cont de fermier'}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Completează datele pentru a finaliza înregistrarea.
                </p>
              </div>

              {esteAdmin && (
                <div className="mb-4 p-3.5 rounded-xl bg-amber-50 text-amber-800 text-xs sm:text-sm border border-amber-200/80">
                  Contul de administrator rămâne <b>în așteptare</b> până când este aprobat de un administrator existent.
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3.5 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100 flex items-center gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <GoogleButton callbackURL={`/bun-venit?tip=${tip}`} onError={setError} />

              <div className="relative flex py-2 items-center my-5">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-xs font-medium text-slate-400">
                  sau cu adresa de email
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
                    Nume complet
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Ion Popescu"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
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
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                    Parolă
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minim 8 caractere"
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

                <div>
                  <label htmlFor="confirm" className="block text-sm font-medium text-slate-700 mb-1">
                    Confirmă parola
                  </label>
                  <input
                    id="confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repetă parola"
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold rounded-xl text-sm shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 mt-2"
                >
                  {loading ? 'Se procesează...' : 'Creează cont'}
                </button>
              </form>

              <p className="text-center text-sm text-slate-500 mt-6">
                Ai deja un cont?{' '}
                <Link href="/login" className="text-blue-600 font-semibold hover:underline">
                  Autentifică-te
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
      {/* === DREAPTA: ILUSTRAȚIE UI SAAS PE ALBASTRU & ALB === */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 overflow-hidden items-center justify-center p-12">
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
          {/* Card Principal Alb (Monitorizare Aparate & Echipă) */}
          <div className="bg-white rounded-3xl p-6 shadow-2xl shadow-blue-950/30 border border-white/80">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.25c-3.5 4.2-6 7.4-6 10.5a6 6 0 1012 0c0-3.1-2.5-6.3-6-10.5z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Flotă Aparate Lapte</p>
                  <p className="text-xs text-slate-400">Monitorizare și telemetrie live</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600">
                100% Online
              </span>
            </div>

            {/* Rânduri aparate active */}
            <div className="my-5 space-y-3">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Automat #01 — Piața Centrală</p>
                    <p className="text-[11px] text-slate-400">Stoc: 185 L • Temp: 3.6°C</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-600">Activ</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Automat #02 — Cartier Nord</p>
                    <p className="text-[11px] text-slate-400">Stoc: 140 L • Temp: 3.9°C</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-600">Activ</span>
              </div>
            </div>

            {/* Echipă & permisiuni */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs">
              <span className="text-slate-500">Gestionare angajați & roluri</span>
              <span className="font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                Acces imediat
              </span>
            </div>
          </div>

          {/* Card Secundar Plutitor */}
          <div className="mt-4 ml-auto w-72 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl shadow-blue-950/25 border border-white flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Echipă conectată</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Inviți angajații direct din contul de fermier
              </p>
            </div>
          </div>

          {/* Text simplu dedesubt */}
          <div className="mt-8 text-center text-white">
            <h2 className="text-xl font-bold tracking-tight">
              Control complet asupra aparatelor tale de lapte
            </h2>
            <p className="text-sm text-blue-100/85 mt-1.5 leading-relaxed">
              Monitorizezi stocurile, temperatura și echipa de oriunde, în timp real.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InregistrarePage() {
  return (
    <Suspense fallback={null}>
      <InregistrareForm />
    </Suspense>
  );
}
