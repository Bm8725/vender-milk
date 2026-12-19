'use client';

/**
 * src/components/site/ContactFab.tsx
 * Contact dreapta-jos: apel, WhatsApp și cerere de ofertă (RFQ) în 2 pași.
 *
 * Paletă:
 *   pășune   #1E4D3B  principal        pășune+ #163A2C  stări apăsate
 *   lapte    #FBFAF6  fundal panou     ceață   #EEF2EA  suprafețe discrete
 *   linie    #DDE3D7  borduri          unt     #F4C542  accent
 *   cerneală #17251F  text
 *
 * - Mobil: bottom sheet pe toată lățimea; desktop: card plutitor.
 * - Numărul de telefon nu se afișează; tel:/wa.me se compun la click.
 * - Poziția butonului: caută "bottom-[max(1.75rem" și "sm:bottom-9".
 * - Programul (indicatorul „Online acum") se setează în WORK mai jos.
 */

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { sendContactRfq } from '@/app/actions/contact';

const PHONE_DIGITS = (process.env.NEXT_PUBLIC_CONTACT_PHONE ?? '+40765332178').replace(/\D/g, '');

// ⚠️ Pune programul real. days: 1 = luni … 7 = duminică. Ora e cea din România.
const WORK = { days: [1, 2, 3, 4, 5], from: 8, to: 17, tz: 'Europe/Bucharest' };

const TOPICS = [
  { id: 'Automat nou', hint: 'Modele și prețuri' },
  { id: 'Tanc de răcire', hint: 'Capacități, montaj' },
  { id: 'Service și piese', hint: 'Reparații, consumabile' },
  { id: 'Altceva', hint: 'Orice altă întrebare' },
] as const;

type View = 'menu' | 'form' | 'done';

const EMPTY = { name: '', phone: '', email: '', company: '', topic: '', message: '', website: '' };

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';

function Stroke({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const ICON = {
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  close: 'M18 6 6 18M6 6l12 12',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 7l-10 6L2 7',
  send: 'm22 2-7 20-4-9-9-4Z M22 2 11 13',
  back: 'm15 18-6-6 6-6',
  chevron: 'm9 18 6-6-6-6',
  next: 'M5 12h14M13 6l6 6-6 6',
  check: 'M20 6 9 17l-5-5',
};

// câmpuri albe cu bordură fină și inel verde la focus; 16px pe mobil (fără zoom iOS)
const input =
  'w-full rounded-lg border border-[#DDE3D7] bg-white px-3.5 py-3 text-base text-[#17251F] outline-none transition placeholder:text-[#17251F]/35 focus:border-[#1E4D3B] focus:ring-4 focus:ring-[#1E4D3B]/10 sm:py-2.5 sm:text-sm';

const primaryBtn =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E4D3B] px-4 py-3 text-base font-semibold text-white shadow-md shadow-[#1E4D3B]/20 transition hover:bg-[#163A2C] active:scale-[.985] disabled:opacity-60 sm:text-sm';

/** animație de intrare eșalonată: fiecare element apare puțin după precedentul */
const enter = (i = 0) => ({ animation: 'fab-in .35s cubic-bezier(.2,.8,.2,1) both', animationDelay: `${i * 55}ms` }) as const;

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-[#17251F]/70">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-xs font-medium text-red-700">{error}</span>}
    </label>
  );
}

/** true dacă acum, în România, suntem în program */
function isOnlineNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: WORK.tz, weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const wd = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
    const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(wd) + 1;
    return WORK.days.includes(day) && hour >= WORK.from && hour < WORK.to;
  } catch {
    return false;
  }
}

export default function ContactFab() {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('menu');
  const [step, setStep] = useState<1 | 2>(1);
  const [online, setOnline] = useState(false);
  const [hint, setHint] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [pending, start] = useTransition();

  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // starea „online" se calculează în browser (evită diferențe la hidratare) și se reîmprospătează
  useEffect(() => {
    setOnline(isOnlineNow());
    const t = setInterval(() => setOnline(isOnlineNow()), 60_000);
    return () => clearInterval(t);
  }, []);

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
    setOnline(isOnlineNow());
    setOpen(true);
  }

  function closePanel() {
    setOpen(false);
    setTimeout(() => {
      setView((v) => (v === 'done' ? 'menu' : v));
    }, 300);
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

  function openForm(topic?: string) {
    if (topic) set('topic', topic);
    setErrors({});
    setFormError(null);
    setStep(1);
    setView('form');
  }

  function goBack() {
    if (view === 'form' && step === 2) setStep(1);
    else setView('menu');
  }

  function nextStep() {
    if (!form.message.trim()) {
      setErrors({ message: 'Scrie câteva cuvinte despre ce ai nevoie.' });
      return;
    }
    setErrors({});
    setStep(2);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) return nextStep();
    setErrors({});
    setFormError(null);
    start(async () => {
      try {
        const r = await sendContactRfq({ ...form, page: pathname });
        if (r.ok) {
          setCode(r.referenceCode);
          setForm(EMPTY);
          setStep(1);
          setView('done');
        } else {
          const f = r.fields ?? {};
          setErrors(f);
          setFormError(r.error ?? null);
          if (f.message || f.topic) setStep(1); // eroarea e pe pasul 1: ne întoarcem acolo
        }
      } catch {
        setFormError('Nu am putut trimite mesajul. Încearcă din nou sau sună-ne.');
      }
    });
  }

  const title =
    view === 'done' ? 'Mesaj trimis' : view === 'form' ? (step === 1 ? 'Ce te interesează?' : 'Cum te contactăm?') : 'Contactează-ne';
  const sub =
    view === 'done' ? 'Mulțumim pentru mesaj' : view === 'form' ? `Pasul ${step} din 2` : online ? 'Echipa e disponibilă acum' : 'Alege cum preferi să vorbim';

  return (
    <div ref={root} className="vm-fab">
      <style>{`
        @keyframes fab-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes fab-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.8);opacity:0}}
        @keyframes fab-draw{to{stroke-dashoffset:0}}
        @keyframes fab-pulse{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.6);opacity:0}}
        @keyframes fab-wiggle{0%,100%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(5deg)}}
        @keyframes fab-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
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
          className="fixed bottom-[max(1.75rem,env(safe-area-inset-bottom))] right-[4.75rem] z-50 w-[min(14rem,calc(100vw-7rem))] rounded-xl rounded-br-sm bg-white p-4 text-sm leading-relaxed text-[#17251F]/65 shadow-xl shadow-[#1E4D3B]/15 ring-1 ring-[#DDE3D7] sm:bottom-9 sm:right-[5.5rem]"
          style={enter()}
        >
          <button type="button" onClick={dismissHint} aria-label="Închide" className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E4D3B] text-white">
            <Stroke d={ICON.close} className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={openPanel} className="text-left">
            <span className="block font-semibold text-[#1E4D3B]">Te ajutăm cu un automat?</span>
            <span>Sună-ne sau scrie-ne.</span>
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
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[min(92dvh,46rem)] flex-col overflow-hidden rounded-t-3xl bg-[#FBFAF6] shadow-2xl shadow-[#0d1f17]/30 outline-none transition-all duration-300 ease-out sm:inset-x-auto sm:bottom-[6.25rem] sm:right-6 sm:max-h-[min(78dvh,44rem)] sm:w-[390px] sm:origin-bottom-right sm:rounded-2xl sm:ring-1 sm:ring-[#1E4D3B]/10 ${
          open
            ? 'visible translate-y-0 opacity-100 sm:scale-100'
            : 'invisible pointer-events-none translate-y-full opacity-0 sm:translate-y-0 sm:scale-95'
        }`}
      >
        {/* header */}
        <div className="relative shrink-0 bg-[#1E4D3B] px-5 pb-6 pt-7 text-white sm:px-6 sm:pb-5 sm:pt-5">
          <div className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25 sm:hidden" aria-hidden />
          <div className="flex items-start gap-2">
            {view === 'form' && (
              <button type="button" onClick={goBack} aria-label="Înapoi" className="-ml-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:bg-white/15">
                <Stroke d={ICON.back} />
              </button>
            )}
            <div className="min-w-0 flex-1" key={`${view}-${step}`} style={enter()}>
              <p className="text-xl font-semibold leading-tight tracking-tight">{title}</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm leading-snug text-emerald-100/75">
                {view === 'menu' && online && (
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inset-0 rounded-full bg-[#4ADE80]" style={{ animation: 'fab-pulse 1.8s ease-out infinite' }} />
                    <span className="relative h-2 w-2 rounded-full bg-[#4ADE80]" />
                  </span>
                )}
                {sub}
              </p>
            </div>
            <button type="button" onClick={closePanel} aria-label="Închide" className="-mr-2.5 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:bg-white/15">
              <Stroke d={ICON.close} />
            </button>
          </div>

          {/* progres în 2 pași: se vede unde ești */}
          {view === 'form' && (
            <div className="mt-4 flex gap-1.5" aria-hidden>
              <span className="h-1 flex-1 rounded-full bg-[#F4C542]" />
              <span className={`h-1 flex-1 rounded-full transition-colors duration-300 ${step === 2 ? 'bg-[#F4C542]' : 'bg-white/20'}`} />
            </div>
          )}
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F4C542]" aria-hidden />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-6">
          {/* ───────── MENIU ───────── */}
          {view === 'menu' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <button type="button" onClick={callNow} style={enter(0)} className={`group ${primaryBtn} min-h-14 text-base sm:text-base`}>
                  <span className="text-[#F4C542] transition group-hover:[animation:fab-wiggle_.6s_ease]">
                    <Stroke d={ICON.phone} className="h-5 w-5" />
                  </span>
                  Sună acum
                </button>

                <div className="divide-y divide-[#DDE3D7] overflow-hidden rounded-xl bg-white ring-1 ring-[#DDE3D7]" style={enter(1)}>
                  <button type="button" onClick={openWhatsApp} className="group flex min-h-16 w-full items-center gap-4 px-4 py-3.5 text-left transition active:bg-[#EEF2EA] sm:hover:bg-[#F6F8F3]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2EA] text-[#128C4A] transition group-hover:scale-110 group-hover:-rotate-6">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d={WA_PATH} /></svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-[#17251F]">WhatsApp</span>
                      <span className="block text-sm text-[#17251F]/55">Scrie-ne direct, răspundem rapid</span>
                    </span>
                    <Stroke d={ICON.chevron} className="h-4 w-4 shrink-0 text-[#17251F]/30 transition group-hover:translate-x-0.5" />
                  </button>

                  <button type="button" onClick={() => openForm()} className="group flex min-h-16 w-full items-center gap-4 px-4 py-3.5 text-left transition active:bg-[#EEF2EA] sm:hover:bg-[#F6F8F3]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2EA] text-[#1E4D3B] transition group-hover:scale-110 group-hover:rotate-6">
                      <Stroke d={ICON.mail} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-[#17251F]">Cerere de ofertă</span>
                      <span className="block text-sm text-[#17251F]/55">Durează sub un minut, fără obligații</span>
                    </span>
                    <Stroke d={ICON.chevron} className="h-4 w-4 shrink-0 text-[#17251F]/30 transition group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>

              {/* scurtături: alegi subiectul și formularul se deschide deja completat */}
              <div style={enter(2)}>
                <p className="mb-2.5 text-xs font-semibold text-[#17251F]/60">Sau spune-ne direct ce te interesează</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {TOPICS.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openForm(t.id)}
                      style={enter(3 + i)}
                      className="group flex min-h-[4.25rem] flex-col items-start justify-center rounded-xl bg-white px-3.5 py-2.5 text-left ring-1 ring-[#DDE3D7] transition hover:-translate-y-0.5 hover:ring-[#1E4D3B]/50 active:scale-[.97]"
                    >
                      <span className="text-sm font-semibold text-[#17251F]">{t.id}</span>
                      <span className="text-xs text-[#17251F]/50">{t.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ───────── FORMULAR ÎN 2 PAȘI ───────── */}
          {view === 'form' && (
            <form onSubmit={submit} className="relative flex flex-col gap-5" noValidate>
              {step === 1 && (
                <div className="flex flex-col gap-5" key="s1" style={enter()}>
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-[#17251F]/70">Alege un subiect (opțional)</span>
                    <div className="flex flex-wrap gap-2">
                      {TOPICS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => set('topic', form.topic === t.id ? '' : t.id)}
                          aria-pressed={form.topic === t.id}
                          className={`flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ring-1 transition active:scale-95 ${
                            form.topic === t.id
                              ? 'bg-[#1E4D3B] text-white ring-[#1E4D3B]'
                              : 'bg-white text-[#17251F]/75 ring-[#DDE3D7] hover:ring-[#1E4D3B]/40'
                          }`}
                        >
                          {form.topic === t.id && <Stroke d={ICON.check} className="h-3.5 w-3.5 text-[#F4C542]" />}
                          {t.id}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Field label="Spune-ne pe scurt ce ai nevoie" error={errors.message}>
                    <textarea
                      className={`${input} min-h-32 resize-y`}
                      value={form.message}
                      onChange={(e) => set('message', e.target.value)}
                      required
                      maxLength={2000}
                      placeholder="Ce automat te interesează, câți litri vinzi pe zi, unde vrei să-l montezi…"
                    />
                  </Field>

                  <button type="submit" className={primaryBtn}>
                    Continuă <Stroke d={ICON.next} className="h-4 w-4 text-[#F4C542]" />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-5" key="s2" style={enter()}>
                  {/* recapitulare scurtă a pasului 1, ca să știi ce trimiți */}
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="group flex items-start gap-3 rounded-xl bg-[#EEF2EA] p-3.5 text-left transition hover:bg-[#E4EADF]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1E4D3B] text-[#F4C542]">
                      <Stroke d={ICON.check} className="h-3 w-3" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[#17251F]/60">{form.topic || 'Cerere de ofertă'}</span>
                      <span className="line-clamp-2 text-sm text-[#17251F]">{form.message}</span>
                    </span>
                    <span className="text-xs font-semibold text-[#1E4D3B] underline-offset-2 group-hover:underline">Modifică</span>
                  </button>

                  <Field label="Nume" error={errors.name}>
                    <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" required maxLength={100} />
                  </Field>
                  <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 min-[420px]:gap-3">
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

                  {/* honeypot */}
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={form.website} onChange={(e) => set('website', e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />

                  {formError && <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">{formError}</p>}

                  <div className="sticky bottom-0 -mx-5 -mb-1 flex flex-col gap-3 bg-gradient-to-t from-[#FBFAF6] via-[#FBFAF6] to-[#FBFAF6]/0 px-5 pb-1 pt-5 sm:-mx-6 sm:px-6">
                    <button type="submit" disabled={pending} className={primaryBtn}>
                      {pending ? 'Se trimite…' : (<>Trimite cererea <Stroke d={ICON.send} className="h-4 w-4 text-[#F4C542]" /></>)}
                    </button>
                    <p className="text-center text-[11px] leading-snug text-[#17251F]/45">
                      Prin trimitere ești de acord ca datele tale să fie folosite pentru a-ți răspunde la cerere.
                    </p>
                  </div>
                </div>
              )}
            </form>
          )}

          {/* ───────── CONFIRMARE + CE URMEAZĂ ───────── */}
          {view === 'done' && (
            <div className="flex flex-col items-center gap-5 text-center">
              <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" aria-hidden style={{ animation: 'fab-pop .5s ease both' }}>
                <circle cx="32" cy="32" r="28" fill="#1E4D3B" />
                <path d="M20 33l8 8 16-17" stroke="#F4C542" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, strokeDashoffset: 40, animation: 'fab-draw .5s .25s ease forwards' }} />
              </svg>

              <div className="space-y-1.5" style={enter(1)}>
                <p className="text-lg font-semibold text-[#17251F]">Am primit cererea ta</p>
                <p className="text-sm leading-relaxed text-[#17251F]/60">Păstrează codul, îl poți folosi când ne contactezi:</p>
              </div>
              <span className="select-all rounded-lg bg-white px-4 py-2.5 font-mono text-sm font-semibold text-[#1E4D3B] ring-1 ring-[#DDE3D7]" style={enter(2)}>{code}</span>

              <ol className="w-full space-y-3 rounded-xl bg-white p-4 text-left ring-1 ring-[#DDE3D7]" style={enter(3)}>
                {[
                  ['Verificăm cererea', 'Citim ce ai nevoie și pregătim un răspuns.'],
                  ['Te contactăm', 'Te sunăm sau îți scriem pe datele lăsate.'],
                  ['Primești oferta', 'Cu detalii clare, fără obligații.'],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? 'bg-[#1E4D3B] text-[#F4C542]' : 'bg-[#EEF2EA] text-[#1E4D3B]'}`}>{i + 1}</span>
                    <span>
                      <span className="block text-sm font-semibold text-[#17251F]">{t}</span>
                      <span className="block text-xs text-[#17251F]/55">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>

              <div className="flex w-full flex-col gap-2" style={enter(4)}>
                <button type="button" onClick={callNow} className="flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#1E4D3B] ring-1 ring-[#DDE3D7] transition hover:bg-[#EEF2EA]">
                  <Stroke d={ICON.phone} className="h-4 w-4" /> Preferi să vorbim acum? Sună
                </button>
                <button type="button" onClick={closePanel} className="min-h-11 rounded-xl text-sm font-semibold text-[#17251F]/60 hover:text-[#17251F]">Închide</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* butonul principal: galben unt cu icon verde (varianta preferată) */}
      <button
        type="button"
        onClick={() => (open ? closePanel() : openPanel())}
        aria-expanded={open}
        aria-controls="vm-fab-panel"
        aria-label={open ? 'Închide contactul' : 'Deschide contactul'}
        className={`fixed bottom-[max(1.75rem,env(safe-area-inset-bottom))] right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#F4C542] text-[#1E4D3B] shadow-lg shadow-[#1E4D3B]/35 ring-2 ring-[#1E4D3B] transition active:scale-95 sm:bottom-9 sm:right-6 sm:hover:scale-105 ${
          open ? 'max-sm:pointer-events-none max-sm:scale-75 max-sm:opacity-0' : ''
        }`}
      >
        {hint && !open && <span className="absolute inset-0 rounded-full ring-4 ring-[#F4C542]/60" style={{ animation: 'fab-ring 1.6s ease-out 2' }} />}
        {/* punct verde: echipa e disponibilă acum */}
        {online && !open && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-[#22C55E] ring-2 ring-white" aria-hidden />}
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