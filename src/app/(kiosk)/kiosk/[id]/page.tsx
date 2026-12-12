/**
 * ============================================================================
 * @file        src/app/(kiosk)/kiosk/page.tsx
 * @project     Vendor Milk Portal (www.vendormilk.online)
 * @description Ecran de pornire Kiosk: introducere rapidă Serie (SN) sau ID aparat.
 * @copyright   © 2026 Vendor Milk Ltd. (BM). Toate drepturile rezervate.
 * ============================================================================
 */
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';

interface SetupPageProps {
  searchParams: Promise<{ error?: string }>;
}

async function openKioskDevice(formData: FormData) {
  'use server';

  const code = String(formData.get('code') ?? '').trim();
  if (!code) redirect('/kiosk?error=1');

  const device = await db.device.findFirst({
    where: {
      OR: [
        { id: code },
        { serialNumber: { equals: code, mode: 'insensitive' } },
      ],
    },
    select: { id: true },
  });

  if (!device) redirect('/kiosk?error=1');

  redirect(`/kiosk/${device.id}`);
}

export default async function KioskStartPage({ searchParams }: SetupPageProps) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#060B14] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/90 p-8 shadow-2xl">
        <span className="inline-block rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          Vendor Milk • Mod Tabletă
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
          Conectare Automat
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Introdu seria aparatului (ex: <span className="font-mono text-slate-200">VMLK-00142</span>) pentru a afișa ecranul.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
            Aparatul nu a fost găsit. Verifică seria și încearcă din nou.
          </div>
        )}

        <form action={openKioskDevice} className="mt-6 space-y-4">
          <input
            name="code"
            type="text"
            required
            autoFocus
            autoComplete="off"
            placeholder="VMLK-00142"
            className="w-full rounded-2xl border border-white/15 bg-black/50 px-4 py-4 text-center font-mono text-xl uppercase tracking-widest text-white placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
          />

          <button
            type="submit"
            className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 py-4 text-base font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            Pornește Ecranul
          </button>
        </form>
      </div>
    </main>
  );
}
