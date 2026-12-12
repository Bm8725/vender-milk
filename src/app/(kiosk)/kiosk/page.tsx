import { redirect } from 'next/navigation';
import { db } from '@/lib/db';

async function openKiosk(formData: FormData) {
  'use server';
  const code = String(formData.get('code') ?? '').trim();
  if (!code) redirect('/kiosk?error=1');

  // Verificăm dacă este UUID valid sau serie scurtă (ca să nu dea eroare PostgreSQL)
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code);

  const device = await db.device.findFirst({
    where: isUuid
      ? { id: code }
      : { serialNumber: { equals: code, mode: 'insensitive' } },
    select: { id: true },
  });

  if (!device) redirect('/kiosk?error=1');
  redirect(`/kiosk/${device.id}`);
}

export default async function KioskPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#060B14] p-4 text-white">
      <form
        action={openKiosk}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
      >
        <h1 className="text-xl font-bold">Conectare Tabletă</h1>
        <p className="text-xs text-slate-400">
          Introdu seria aparatului (ex: VMLK-00142)
        </p>

        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
            Seria sau ID-ul nu a fost găsit în baza de date.
          </p>
        )}

        <input
          name="code"
          type="text"
          placeholder="VMLK-00142"
          required
          autoFocus
          className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 font-mono text-white focus:border-cyan-400 focus:outline-none"
        />

        <button
          type="submit"
          className="w-full rounded-xl bg-cyan-500 py-3 font-bold text-slate-950 transition hover:bg-cyan-400"
        >
          Pornește
        </button>
      </form>
    </main>
  );
}
