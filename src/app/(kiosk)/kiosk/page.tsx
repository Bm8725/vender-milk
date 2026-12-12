import { redirect } from 'next/navigation';
import { db } from '@/lib/db';

async function openKiosk(formData: FormData) {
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

export default async function KioskPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form action={openKiosk} className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h1 className="text-xl font-bold">Conectare Tabletă</h1>
        {error && <p className="text-xs text-red-400">Seria sau ID-ul nu există.</p>}
        <input
          name="code"
          placeholder="Serie (ex: VMLK-00142)"
          required
          className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 font-mono text-white"
        />
        <button type="submit" className="w-full rounded-xl bg-cyan-500 py-3 font-bold text-slate-950">
          Pornește
        </button>
      </form>
    </main>
  );
}
