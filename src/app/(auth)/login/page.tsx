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
    <div className="relative min-h-screen flex flex-col">
      {/* Zona principală care preia tot spațiul disponibil */}
      <div className="flex-1 flex flex-col justify-center">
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
      <div className="w-full mt-auto">
        <Footer />
      </div>
    </div>
  );
}
