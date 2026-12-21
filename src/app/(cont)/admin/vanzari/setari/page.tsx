/**
 * src/app/(cont)/admin/vanzari/setari/page.tsx
 * Date emitent pentru proforme: firmă, adresă, contact, bancă / IBAN / SWIFT, scadență, TVA, notă.
 * Se salvează în PlatformSetting (id "global").
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireSuperAdmin } from '@/lib/admin-guard';
import { ThemeShell, ThemeToggle } from '@/components/admin/ThemeShell';

export const metadata: Metadata = {
  title: 'Date proformă | Admin vendormilk.online',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  iban: 'IBAN-ul nu este valid. Verifică-l și încearcă din nou.',
  server: 'Nu am putut salva setările. Încearcă din nou.',
};

const cleanIban = (v: string) => v.replace(/\s+/g, '').toUpperCase();

/** Validare IBAN (ISO 13616, mod 97). Pentru RO lungimea trebuie să fie 24. */
function ibanValid(iban: string) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith('RO') && iban.length !== 24) return false;
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const digits = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}

function text(fd: FormData, key: string, max: number) {
  const v = fd.get(key);
  const s = typeof v === 'string' ? v.trim().slice(0, max) : '';
  return s || null;
}

async function saveSettings(formData: FormData) {
  'use server';
  const user = await requireSuperAdmin();

  const iban = cleanIban(String(formData.get('companyIban') ?? ''));
  if (iban && !ibanValid(iban)) redirect('/admin/vanzari/setari?eroare=iban');

  const dueRaw = parseInt(String(formData.get('proformaDueDays') ?? ''), 10);
  const proformaDueDays = Number.isFinite(dueRaw) ? Math.min(120, Math.max(0, dueRaw)) : 15;
  const vatRaw = Number(String(formData.get('vatRate') ?? '').replace(',', '.'));
  const vatRate = Number.isFinite(vatRaw) ? Math.min(100, Math.max(0, Math.round(vatRaw * 100) / 100)) : 0;

  const data = {
    companyName: text(formData, 'companyName', 120),
    companyCui: text(formData, 'companyCui', 20),
    companyReg: text(formData, 'companyReg', 30),
    companyAddress: text(formData, 'companyAddress', 200),
    companyCity: text(formData, 'companyCity', 80),
    companyCounty: text(formData, 'companyCounty', 80),
    companyEmail: text(formData, 'companyEmail', 120),
    companyPhone: text(formData, 'companyPhone', 30),
    companyBank: text(formData, 'companyBank', 80),
    companyIban: iban || null,
    companySwift: text(formData, 'companySwift', 11)?.toUpperCase() ?? null,
    proformaDueDays,
    vatRate,
    proformaNote: text(formData, 'proformaNote', 1000),
    updatedById: user.id,
  };

  try {
    await db.platformSetting.upsert({
      where: { id: 'global' },
      update: data,
      create: { id: 'global', ...data },
    });
  } catch {
    redirect('/admin/vanzari/setari?eroare=server');
  }

  revalidatePath('/admin/vanzari');
  redirect('/admin/vanzari/setari?ok=1');
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="vz-t2 mb-1.5 block text-[11px] font-semibold uppercase tracking-wider">{label}</span>
      {children}
      {hint && <span className="vz-t3 mt-1 block text-xs">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="vz-card border">
      <h2 className="vz-t2 vz-bd border-b px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider sm:px-5">
        {title}
      </h2>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">{children}</div>
    </section>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; eroare?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const s = await db.platformSetting.findUnique({ where: { id: 'global' } });
  const error = sp.eroare ? ERRORS[sp.eroare] : null;

  return (
    <ThemeShell>
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-5 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/admin/vanzari"
            className="vz-card vz-hover inline-flex h-9 items-center gap-2 border px-3.5 text-sm font-medium"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4l-6 6 6 6" />
            </svg>
            Înapoi la vânzări
          </Link>
          <ThemeToggle />
        </div>

        <div className="vz-bd mb-6 border-b pb-6">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Date proformă</h1>
          <p className="vz-t2 mt-2 text-sm">
            Datele tale ca emitent. Apar pe toate proformele, inclusiv IBAN-ul pentru plată.
          </p>
        </div>

        {sp.ok && (
          <p role="status" className="vz-pop vz-card vz-pos mb-6 border px-4 py-3 text-sm font-medium">
            Setările au fost salvate.
          </p>
        )}
        {error && (
          <p role="alert" className="vz-pop vz-card vz-neg mb-6 border px-4 py-3 text-sm font-medium">
            {error}
          </p>
        )}

        <form action={saveSettings} className="space-y-6">
          <Section title="Firmă emitentă">
            <div className="sm:col-span-2">
              <Field label="Denumire">
                <input name="companyName" maxLength={120} defaultValue={s?.companyName ?? ''} className="vz-input" />
              </Field>
            </div>
            <Field label="CUI / CIF">
              <input name="companyCui" maxLength={20} defaultValue={s?.companyCui ?? ''} placeholder="RO12345678" className="vz-input" />
            </Field>
            <Field label="Nr. Reg. Comerțului">
              <input name="companyReg" maxLength={30} defaultValue={s?.companyReg ?? ''} placeholder="J40/1234/2020" className="vz-input" />
            </Field>
          </Section>

          <Section title="Adresă și contact">
            <div className="sm:col-span-2">
              <Field label="Adresă">
                <input name="companyAddress" maxLength={200} defaultValue={s?.companyAddress ?? ''} className="vz-input" />
              </Field>
            </div>
            <Field label="Oraș">
              <input name="companyCity" maxLength={80} defaultValue={s?.companyCity ?? ''} className="vz-input" />
            </Field>
            <Field label="Județ">
              <input name="companyCounty" maxLength={80} defaultValue={s?.companyCounty ?? ''} className="vz-input" />
            </Field>
            <Field label="Email">
              <input name="companyEmail" type="email" maxLength={120} defaultValue={s?.companyEmail ?? ''} className="vz-input" />
            </Field>
            <Field label="Telefon">
              <input name="companyPhone" type="tel" maxLength={30} defaultValue={s?.companyPhone ?? ''} className="vz-input" />
            </Field>
          </Section>

          <Section title="Cont bancar">
            <div className="sm:col-span-2">
              <Field label="Banca">
                <input name="companyBank" maxLength={80} defaultValue={s?.companyBank ?? ''} placeholder="Ex: Banca Transilvania" className="vz-input" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="IBAN" hint="Se verifică automat. Spațiile se ignoră.">
                <input
                  name="companyIban"
                  maxLength={42}
                  defaultValue={s?.companyIban ?? ''}
                  placeholder="RO49 AAAA 1B31 0075 9384 0000"
                  autoComplete="off"
                  spellCheck={false}
                  className="vz-input font-mono"
                />
              </Field>
            </div>
            <Field label="SWIFT / BIC" hint="Opțional, pentru plăți din străinătate.">
              <input name="companySwift" maxLength={11} defaultValue={s?.companySwift ?? ''} placeholder="BTRLRO22" autoComplete="off" className="vz-input font-mono uppercase" />
            </Field>
          </Section>

          <Section title="Proforme">
            <Field label="Scadență (zile)">
              <input name="proformaDueDays" type="number" min={0} max={120} defaultValue={s?.proformaDueDays ?? 15} className="vz-input" />
            </Field>
            <Field label="TVA (%)" hint="0 = nu se afișează TVA pe proformă.">
              <input name="vatRate" type="number" min={0} max={100} step="0.01" defaultValue={s ? Number(s.vatRate) : 0} className="vz-input" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notă în subsol" hint="Text liber: termeni de plată, mențiuni legale etc.">
                <textarea name="proformaNote" rows={3} maxLength={1000} defaultValue={s?.proformaNote ?? ''} className="vz-input" />
              </Field>
            </div>
          </Section>

          <div className="flex justify-end">
            <button type="submit" className="vz-active h-10 px-6 text-sm font-medium">
              Salvează
            </button>
          </div>
        </form>
      </div>
    </ThemeShell>
  );
}