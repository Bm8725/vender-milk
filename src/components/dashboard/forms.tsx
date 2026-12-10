/**
 * src/components/dashboard/forms.tsx
 * Formulare cu răspuns (mesaj de succes / eroare): setările automatului, creare automat, cheie API.
 */
'use client';

import { useActionState, useState } from 'react';
import { createDevice, rotateDeviceKey, updateDeviceSettings, type FormState } from '@/modules/dashboard/actions';
import SubmitButton from './SubmitButton';
import { DIcon } from './icons';
import { btn, Field, inputCls } from './ui';

const initial: FormState = { ok: false };

function Notice({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{state.error}</p>;
  if (state.ok && state.message && !state.apiKey) return <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{state.message}</p>;
  return null;
}

function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* ignorat */ }
      }}
      className={btn.small}
    >
      <DIcon name={done ? 'check' : 'copy'} className="h-3.5 w-3.5" />
      {done ? 'Copiat' : 'Copiază'}
    </button>
  );
}

/** Cheia API se arată o singură dată. */
export function KeyReveal({ apiKey, serial, note }: { apiKey: string; serial?: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-900">Salvează cheia API acum{serial ? ` pentru ${serial}` : ''}</p>
      <p className="mt-0.5 text-xs text-amber-800">{note ?? 'Nu o vei mai putea vedea după ce închizi această pagină.'}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-900 ring-1 ring-amber-200">{apiKey}</code>
        <CopyButton value={apiKey} />
      </div>
      <p className="mt-3 text-xs text-amber-800">
        Automatul trimite datele la <code className="rounded bg-white px-1 py-0.5 font-mono">POST /api/iot/ingest</code> cu antetul{' '}
        <code className="rounded bg-white px-1 py-0.5 font-mono">Authorization: Bearer &lt;cheia&gt;</code>.
      </p>
    </div>
  );
}

export function DeviceSettingsForm({
  deviceId, defaults,
}: { deviceId: string; defaults: { publicName: string; city: string | null; address: string | null; milkPricePerLiter: number | null; isPublicOnMap: boolean } }) {
  const [state, action] = useActionState(updateDeviceSettings, initial);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="deviceId" value={deviceId} />
      <Field label="Nume afișat">
        <input name="publicName" defaultValue={defaults.publicName} required maxLength={80} className={inputCls} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Localitate"><input name="city" defaultValue={defaults.city ?? ''} maxLength={60} className={inputCls} /></Field>
        <Field label="Preț pe litru (lei)">
          <input name="milkPricePerLiter" defaultValue={defaults.milkPricePerLiter ?? ''} inputMode="decimal" placeholder="ex: 5,50" className={inputCls} />
        </Field>
      </div>
      <Field label="Adresă"><input name="address" defaultValue={defaults.address ?? ''} maxLength={120} className={inputCls} /></Field>
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
        <input type="checkbox" name="isPublicOnMap" defaultChecked={defaults.isPublicOnMap} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
        <span>
          <span className="block text-sm font-medium text-slate-800">Apare pe harta publică</span>
          <span className="block text-xs text-slate-500">Clienții văd automatul, prețul pe litru și starea lui.</span>
        </span>
      </label>
      <Notice state={state} />
      <SubmitButton className={btn.primary}>Salvează setările</SubmitButton>
    </form>
  );
}

export function CreateDeviceForm({ organizations }: { organizations: { id: string; name: string }[] }) {
  const [state, action] = useActionState(createDevice, initial);
  const [dismissed, setDismissed] = useState<string | null>(null);

  if (state.ok && state.apiKey && dismissed !== state.apiKey) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">{state.message}</p>
        <KeyReveal apiKey={state.apiKey} serial={state.serial} />
        <button type="button" onClick={() => setDismissed(state.apiKey!)} className={btn.secondary}>Adaugă alt automat</button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Număr de serie" hint="Ex: VMLK-00142">
          <input name="serialNumber" required maxLength={40} placeholder="VMLK-00142" className={inputCls} />
        </Field>
        <Field label="Nume afișat">
          <input name="publicName" required maxLength={80} placeholder="Dozator Piața Centrală" className={inputCls} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fermă">
          <select name="organizationId" defaultValue="" className={inputCls}>
            <option value="">Nealocat</option>
            {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <Field label="Localitate"><input name="city" maxLength={60} className={inputCls} /></Field>
        <Field label="Preț pe litru (lei)"><input name="milkPricePerLiter" inputMode="decimal" placeholder="5,50" className={inputCls} /></Field>
      </div>
      <Notice state={state} />
      <SubmitButton pendingText="Se creează..." className={btn.primary}>
        <DIcon name="plus" className="h-4 w-4" /> Creează automatul
      </SubmitButton>
    </form>
  );
}

export function RotateKeyPanel({ deviceId }: { deviceId: string }) {
  const [state, action] = useActionState(rotateDeviceKey, initial);
  return (
    <div className="space-y-3">
      <form action={action}>
        <input type="hidden" name="deviceId" value={deviceId} />
        <SubmitButton pendingText="Se generează..." className={btn.danger}>
          <DIcon name="key" className="h-4 w-4" /> Generează o cheie nouă
        </SubmitButton>
      </form>
      <p className="text-xs text-slate-500">Cheia veche nu va mai funcționa. Actualizează firmware-ul automatului cu cea nouă.</p>
      <Notice state={state} />
      {state.ok && state.apiKey && <KeyReveal apiKey={state.apiKey} serial={state.serial} />}
    </div>
  );
}