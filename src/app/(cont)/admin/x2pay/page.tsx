/**
 * src/app/(cont)/admin/x2pay/page.tsx
 *
 * x2pay integration settings – clean orange UI.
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

  await db.platformSetting.upsert({
    where: { id: 'global' },
    update: {
      x2payApiKey: apiKey || null,
      x2payWebhookSecret: webhookSecret || null,
      x2payBaseUrl: baseUrl || null,
    },
    create: {
      id: 'global',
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

  const apiKey = setting?.x2payApiKey ?? '';
  const webhookSecret = setting?.x2payWebhookSecret ?? '';
  const baseUrl = setting?.x2payBaseUrl ?? 'https://x2pay.online';

  const connected = Boolean(apiKey);

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50/70 to-slate-50">
      <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          back={{ href: '/admin', label: 'Back to admin' }}
          title="x2pay"
          subtitle="Connect payments, splits and QR checkout"
        />

        {sp.ok && (
          <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-sm">
            Settings saved.
          </p>
        )}

        {/* Status card */}
        <div className="flex flex-col gap-4 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-inner">
            <DIcon name="x2pay" className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">Connection status</p>
            <p className="text-sm text-slate-500">
              {connected ? 'API key is configured' : 'Not connected yet'}
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
              connected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            {connected ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          {/* Form */}
          <form action={saveX2PaySettings} className="space-y-5 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">API credentials</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Find these in your x2pay.online dashboard under Settings → API.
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
              <p className="mt-1 text-xs text-slate-500">Used to verify webhook signatures.</p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Link
                href="https://x2pay.online"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-orange-600 hover:text-orange-700"
              >
                Open x2pay.online →
              </Link>
              <SubmitButton pendingText="Saving..." className={`${btn.primary} bg-gradient-to-r from-orange-500 to-red-600`}>
                Save settings
              </SubmitButton>
            </div>
          </form>

          {/* QR example + info */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-orange-100 bg-white p-5 text-center shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">Example QR</p>
              <div className="mx-auto mt-4 flex h-40 w-40 items-center justify-center rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50">
                <div className="text-center">
                  <div className="mx-auto h-16 w-16 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 opacity-80" />
                  <p className="mt-2 text-[11px] text-slate-500">QR will appear here</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Customers scan to pay via x2pay Smart Checkout.
              </p>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5 text-sm text-orange-900">
              <p className="font-medium">How it works</p>
              <ul className="mt-2 space-y-1.5 text-orange-800/90">
                <li>• Checkout calls x2pay to create a payment</li>
                <li>• Customer pays with link or QR</li>
                <li>• x2pay sends a webhook on success</li>
                <li>• Split is handled automatically</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}