/**
 * src/app/(cont)/admin/x2pay/page.tsx
 *
 * Setări integrare x2pay (API keys, status, webhook).
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { PageHeader, btn, inputCls } from '@/components/dashboard/ui';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { DIcon } from '@/components/dashboard/icons';

const BASE = '/admin/x2pay';

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) redirect('/login');
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user || user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}

async function saveX2PaySettings(formData: FormData) {
  'use server';
  await requireSuperAdmin();

  const apiKey = String(formData.get('apiKey') ?? '').trim();
  const webhookSecret = String(formData.get('webhookSecret') ?? '').trim();
  const baseUrl = String(formData.get('baseUrl') ?? '').trim();

  // Salvează în PlatformSetting (adaugă câmpurile în schema dacă nu există)
  await db.platformSetting.upsert({
    where: { id: 'global' },
    update: {
      // @ts-expect-error – adaugă câmpurile în schema Prisma
      x2payApiKey: apiKey || null,
      x2payWebhookSecret: webhookSecret || null,
      x2payBaseUrl: baseUrl || null,
    },
    create: {
      id: 'global',
      // @ts-expect-error
      x2payApiKey: apiKey || null,
      x2payWebhookSecret: webhookSecret || null,
      x2payBaseUrl: baseUrl || null,
    },
  });

  revalidatePath(BASE);
  redirect(`${BASE}?ok=1`);
}

export default async function X2PaySettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;

  const setting = await db.platformSetting.findUnique({ where: { id: 'global' } });
  // @ts-expect-error – câmpuri care trebuie adăugate în schema
  const apiKey = (setting as any)?.x2payApiKey ?? '';
  // @ts-expect-error
  const webhookSecret = (setting as any)?.x2payWebhookSecret ?? '';
  // @ts-expect-error
  const baseUrl = (setting as any)?.x2payBaseUrl ?? 'https://x2pay.online';

  const connected = Boolean(apiKey);

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la administrare' }}
          title="x2pay"
          subtitle="Configurare integrare plăți și split"
        />

        {sp.ok && (
          <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            Setările au fost salvate.
          </p>
        )}

        {/* Status */}
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <DIcon name="x2pay" className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">Status conexiune</p>
            <p className="text-sm text-slate-500">
              {connected ? 'API key configurat' : 'Neconfigurat'}
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
              connected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            {connected ? 'Activ' : 'Inactiv'}
          </span>
        </div>

        {/* Formular setări */}
        <form action={saveX2PaySettings} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Date de conectare</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Le găsești în dashboard-ul x2pay.online → Setări → API.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Base URL</label>
            <input
              name="baseUrl"
              defaultValue={baseUrl}
              placeholder="https://x2pay.online"
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">API Key</label>
            <input
              name="apiKey"
              type="password"
              defaultValue={apiKey}
              placeholder="x2p_live_..."
              className={inputCls}
              autoComplete="off"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Webhook Secret</label>
            <input
              name="webhookSecret"
              type="password"
              defaultValue={webhookSecret}
              placeholder="whsec_..."
              className={inputCls}
              autoComplete="off"
            />
            <p className="mt-1 text-xs text-slate-500">
              Folosit pentru verificarea semnăturii webhook-urilor de la x2pay.
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <Link
              href="https://x2pay.online"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-orange-600 hover:text-orange-700"
            >
              Deschide x2pay.online →
            </Link>
            <SubmitButton pendingText="Se salvează..." className={btn.primary}>
              Salvează setările
            </SubmitButton>
          </div>
        </form>

        {/* Info rapid */}
        <div className="rounded-2xl border border-orange-100 bg-orange-50/60 p-5 text-sm text-orange-900">
          <p className="font-medium">Ce face integrarea</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-orange-800/90">
            <li>La checkout, VendorMilk apelează x2pay pentru a crea plata</li>
            <li>Clientul plătește prin link / QR</li>
            <li>x2pay trimite webhook când plata e confirmată</li>
            <li>Split-ul către vendori se face automat din x2pay</li>
          </ul>
        </div>
      </main>
    </div>
  );
}