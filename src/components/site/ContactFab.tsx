'use client';

/**
 * src/components/site/ContactFab.tsx
 * Contact dreapta-jos: apel, WhatsApp și mesaj care devine RFQ.
 *
 * Paletă (inspirată din ambalajul de lactate și lapte proaspăt):
 *   pășune   #1E4D3B  culoarea principală (header, buton apel, trimite)
 *   pășune+  #163A2C  stări apăsate
 *   lapte    #FBFAF6  fundalul panoului
 *   ceață    #EEF2EA  suprafețe / câmpuri
 *   unt      #F4C542  accentul (butonul plutitor, detalii)
 *   cerneală #17251F  text
 *
 * - Mobil: bottom sheet pe toată lățimea; desktop: card plutitor.
 * - Numărul de telefon nu se afișează nicăieri; tel:/wa.me se compun la click.
 */

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { sendContactRfq } from '@/app/actions/contact';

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
  arrow: 'M5 12h14M13 6l6 6-6 6',
};

// câmpuri „umplute", fără contur, cu inel verde la focus; 16px pe mobil (fără zoom iOS)
const input =
  'w-full rounded-xl border-0 bg-[#EEF2EA] px-3.5 py-3 text-base text-[#17251F] outline-none ring-1 ring-transparent transition placeholder:text-[#17251F]/40 focus:bg-white focus:ring-2 focus:ring-[#1E4D3B] sm:py-2.5 sm:text-sm';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[#17251F]/70">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-700">{error}</span>}
    </label>
  );
}

export default function ContactFab() {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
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
    setTimeout(() => setView((v) => (v === 'done' ? 'menu' : v)), 300);
  }

  // Esc + atingere/click în afara panoului
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closePanel(); };
    const onDown = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) closePanel(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  // pe mobil blocăm scroll-ul paginii cât e deschis sheet-ul + mutăm focusul în panou
  useEffect(() => {
    if (!open) return;
    const mobile = window.matchMedia('(max-width: 639px)').matches;
    const prev = document.body.style.overflow;
    if (mobile) document.body.style.overflow = 'hidden';
    panel.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // numărul nu apare în markup: linkurile se compun doar la click
  function callNow() {
    window.location.href = `tel:+${PHONE_DIGITS}`;
  }

  function openWhatsApp() {
    const text = encodeURIComponent(`Bună! Vă scriu de pe site-ul VendorMilk (${pathname}). Aș dori informații despre automatele de lapte.`);
    window.open(`https://wa.me/${PHONE_DIGITS}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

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

  const enter = { animation: 'fab-in .28s ease both' } as const;
  const title = view === 'form' ? 'Lasă-ne un mesaj' : view === 'done' ? 'Mesaj trimis' : 'Cum vrei să vorbim?';
  const sub = view === 'form' ? 'Revenim la tine cu o ofertă' : view === 'done' ? 'Mulțumim!' : 'Alege varianta care ți se potrivește';

  return (
    <div ref={root} className="vm-fab">
      <style>{`
        @keyframes fab-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes fab-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.8);opacity:0}}
        @keyframes fab-draw{to{stroke-dashoffset:0}}
        @media (prefers-reduced-motion:reduce){.vm-fab *{animation:none!important;transition:none!important}}
      `}</style>

      {/* fundal în spatele sheet-ului, doar mobil */}
      <div
        aria-hidden
        className={`fixed inset-0 z-40 bg-[#0d1f17]/55 backdrop-blur-[2px] transition-opacity duration-300 sm:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* invitație */}
      {hint && !open && (
        <div
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[4.75rem] z-50 w-[min(13.5rem,calc(100vw-7rem))] rounded-2xl rounded-br-sm bg-[#FBFAF6] p-3.5 text-sm text-[#17251F]/70 shadow-xl shadow-[#1E4D3B]/20 ring-1 ring-[#1E4D3B]/10 sm:bottom-6 sm:right-[5.5rem]"
          style={enter}
        >
          <button type="button" onClick={dismissHint} aria-label="Închide" className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E4D3B] text-white">
            <Stroke d={ICON.close} className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={openPanel} className="text-left">
            <span className="block font-semibold text-[#1E4D3B]">Te ajutăm cu un automat?</span>
            <span>Sună-ne sau scrie-ne, răspundem repede.</span>
          </button>
        </div>
      )}

      {/* panou: bottom sheet pe mobil, card plutitor pe desktop */}
      <div
        ref={panel}
        id="vm-fab-panel"
        role="dialog"
        aria-modal={open}
        aria-label="Contact VendorMilk"
        aria-hidden={!open}
        tabIndex={-1}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[min(90dvh,44rem)] flex-col overflow-hidden rounded-t-[1.75rem] bg-[#FBFAF6] shadow-2xl shadow-[#0d1f17]/30 outline-none transition-all duration-300 ease-out sm:inset-x-auto sm:bottom-[5.5rem] sm:right-6 sm:max-h-[min(78dvh,42rem)] sm:w-[380px] sm:origin-bottom-right sm:rounded-3xl sm:ring-1 sm:ring-[#1E4D3B]/10 ${
          open
            ? 'visible translate-y-0 opacity-100 sm:scale-100'
            : 'invisible pointer-events-none translate-y-full opacity-0 sm:translate-y-0 sm:scale-90'
        }`}
      >
        {/* header verde cu margine ondulată, ca de lapte turnat */}
        <div className="relative shrink-0 bg-[#1E4D3B] px-4 pb-9 pt-6 text-white sm:px-5 sm:pt-4">
          <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30 sm:hidden" aria-hidden />
          <div className="flex items-start gap-2">
            {view === 'form' && (
              <button type="button" onClick={() => setView('menu')} aria-label="Înapoi" className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:bg-white/15">
                <Stroke d={ICON.back} />
              </button>
            )}
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-xl font-bold leading-tight tracking-tight">{title}</p>
              <p className="mt-0.5 text-sm text-emerald-100/80">{sub}</p>
            </div>
            <button type="button" onClick={closePanel} aria-label="Închide" className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:bg-white/15">
              <Stroke d={ICON.close} />
            </button>
          </div>
          <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-6 w-full text-[#FBFAF6]" fill="currentColor" aria-hidden>
            <path d="M0 24V12c40 14 80 14 120 4s80-18 140-8 90 14 140 2v14z" />
          </svg>
        </div>

        <div className="-mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1">
          {view === 'menu' && (
            <div className="flex flex-col gap-2.5" style={enter}>
              {/* acțiunea principală: apelul */}
              <button
                type="button"
                onClick={callNow}
                className="group flex min-h-[4.5rem] w-full items-center gap-3.5 rounded-2xl bg-[#1E4D3B] p-3.5 text-left text-white shadow-lg shadow-[#1E4D3B]/25 transition active:scale-[.985] active:bg-[#163A2C] sm:hover:bg-[#163A2C]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4C542] text-[#1E4D3B]">
                  <Stroke d={ICON.phone} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-tight">Sună acum</span>
                  <span className="block text-sm text-emerald-100/80">Vorbești direct cu echipa noastră</span>
                </span>
                <Stroke d={ICON.arrow} className="h-5 w-5 shrink-0 text-[#F4C542] transition group-hover:translate-x-0.5" />
              </button>

              {/* variante secundare, una lângă alta */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={openWhatsApp}
                  className="flex min-h-28 flex-col items-start justify-between rounded-2xl bg-[#EEF2EA] p-3.5 text-left transition active:scale-[.97] active:bg-[#E2E9DD] sm:hover:bg-[#E2E9DD]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-white">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d={WA_PATH} /></svg>
                  </span>
                  <span>
                    <span className="block font-bold text-[#17251F]">WhatsApp</span>
                    <span className="block text-xs leading-snug text-[#17251F]/60">Răspundem rapid</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('form')}
                  className="flex min-h-28 flex-col items-start justify-between rounded-2xl bg-[#EEF2EA] p-3.5 text-left transition active:scale-[.97] active:bg-[#E2E9DD] sm:hover:bg-[#E2E9DD]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17251F] text-[#F4C542]">
                    <Stroke d={ICON.chat} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-bold text-[#17251F]">Lasă un mesaj</span>
                    <span className="block text-xs leading-snug text-[#17251F]/60">Cerere de ofertă</span>
                  </span>
                </button>
              </div>

              <p className="px-1 pt-1 text-center text-xs text-[#17251F]/50">Fără obligații. Te contactăm noi.</p>
            </div>
          )}

          {view === 'form' && (
            <form onSubmit={submit} className="relative flex flex-col gap-3.5 pt-2" style={enter} noValidate>
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#17251F]/70">Despre ce este vorba?</span>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set('topic', form.topic === t ? '' : t)}
                      aria-pressed={form.topic === t}
                      className={`min-h-9 rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${
                        form.topic === t ? 'bg-[#1E4D3B] text-white' : 'bg-[#EEF2EA] text-[#17251F]/75 hover:bg-[#E2E9DD]'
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
              <div className="grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 min-[420px]:gap-2.5">
                <Field label="Telefon" error={errors.phone}>
                  <input className={input} type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" required />
                </Field>
                <Field label="Email" error={errors.email}>
                  <input className={input} type="email" inputMode="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" required />
                </Field>
              </div>
              <Field label="Firma / ferma (opțional)" error={errors.company}>
                <input className={input} value={form.company} onChange={(e) => set('company', e.target.value)} autoComplete="organization" maxLength={120} />
              </Field>
              <Field label="Mesaj" error={errors.message}>
                <textarea
                  className={`${input} min-h-28 resize-y`}
                  value={form.message}
                  onChange={(e) => set('message', e.target.value)}
                  required
                  maxLength={2000}
                  placeholder="Ce automat te interesează, câți litri vinzi pe zi, unde vrei să-l montezi…"
                />
              </Field>

              {/* honeypot */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={form.website} onChange={(e) => set('website', e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />

              {formError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{formError}</p>}

              {/* butonul rămâne vizibil în josul panoului cât derulezi formularul */}
              <div className="sticky bottom-0 -mx-4 -mb-1 flex flex-col gap-2 bg-gradient-to-t from-[#FBFAF6] via-[#FBFAF6] to-[#FBFAF6]/0 px-4 pb-1 pt-4">
                <button
                  type="submit"
                  disabled={pending}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1E4D3B] px-4 py-3 text-base font-bold text-white shadow-lg shadow-[#1E4D3B]/25 transition hover:bg-[#163A2C] active:scale-[.98] disabled:opacity-60 sm:text-sm"
                >
                  {pending ? 'Se trimite…' : (<>Trimite mesajul <Stroke d={ICON.send} className="h-4 w-4 text-[#F4C542]" /></>)}
                </button>
                <p className="text-center text-[11px] leading-snug text-[#17251F]/45">
                  Prin trimitere ești de acord ca datele tale să fie folosite pentru a-ți răspunde la cerere.
                </p>
              </div>
            </form>
          )}

          {view === 'done' && (
            <div className="flex flex-col items-center gap-3 py-6 text-center" style={enter}>
              <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" aria-hidden>
                <circle cx="32" cy="32" r="28" fill="#1E4D3B" />
                <path d="M20 33l8 8 16-17" stroke="#F4C542" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, strokeDashoffset: 40, animation: 'fab-draw .5s .2s ease forwards' }} />
              </svg>
              <p className="text-lg font-bold text-[#17251F]">Am primit mesajul tău</p>
              <p className="text-sm text-[#17251F]/60">Te contactăm cât de curând. Păstrează codul cererii:</p>
              <span className="select-all rounded-xl bg-[#EEF2EA] px-4 py-2 font-mono text-sm font-semibold text-[#1E4D3B]">{code}</span>
              <button type="button" onClick={closePanel} className="mt-1 min-h-11 rounded-xl px-5 text-sm font-bold text-[#1E4D3B] hover:bg-[#EEF2EA]">Închide</button>
            </div>
          )}
        </div>
      </div>

      {/* butonul principal: unt galben pe verde, se vede pe orice pagină; pe mobil dispare cât e deschis sheet-ul */}
      <button
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        aria-expanded={open}
        aria-controls="vm-fab-panel"
        aria-label={open ? 'Închide contactul' : 'Deschide contactul'}
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#F4C542] text-[#1E4D3B] shadow-lg shadow-[#1E4D3B]/35 ring-2 ring-[#1E4D3B] transition active:scale-95 sm:bottom-6 sm:right-6 sm:hover:scale-105 ${
          open ? 'max-sm:pointer-events-none max-sm:scale-75 max-sm:opacity-0' : ''
        }`}
      >
        {hint && !open && <span className="absolute inset-0 rounded-full ring-4 ring-[#F4C542]/60" style={{ animation: 'fab-ring 1.6s ease-out 2' }} />}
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