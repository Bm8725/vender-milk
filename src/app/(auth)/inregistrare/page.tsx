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
import AuthCard from '@/components/auth/AuthCard';
import GoogleButton from '@/components/auth/GoogleButton';

type Tip = 'fermier' | 'admin';

const TIPURI: { key: Tip; titlu: string; descriere: string }[] = [
  {
    key: 'fermier',
    titlu: 'Fermier',
    descriere: 'Închiriezi aparate de lapte, le urmărești în timp real și îți inviți angajații. Acces imediat.',
  },
  {
    key: 'admin',
    titlu: 'Administrator',
    descriere: 'Echipa vendormilk.online. Contul trebuie aprobat de un administrator existent înainte de folosire.',
  },
];

function InregistrareForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get('tip');

  const [tip, setTip] = useState<Tip | null>(initial === 'admin' || initial === 'fermier' ? initial : null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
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
      const res = await authClient.signUp.email({ email: email.trim(), password, name: name.trim() });
      if (res.error) throw res.error;

      router.push(`/bun-venit?tip=${tip}`);
      router.refresh();
    } catch (err: any) {
      setError(mesajEroare(err, 'Eroare la înregistrare.'));
      setLoading(false);
    }
  };

  /* ---------- Pasul 1: alegerea tipului de cont ---------- */
  if (!tip) {
    return (
      <AuthCard title="Creează cont" subtitle="Alege tipul de cont" wide>
        <div className="space-y-3" role="radiogroup" aria-label="Tip cont">
          {TIPURI.map((t) => (
            <button
              key={t.key}
              type="button"
              role="radio"
              aria-checked={false}
              onClick={() => setTip(t.key)}
              className="w-full text-left p-4 rounded-xl border border-slate-300 hover:border-blue-600 hover:bg-blue-50/40 transition focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <span className="block font-semibold text-slate-900">{t.titlu}</span>
              <span className="block text-sm text-slate-500 mt-1">{t.descriere}</span>
            </button>
          ))}
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          Ai deja un cont?{' '}
          <Link href="/login" className="text-blue-600 font-medium hover:underline">
            Autentifică-te
          </Link>
        </p>
      </AuthCard>
    );
  }

  /* ---------- Pasul 2: datele contului ---------- */
  const esteAdmin = tip === 'admin';

  return (
    <AuthCard
      title={esteAdmin ? 'Cont de administrator' : 'Cont de fermier'}
      subtitle="Completează datele contului"
    >
      <button
        type="button"
        onClick={() => { setTip(null); setError(null); }}
        className="text-sm text-slate-500 hover:text-slate-800 mb-4"
      >
        ← Schimbă tipul de cont
      </button>

      {esteAdmin && (
        <div className="mb-4 p-3 rounded-lg bg-amber-50 text-amber-800 text-sm border border-amber-100">
          Contul de administrator rămâne <b>în așteptare</b> până când este aprobat de un administrator existent.
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100">
          {error}
        </div>
      )}

      <GoogleButton callbackURL={`/bun-venit?tip=${tip}`} onError={setError} />

      <div className="relative flex py-2 items-center my-5">
        <div className="flex-grow border-t border-slate-200" />
        <span className="flex-shrink mx-3 text-xs text-slate-400 uppercase">sau cu email</span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">Nume complet</label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Ion Popescu"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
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
          <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Parolă</label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minim 8 caractere"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label htmlFor="confirm" className="block text-sm font-medium text-slate-700 mb-1">Confirmă parola</label>
          <input
            id="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition disabled:opacity-50"
        >
          {loading ? 'Se procesează...' : 'Creează cont'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500 mt-6">
        Ai deja un cont?{' '}
        <Link href="/login" className="text-blue-600 font-medium hover:underline">
          Autentifică-te
        </Link>
      </p>
    </AuthCard>
  );
}

export default function InregistrarePage() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Fundal corporate */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%230f172a' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-slate-300/20 rounded-full blur-3xl" />
      </div>

      <div className="flex-1 flex flex-col justify-center relative z-10">
        <Suspense fallback={null}>
          <InregistrareForm />
        </Suspense>
      </div>
    </div>
  );
}