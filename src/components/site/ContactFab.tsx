'use client';

/**
 * src/components/site/ContactFab.tsx
 * Buton de contact dreapta-jos: WhatsApp, apel și mesaj care devine RFQ.
 */

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { sendContactRfq } from '@/app/actions/contact';

const PHONE_DISPLAY = process.env.NEXT_PUBLIC_CONTACT_PHONE_DISPLAY ?? '+40 765 332 178';
const PHONE_DIGITS = (process.env.NEXT_PUBLIC_CONTACT_PHONE ?? '+40765332178').replace(/\D/g, '');
const TOPICS = ['Automat nou', 'Tanc de răcire', 'Service și piese', 'Altceva'] as const;

type View = 'menu' | 'form' | 'done';

const EMPTY = { name: '', phone: '', email: '', company: '', topic: '', message: '', website: '' };

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';

function Stroke({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const ICON = {
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  close: 'M18 6 6 18M6 6l12 12',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
  send: 'm22 2-7 20-4-9-9-4Z M22 2 11 13',
  back: 'm15 18-6-6 6-6',
};

const input =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export default function ContactFab() {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('menu');
  const [hint, setHint] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [pending, start] = useTransition();

  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // mică invitație după câteva secunde, o singură dată pe sesiune
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem('vm-fab-hint') === '1'; } catch { /* ignore */ }
    if (seen) return;
    const t = setTimeout(() => setHint(true), 6000);
    return () => clearTimeout(t);
  }, []);

  function dismissHint() {
    setHint(false);
    try { sessionStorage.setItem('vm-fab-hint', '1'); } catch { /* ignore */ }
  }

  function openPanel() {
    dismissHint();
    setOpen(true);
  }

  function closePanel() {
    setOpen(false);
    setTimeout(() => setView((v) => (v === 'done' ? 'menu' : v === 'form' ? 'form' : 'menu')), 250);
  }

  // Esc și click în afara panoului
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closePanel(); };
    const onDown = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) closePanel(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    start(async () => {
      try {
        const r = await sendContactRfq({ ...form, page: pathname });
        if (r.ok) {
          setCode(r.referenceCode);
          setForm(EMPTY);
          setView('done');
        } else {
          setErrors(r.fields ?? {});
          setFormError(r.error ?? null);
        }
      } catch {
        setFormError('Nu am putut trimite mesajul. Încearcă din nou sau sună-ne.');
      }
    });
  }

  const waText = encodeURIComponent(`Bună! Vă scriu de pe site-ul VendorMilk (${pathname}). Aș dori informații despre automatele de lapte.`);
  const enter = { animation: 'fab-in .28s ease both' } as const;

  return (
    <div
      ref={root}
      className="vm-fab fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 sm:bottom-6 sm:right-6"
    >
      <style>{`
        @keyframes fab-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes fab-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.8);opacity:0}}
        @keyframes fab-draw{to{stroke-dashoffset:0}}
        @media (prefers-reduced-motion:reduce){.vm-fab *{animation:none!important;transition:none!important}}
      `}</style>

      {/* invitație */}
      {hint && !open && (
        <div className="absolute bottom-2 right-[4.5rem] w-52 rounded-2xl rounded-br-sm bg-white p-3 text-sm text-slate-700 shadow-xl ring-1 ring-slate-200" style={enter}>
          <button type="button" onClick={dismissHint} aria-label="Închide" className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-white">
            <Stroke d={ICON.close} className="h-3 w-3" />
          </button>
          <button type="button" onClick={openPanel} className="text-left">
            <span className="block font-semibold text-slate-900">Ai nevoie de ajutor?</span>
            <span className="text-slate-500">Scrie-ne sau sună-ne, te ajutăm cu un automat.</span>
          </button>
        </div>
      )}

      {/* panou */}
      <div
        id="vm-fab-panel"
        role="dialog"
        aria-label="Contact VendorMilk"
        aria-hidden={!open}
        className={`absolute bottom-[4.5rem] right-0 w-[min(92vw,380px)] origin-bottom-right overflow-hidden rounded-3xl bg-white/95 shadow-2xl ring-1 ring-slate-200 backdrop-blur-xl transition-all duration-300 ${
          open ? 'scale-100 opacity-100' : 'pointer-events-none scale-90 opacity-0'
        }`}
      >
        <div className="bg-gradient-to-br from-[#0b1f38] to-[#123a63] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            {view !== 'menu' && view !== 'done' && (
              <button type="button" onClick={() => setView('menu')} aria-label="Înapoi" className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
                <Stroke d={ICON.back} />
              </button>
            )}
            <div>
              <p className="text-base font-bold">VendorMilk</p>
              <p className="text-sm text-sky-200">
                {view === 'form' ? 'Lasă-ne un mesaj, revenim la tine' : view === 'done' ? 'Mesaj trimis' : 'Cum preferi să vorbim?'}
              </p>
            </div>
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4">
          {view === 'menu' && (
            <div className="flex flex-col gap-2.5" style={enter}>
              <a
                href={`https://wa.me/${PHONE_DIGITS}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-2xl p-3 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-emerald-50 hover:ring-emerald-200"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500 text-white">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d={WA_PATH} /></svg>
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">WhatsApp</span>
                  <span className="text-sm text-slate-500">Scrie-ne direct, răspundem rapid</span>
                </span>
              </a>

              <a
                href={`tel:+${PHONE_DIGITS}`}
                className="group flex items-center gap-3 rounded-2xl p-3 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-blue-50 hover:ring-blue-200"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Stroke d={ICON.phone} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">Sună acum</span>
                  <span className="text-sm text-slate-500">{PHONE_DISPLAY}</span>
                </span>
              </a>

              <button
                type="button"
                onClick={() => setView('form')}
                className="group flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-slate-50 hover:ring-slate-300"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Stroke d={ICON.chat} className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">Lasă un mesaj</span>
                  <span className="text-sm text-slate-500">Cerere de ofertă, fără obligații</span>
                </span>
              </button>
            </div>
          )}

          {view === 'form' && (
            <form onSubmit={submit} className="flex flex-col gap-3" style={enter} noValidate>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Despre ce este vorba?</span>
                <div className="flex flex-wrap gap-1.5">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set('topic', form.topic === t ? '' : t)}
                      aria-pressed={form.topic === t}
                      className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                        form.topic === t ? 'bg-blue-600 text-white ring-blue-600' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <Field label="Nume" error={errors.name}>
                <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" required maxLength={100} />
              </Field>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Telefon" error={errors.phone}>
                  <input className={input} type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" required />
                </Field>
                <Field label="Email" error={errors.email}>
                  <input className={input} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" required />
                </Field>
              </div>
              <Field label="Firma / ferma (opțional)" error={errors.company}>
                <input className={input} value={form.company} onChange={(e) => set('company', e.target.value)} autoComplete="organization" maxLength={120} />
              </Field>
              <Field label="Mesaj" error={errors.message}>
                <textarea className={`${input} min-h-24 resize-y`} value={form.message} onChange={(e) => set('message', e.target.value)} required maxLength={2000} placeholder="Ce automat te interesează, câți litri vinzi pe zi, unde vrei să-l montezi…" />
              </Field>

              {/* honeypot */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={form.website} onChange={(e) => set('website', e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />

              {formError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

              <button
                type="submit"
                disabled={pending}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 active:scale-[.98] disabled:opacity-60"
              >
                {pending ? 'Se trimite…' : (<>Trimite mesajul <Stroke d={ICON.send} className="h-4 w-4" /></>)}
              </button>
              <p className="text-center text-[11px] leading-snug text-slate-400">
                Prin trimitere ești de acord ca datele tale să fie folosite pentru a-ți răspunde la cerere.
              </p>
            </form>
          )}

          {view === 'done' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center" style={enter}>
              <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" aria-hidden>
                <circle cx="32" cy="32" r="28" fill="#10b981" />
                <path d="M20 33l8 8 16-17" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, strokeDashoffset: 40, animation: 'fab-draw .5s .2s ease forwards' }} />
              </svg>
              <p className="text-lg font-bold text-slate-900">Am primit mesajul tău</p>
              <p className="text-sm text-slate-500">Te contactăm cât de curând. Păstrează codul cererii:</p>
              <span className="rounded-xl bg-slate-100 px-4 py-2 font-mono text-sm font-semibold text-slate-800">{code}</span>
              <button type="button" onClick={closePanel} className="mt-1 text-sm font-medium text-blue-600 hover:underline">Închide</button>
            </div>
          )}
        </div>
      </div>

      {/* butonul principal */}
      <button
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        aria-expanded={open}
        aria-controls="vm-fab-panel"
        aria-label={open ? 'Închide contactul' : 'Deschide contactul'}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/40 ring-1 ring-white/20 transition hover:scale-105 active:scale-95"
      >
        {hint && !open && <span className="absolute inset-0 rounded-full ring-4 ring-blue-400/50" style={{ animation: 'fab-ring 1.6s ease-out 2' }} />}
        <span className={`absolute transition-all duration-300 ${open ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}>
          <Stroke d={ICON.chat} className="h-6 w-6" />
        </span>
        <span className={`absolute transition-all duration-300 ${open ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'}`}>
          <Stroke d={ICON.close} className="h-6 w-6" />
        </span>
      </button>
    </div>
  );
}