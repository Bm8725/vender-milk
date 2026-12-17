'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createDevice } from '@/app/(cont)/admin/automate/adauga/actions';
import { STEP_FIELDS, normalize, validateDevice, type DeviceInput, type Errors } from '@/lib/device-validation';

type Org = { id: string; name: string; isSuspended: boolean };
type Result = { id: string; serialNumber: string; claimCode: string; expiresAt: string };

const STEPS = ['Identificare', 'Configurare', 'Locație', 'Verificare'] as const;

const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15';
const inputErrCls = 'border-red-400 focus:border-red-500 focus:ring-red-500/15';
const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Field({
  label, error, hint, required, className = '', children,
}: { label: string; error?: string; hint?: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export default function AddDeviceWizard({ organizations, suggestedSerial }: { organizations: Org[]; suggestedSerial: string }) {
  const router = useRouter();
  const initial: DeviceInput = {
    serialNumber: suggestedSerial,
    publicName: '',
    firmwareVersion: '1.13.0',
    vivaTerminalId: '',
    organizationId: '',
    tankCapacityL: '200',
    milkPricePerLiter: '',
    city: '',
    address: '',
    latitude: '',
    longitude: '',
    isPublicOnMap: true,
  };

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [v, setV] = useState<DeviceInput>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [shake, setShake] = useState(0);
  const [pending, startTransition] = useTransition();
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');

  // Codul de activare trăiește doar în memorie
  const [result, setResult] = useState<Result | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof DeviceInput>(k: K, val: DeviceInput[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  useEffect(() => {
    if (!result || saved) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [result, saved]);

  function go(to: number) {
    setDir(to > step ? 'fwd' : 'back');
    setStep(to);
    setFormError('');
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function validateStep(s: number) {
    const all = validateDevice(v);
    const mine: Errors = {};
    for (const k of STEP_FIELDS[s]) if (all[k]) mine[k] = all[k];
    setErrors((p) => ({ ...p, ...mine }));
    if (Object.keys(mine).length > 0) {
      setShake((n) => n + 1);
      return false;
    }
    return true;
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (step < 3) {
      if (validateStep(step)) go(step + 1);
      return;
    }
    const all = validateDevice(v);
    if (Object.keys(all).length > 0) {
      setErrors(all);
      const first = STEP_FIELDS.findIndex((fs) => fs.some((k) => all[k]));
      setShake((n) => n + 1);
      setFormError('Unele câmpuri trebuie corectate.');
      if (first >= 0) go(first);
      return;
    }
    setFormError('');
    startTransition(async () => {
      const res = await createDevice(v);
      if (res.ok) {
        setResult({ id: res.id, serialNumber: res.serialNumber, claimCode: res.claimCode, expiresAt: res.expiresAt });
        topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      setFormError(res.error);
      if (res.errors) {
        setErrors(res.errors);
        const first = STEP_FIELDS.findIndex((fs) => fs.some((k) => res.errors?.[k]));
        if (first >= 0) go(first);
      }
      setShake((n) => n + 1);
    });
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setGeoMsg('Browserul nu suportă localizarea.');
      return;
    }
    setGeoBusy(true);
    setGeoMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set('latitude', pos.coords.latitude.toFixed(6));
        set('longitude', pos.coords.longitude.toFixed(6));
        setGeoMsg(`Locație completată (precizie ~${Math.round(pos.coords.accuracy)} m).`);
        setGeoBusy(false);
      },
      () => {
        setGeoMsg('Nu am putut obține locația. Verifică permisiunea din browser.');
        setGeoBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function copyCode() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.claimCode);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.claimCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function reset() {
    setV({ ...initial, serialNumber: '' });
    setErrors({});
    setResult(null);
    setRevealed(false);
    setSaved(false);
    setStep(0);
    setDir('fwd');
  }

  const err = (k: keyof DeviceInput) => errors[k];
  const cls = (k: keyof DeviceInput) => `${inputCls} ${errors[k] ? inputErrCls : ''}`;
  const n = normalize(v);
  const orgName = organizations.find((o) => o.id === v.organizationId)?.name;

  /* ================= Ecranul codului de activare ================= */
  if (result) {
    const code = result.claimCode;
    const shown = revealed ? code : `${code.slice(0, 4)}${'•'.repeat(code.length - 4)}`;
    const expires = new Date(result.expiresAt).toLocaleDateString('ro-RO', { timeZone: 'Europe/Bucharest' });
    return (
      <div ref={topRef} className="wz-pop overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
        <WizardStyles />
        <div className="flex items-center gap-4 border-b border-emerald-100 bg-emerald-50 px-5 py-5 sm:px-8">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 13l4 4L19 7" className="wz-check" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold text-emerald-900">Automat creat</p>
            <p className="truncate font-mono text-sm text-emerald-800">{result.serialNumber}</p>
          </div>
        </div>

        <div className="space-y-5 px-5 py-6 sm:px-8">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Codul de activare se afișează o singură dată.</p>
            <p className="mt-0.5 text-amber-800">
              Pune-l pe eticheta automatului sau în placă. Placa îl schimbă pe cheia API la prima conectare. Funcționează o singură dată și expiră pe {expires}.
            </p>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Cod de activare</p>
            <div className="break-all rounded-xl bg-slate-900 p-4 text-center font-mono text-lg tracking-widest text-emerald-300 select-all">
              {shown}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRevealed((r) => !r)}
                className={`rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${press}`}
              >
                {revealed ? 'Ascunde' : 'Afișează'}
              </button>
              <button
                type="button"
                onClick={copyCode}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${copied ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-slate-800'} ${press}`}
              >
                {copied ? 'Copiat ✓' : 'Copiază codul'}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm text-slate-700 has-[:checked]:border-emerald-300 has-[:checked]:bg-emerald-50">
            <input
              type="checkbox"
              checked={saved}
              onChange={(e) => setSaved(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <span>Am copiat codul și l-am pus pe automat.</span>
          </label>

          <p className="text-xs text-slate-500">
            Dacă îl pierzi, generezi unul nou din pagina automatului, la „Provisionare”.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={!saved}
              onClick={reset}
              className={`rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 ${press}`}
            >
              Adaugă încă unul
            </button>
            <button
              type="button"
              disabled={!saved}
              onClick={() => router.push(`/cont/automate/${result.id}`)}
              className={`rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 ${press}`}
            >
              Deschide automatul
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= Wizard ================= */
  const animCls = dir === 'fwd' ? 'wz-in-fwd' : 'wz-in-back';

  return (
    <div ref={topRef} className="scroll-mt-4">
      <WizardStyles />

      <nav aria-label="Pași" className="mb-5">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
            Pasul {step + 1} din {STEPS.length}
          </span>
          <span className="font-semibold text-slate-900">{STEPS[step]}</span>
        </div>
        <div className="relative h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-blue-600 transition-[width] duration-500 ease-out"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-2">
          {STEPS.map((label, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => i < step && go(i)}
                  aria-current={active ? 'step' : undefined}
                  className={`flex w-full flex-col items-center gap-1 rounded-lg py-1 text-[11px] font-medium transition ${
                    active ? 'text-blue-700' : done ? 'text-slate-700 hover:text-blue-700' : 'text-slate-400'
                  } ${i > step ? 'cursor-default' : ''}`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors duration-300 ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : done
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-300 bg-white text-slate-400'
                    }`}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span className="hidden sm:block">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        onSubmit={onSubmit}
        noValidate
        autoComplete="off"
        className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${shake ? 'wz-shake' : ''}`}
        key={`f-${shake}`}
      >
        <div key={step} className={`px-5 py-6 sm:px-8 sm:py-7 ${animCls}`}>
          {step === 0 && (
            <div className="space-y-5">
              <Heading title="Identificare" text="Datele cu care automatul apare în sistem." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Serie automat" required error={err('serialNumber')} hint="Sugerată automat, o poți schimba.">
                  <input
                    value={v.serialNumber}
                    onChange={(e) => set('serialNumber', e.target.value.toUpperCase())}
                    maxLength={32}
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="VMLK-00142"
                    className={`${cls('serialNumber')} font-mono`}
                  />
                </Field>
                <Field label="Versiune firmware" error={err('firmwareVersion')}>
                  <input
                    value={v.firmwareVersion}
                    onChange={(e) => set('firmwareVersion', e.target.value)}
                    maxLength={30}
                    placeholder="1.13.0"
                    className={`${cls('firmwareVersion')} font-mono`}
                  />
                </Field>
              </div>
              <Field label="Nume public" required error={err('publicName')} hint="Așa îl văd clienții pe hartă.">
                <input
                  value={v.publicName}
                  onChange={(e) => set('publicName', e.target.value)}
                  maxLength={80}
                  placeholder="Dozator Piața Centrală"
                  className={cls('publicName')}
                />
              </Field>
              <Field label="ID terminal Viva (opțional)" error={err('vivaTerminalId')} hint="Necesar pentru plata cu cardul. Îl poți adăuga și mai târziu.">
                <input
                  value={v.vivaTerminalId}
                  onChange={(e) => set('vivaTerminalId', e.target.value)}
                  maxLength={40}
                  spellCheck={false}
                  className={`${cls('vivaTerminalId')} font-mono`}
                />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <Heading title="Alocare și configurare" text="Cui aparține automatul și cum funcționează." />
              <Field label="Fermă alocată" error={err('organizationId')} hint="Lasă gol pentru stoc Vendormilk (nealocat).">
                <select value={v.organizationId} onChange={(e) => set('organizationId', e.target.value)} className={cls('organizationId')}>
                  <option value="">— Nealocat (stoc) —</option>
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                      {o.isSuspended ? ' (suspendată)' : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Capacitate tanc (litri)" required error={err('tankCapacityL')}>
                  <input
                    value={v.tankCapacityL}
                    onChange={(e) => set('tankCapacityL', e.target.value)}
                    inputMode="decimal"
                    placeholder="200"
                    className={cls('tankCapacityL')}
                  />
                </Field>
                <Field label="Preț pe litru (RON)" error={err('milkPricePerLiter')}>
                  <input
                    value={v.milkPricePerLiter}
                    onChange={(e) => set('milkPricePerLiter', e.target.value)}
                    inputMode="decimal"
                    placeholder="5,50"
                    className={cls('milkPricePerLiter')}
                  />
                </Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <Heading title="Locație" text="Unde este amplasat și cum apare pe harta publică. Dacă modulul are GNSS, poziția se completează singură la prima conectare." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Oraș" error={err('city')}>
                  <input value={v.city} onChange={(e) => set('city', e.target.value)} maxLength={80} placeholder="Târgoviște" className={cls('city')} />
                </Field>
                <Field label="Adresă" error={err('address')}>
                  <input value={v.address} onChange={(e) => set('address', e.target.value)} maxLength={200} placeholder="Str. Revoluției nr. 12" className={cls('address')} />
                </Field>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold text-slate-900">Coordonate GPS (opțional)</p>
                  <button
                    type="button"
                    onClick={useMyLocation}
                    disabled={geoBusy}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 ${press}`}
                  >
                    {geoBusy ? <Spinner /> : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                      </svg>
                    )}
                    Folosește locația mea
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Latitudine" error={err('latitude')}>
                    <input value={v.latitude} onChange={(e) => set('latitude', e.target.value)} inputMode="decimal" placeholder="44.925400" className={cls('latitude')} />
                  </Field>
                  <Field label="Longitudine" error={err('longitude')}>
                    <input value={v.longitude} onChange={(e) => set('longitude', e.target.value)} inputMode="decimal" placeholder="25.456700" className={cls('longitude')} />
                  </Field>
                </div>
                {geoMsg && <p className="mt-3 text-xs text-slate-600" role="status">{geoMsg}</p>}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm text-slate-700 has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50/60">
                <input
                  type="checkbox"
                  checked={v.isPublicOnMap}
                  onChange={(e) => set('isPublicOnMap', e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>
                  <span className="block font-medium text-slate-900">Afișează pe harta publică</span>
                  <span className="block text-xs text-slate-500">Apare în rețeaua vizibilă clienților, doar dacă are coordonate.</span>
                </span>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <Heading title="Verificare" text="Confirmă datele. După creare primești codul de activare pentru placă." />
              <Summary title="Identificare" onEdit={() => go(0)} rows={[
                ['Serie', <span key="s" className="font-mono">{n.serialNumber}</span>],
                ['Nume public', n.publicName],
                ['Firmware', n.firmwareVersion],
                ['Terminal Viva', n.vivaTerminalId ?? '—'],
              ]} />
              <Summary title="Configurare" onEdit={() => go(1)} rows={[
                ['Fermă', orgName ?? 'Nealocat (stoc)'],
                ['Capacitate tanc', n.tankCapacityL != null ? `${n.tankCapacityL} L` : '—'],
                ['Preț pe litru', n.milkPricePerLiter != null ? `${n.milkPricePerLiter} RON` : '—'],
              ]} />
              <Summary title="Locație" onEdit={() => go(2)} rows={[
                ['Oraș / adresă', [n.city, n.address].filter(Boolean).join(', ') || '—'],
                ['GPS', n.latitude != null && n.longitude != null ? `${n.latitude}, ${n.longitude}` : 'Din modul, la prima conectare'],
                ['Hartă publică', n.isPublicOnMap ? (n.latitude != null ? 'Da' : 'Da (după ce are coordonate)') : 'Nu'],
              ]} />
            </div>
          )}

          {formError && (
            <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {formError}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          {step === 0 ? (
            <Link href="/admin/automate" className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-slate-600 hover:text-slate-900 ${press}`}>
              Anulează
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => go(step - 1)}
              disabled={pending}
              className={`rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ${press}`}
            >
              ← Înapoi
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className={`inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70 ${press}`}
          >
            {pending && <Spinner />}
            {step < 3 ? 'Continuă →' : pending ? 'Se creează...' : 'Creează automatul'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-0.5 text-sm text-slate-500">{text}</p>
    </div>
  );
}

function Summary({ title, rows, onEdit }: { title: string; rows: [string, React.ReactNode][]; onEdit: () => void }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200">
      <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
        <button type="button" onClick={onEdit} className="text-xs font-semibold text-blue-700 hover:underline active:opacity-70">
          Modifică
        </button>
      </div>
      <dl className="divide-y divide-slate-100">
        {rows.map(([k, val]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm">
            <dt className="shrink-0 text-slate-500">{k}</dt>
            <dd className="min-w-0 break-words text-right font-medium text-slate-900">{val}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function WizardStyles() {
  return (
    <style>{`
      @keyframes wz-in-fwd { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
      @keyframes wz-in-back { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
      @keyframes wz-shake { 0%,100% { transform: none; } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      @keyframes wz-pop { from { opacity: 0; transform: scale(.97) translateY(8px); } to { opacity: 1; transform: none; } }
      @keyframes wz-draw { from { stroke-dashoffset: 24; } to { stroke-dashoffset: 0; } }
      .wz-in-fwd { animation: wz-in-fwd .28s ease-out; }
      .wz-in-back { animation: wz-in-back .28s ease-out; }
      .wz-shake { animation: wz-shake .35s ease-in-out; }
      .wz-pop { animation: wz-pop .35s ease-out; }
      .wz-check { stroke-dasharray: 24; animation: wz-draw .5s .15s ease-out both; }
      @media (prefers-reduced-motion: reduce) {
        .wz-in-fwd, .wz-in-back, .wz-shake, .wz-pop, .wz-check { animation: none; }
      }
    `}</style>
  );
}