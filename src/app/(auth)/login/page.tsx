/**
 * src/app/(auth)/login/page.tsx
 */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { mesajEroare } from '@/lib/auth-errors';
import AuthCard from '@/components/auth/AuthCard';
import GoogleButton from '@/components/auth/GoogleButton';
import Footer from '@/components/layout/Footer';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Fundal corporate */}
      <div className="absolute inset-0 -z-10">
        {/* Gradient principal */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100" />

        {/* Pattern geometric subtil */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%230f172a' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        {/* Accent soft stânga-sus */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl" />
        {/* Accent soft dreapta-jos */}
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-slate-300/20 rounded-full blur-3xl" />
      </div>

      {/* Zona principală care preia tot spațiul disponibil */}
      <div className="flex-1 flex flex-col justify-center relative z-10">
        <AuthCard title="Autentificare" subtitle="Intră în portalul vendormilk.online">
          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100"
            >
              {error}
            </div>
          )}

          <GoogleButton callbackURL="/bun-venit" onError={setError} />

          <div className="relative flex py-2 items-center my-5">
            <div className="flex-grow border-t border-slate-200" />
            <span className="flex-shrink mx-3 text-xs text-slate-400 uppercase">
              sau cu email
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1"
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
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Parolă
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition disabled:opacity-50"
            >
              {loading ? 'Se procesează...' : 'Autentificare'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Nu ai încă un cont?{' '}
            <Link
              href="/inregistrare"
              className="text-blue-600 font-medium hover:underline"
            >
              Creează cont
            </Link>
          </p>
        </AuthCard>
      </div>

      {/* Footer-ul ocupă toată lățimea și stă lipit jos */}
      <div className="w-full mt-auto relative z-10">
        <Footer />
      </div>
    </div>
  );
}