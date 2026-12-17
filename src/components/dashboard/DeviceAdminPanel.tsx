'use client';

import { useState, useTransition } from 'react';
import { applyReportedPosition, regenerateClaimCode } from '@/lib/device-admin-actions';

type Props = {
  deviceId: string;
  provisioned: boolean;
  claimPending: boolean;
  claimExpiresAt: string | null;
  imei: string | null;
  iccid: string | null;
  simOperator: string | null;
  networkType: string | null;
  rssi: number | null;
  moduleFirmware: string | null;
  gnss: { lat: number; lng: number; at: string | null; fix: boolean } | null;
  position: { lat: number; lng: number } | null;
  locationSource: string;
};

const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

/** Acceptă dBm (negativ) sau valoare CSQ (0–31) și întoarce dBm + 0–4 bare */
function signal(rssi: number | null) {
  if (rssi === null) return null;
  const dbm = rssi <= 0 ? rssi : rssi === 99 ? null : -113 + 2 * rssi;
  if (dbm === null) return null;
  const bars = dbm >= -70 ? 4 : dbm >= -85 ? 3 : dbm >= -100 ? 2 : dbm >= -110 ? 1 : 0;
  return { dbm, bars };
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.00005;

export default function DeviceAdminPanel(p: Props) {
  const [pending, start] = useTransition();
  const [code, setCode] = useState<{ value: string; expires: string } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);

  const sig = signal(p.rssi);
  const gnssDiffers = p.gnss && (!p.position || !near(p.gnss.lat, p.position.lat) || !near(p.gnss.lng, p.position.lng));

  function genCode() {
    setMsg(null);
    start(async () => {
      const r = await regenerateClaimCode(p.deviceId);
      setConfirm(false);
      if (r.ok) setCode({ value: r.claimCode, expires: new Date(r.expiresAt).toLocaleDateString('ro-RO') });
      else setMsg({ ok: false, text: r.error });
    });
  }

  function usePos() {
    setMsg(null);
    start(async () => {
      const r = await applyReportedPosition(p.deviceId);
      setMsg(r.ok ? { ok: true, text: 'Poziția automatului a fost actualizată.' } : { ok: false, text: r.error });
    });
  }

  async function copy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard indisponibil */
    }
  }

  const rows: [string, React.ReactNode][] = [
    ['IMEI', p.imei ? <span className="font-mono text-xs">{p.imei}</span> : '—'],
    ['ICCID', p.iccid ? <span className="font-mono text-xs">{p.iccid}</span> : '—'],
    ['Operator', [p.simOperator, p.networkType].filter(Boolean).join(' · ') || '—'],
    ['Firmware modul', p.moduleFirmware ?? '—'],
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">Modul SIM și provisionare</h2>
        <p className="text-xs text-slate-500">Vizibil doar pentru Super Admin</p>
      </div>

      {/* Semnal */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-3">
        <span className="text-sm text-slate-500">Semnal</span>
        {sig ? (
          <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <span className="flex items-end gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`w-1 rounded-sm ${i <= sig.bars ? 'bg-emerald-500' : 'bg-slate-200'}`}
                  style={{ height: `${4 + i * 3}px` }}
                />
              ))}
            </span>
            {sig.dbm} dBm
          </span>
        ) : (
          <span className="text-sm text-slate-400">—</span>
        )}
      </div>

      <dl className="divide-y divide-slate-100">
        {rows.map(([k, val]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-sm">
            <dt className="shrink-0 text-slate-500">{k}</dt>
            <dd className="min-w-0 truncate text-right font-medium text-slate-900">{val}</dd>
          </div>
        ))}
      </dl>

      {/* Poziție GNSS */}
      <div className="space-y-2 border-t border-slate-100 px-5 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Poziție</h3>
        {p.gnss ? (
          <>
            <p className="text-sm text-slate-700">
              Raportată de modul:{' '}
              <span className="font-mono text-xs">
                {p.gnss.lat.toFixed(5)}, {p.gnss.lng.toFixed(5)}
              </span>
              {!p.gnss.fix && <span className="ml-1 text-xs text-amber-700">(fără fix acum)</span>}
            </p>
            {p.gnss.at && <p className="text-xs text-slate-500">Ultima actualizare: {new Date(p.gnss.at).toLocaleString('ro-RO')}</p>}
            <p className="text-xs text-slate-500">Sursa poziției din hartă: {p.locationSource === 'GNSS' ? 'modul GNSS' : 'introdusă manual'}</p>
            {gnssDiffers ? (
              <button
                type="button"
                onClick={usePos}
                disabled={pending}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 ${press}`}
              >
                {pending && <Spinner />} Folosește poziția raportată
              </button>
            ) : (
              <p className="text-xs font-medium text-emerald-700">Poziția din hartă coincide cu cea raportată.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-500">Modulul nu a raportat încă o poziție GNSS.</p>
        )}
      </div>

      {/* Provisionare */}
      <div className="space-y-3 border-t border-slate-100 px-5 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Provisionare</h3>
        <p className="text-sm text-slate-700">
          {p.claimPending
            ? `Cod de activare în așteptare${p.claimExpiresAt ? `, expiră pe ${new Date(p.claimExpiresAt).toLocaleDateString('ro-RO')}` : ''}.`
            : p.provisioned
              ? 'Placa este provisionată și are cheie API proprie.'
              : 'Nu există cod de activare. Generează unul ca să poți conecta placa.'}
        </p>

        {code ? (
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-xs font-semibold text-emerald-900">Cod nou (se afișează o singură dată, expiră pe {code.expires})</p>
            <div className="select-all break-all rounded-lg bg-slate-900 p-3 text-center font-mono text-base tracking-widest text-emerald-300">
              {code.value}
            </div>
            <button
              type="button"
              onClick={copy}
              className={`w-full rounded-lg px-3 py-2 text-sm font-semibold text-white ${copied ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-slate-800'} ${press}`}
            >
              {copied ? 'Copiat ✓' : 'Copiază codul'}
            </button>
          </div>
        ) : confirm ? (
          <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p>
              {p.provisioned
                ? 'Placa actuală rămâne activă până când se conectează cu codul nou. După aceea, cheia ei veche nu mai funcționează.'
                : 'Codul vechi, dacă există, nu va mai funcționa.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirm(false)}
                className={`rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 ${press}`}
              >
                Anulează
              </button>
              <button
                type="button"
                onClick={genCode}
                disabled={pending}
                className={`inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60 ${press}`}
              >
                {pending && <Spinner />} Generează
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className={`w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${press}`}
          >
            {p.provisioned ? 'Re-provisionează (cod nou)' : 'Generează cod de activare'}
          </button>
        )}

        {msg && (
          <p role={msg.ok ? 'status' : 'alert'} className={`text-xs font-medium ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}
      </div>
    </section>
  );
}