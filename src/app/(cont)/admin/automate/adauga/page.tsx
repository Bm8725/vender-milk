import crypto from 'crypto';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { Card, CardHeader, PageHeader, btn, inputCls } from '@/components/dashboard/ui';

export default async function AdminAdaugaAutomatPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; key?: string; sn?: string }>;
}) {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  const params = await searchParams;
  const organizations = await db.organization.findMany({ orderBy: { name: 'asc' } });

  async function createDevice(formData: FormData) {
    'use server';
    const serialNumber = (formData.get('serialNumber') as string)?.trim().toUpperCase();
    const publicName = (formData.get('publicName') as string)?.trim();
    const firmwareVersion = (formData.get('firmwareVersion') as string)?.trim() || '1.13.0';
    const organizationId = (formData.get('organizationId') as string)?.trim() || null;
    const city = (formData.get('city') as string)?.trim() || null;
    const address = (formData.get('address') as string)?.trim() || null;
    const tankCapacityL = Number(formData.get('tankCapacityL')) || 200;
    const priceRaw = formData.get('milkPricePerLiter') as string;
    const latRaw = formData.get('latitude') as string;
    const lngRaw = formData.get('longitude') as string;
    const isPublicOnMap = formData.get('isPublicOnMap') === 'on';

    if (!serialNumber || !publicName) return;

    // Generăm cheia brută (o afișăm o singură dată) și salvăm hash-ul SHA-256 în Prisma (apiKeyHash)
    const rawApiKey = `vmlk_${crypto.randomBytes(24).toString('hex')}`;
    const apiKeyHash = crypto.createHash('sha256').update(rawApiKey).digest('hex');

    await db.device.create({
      data: {
        serialNumber,
        apiKeyHash,
        firmwareVersion,
        publicName,
        organizationId,
        city,
        address,
        tankCapacityL,
        milkPricePerLiter: priceRaw ? Number(priceRaw) : null,
        latitude: latRaw ? Number(latRaw) : null,
        longitude: lngRaw ? Number(lngRaw) : null,
        isPublicOnMap,
        status: 'OFFLINE',
      },
    });

    revalidatePath('/admin');
    revalidatePath('/admin/automate');
    redirect(`/admin/automate/adauga?created=1&sn=${encodeURIComponent(serialNumber)}&key=${encodeURIComponent(rawApiKey)}`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        <PageHeader
          back={{ href: '/admin/automate', label: 'Înapoi la automate' }}
          title="Adaugă Automat Nou (Vender)"
          subtitle="Înregistrare în rețea, alocare fermă și generare cheie API pentru firmware"
        />

        {params.created === '1' && params.key && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 space-y-3">
            <p className="text-sm font-bold text-emerald-900">
              Automatul {params.sn} a fost creat cu succes!
            </p>
            <p className="text-xs text-emerald-800">
              Copiază acum <b>Cheia API</b> de mai jos și pune-o în placa automatului. Din motive de securitate (stocăm doar hash-ul), nu va mai fi afișată ulterior:
            </p>
            <div className="rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs p-3 break-all select-all">
              {params.key}
            </div>
            <div className="pt-1">
              <Link href="/admin/automate" className="text-xs font-semibold text-emerald-900 underline">
                Vezi toate automatele →
              </Link>
            </div>
          </div>
        )}

        <Card>
          <CardHeader title="Configurație Inițială Automat" hint="Câmpurile marcate cu * sunt obligatorii" />
          <form action={createDevice} className="p-5 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Serie Automat (Serial Number) *</label>
                <input name="serialNumber" required placeholder="Ex: VMLK-00142" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nume Public Automat *</label>
                <input name="publicName" required placeholder="Ex: Dozator Piața Centrală" className={inputCls} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fermă Alocată (opțional)</label>
                <select name="organizationId" className={inputCls}>
                  <option value="">— Nealocat (Stoc Vender-MLK) —</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Versiune Firmware</label>
                <input name="firmwareVersion" defaultValue="1.13.0" className={inputCls} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Capacitate Tanc (Litri)</label>
                <input name="tankCapacityL" type="number" step="10" defaultValue={200} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Preț Lapte (RON / Litru)</label>
                <input name="milkPricePerLiter" type="number" step="0.10" placeholder="Ex: 5.50" className={inputCls} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Oraș</label>
                <input name="city" placeholder="Ex: Târgoviște" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adresă Amplasare</label>
                <input name="address" placeholder="Ex: Str. Revoluției nr. 12" className={inputCls} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitudine GPS</label>
                <input name="latitude" type="number" step="any" placeholder="Ex: 44.9254" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Longitudine GPS</label>
                <input name="longitude" type="number" step="any" placeholder="Ex: 25.4567" className={inputCls} />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" name="isPublicOnMap" defaultChecked className="h-4 w-4 rounded border-slate-300 text-blue-600" />
              Afișează automatul pe harta publică a rețelei
            </label>

            <div className="pt-2 flex justify-end gap-3">
              <Link href="/admin/automate" className={btn.secondary}>Anulează</Link>
              <button type="submit" className={btn.primary}>Creează automat și generează cheie</button>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
}
