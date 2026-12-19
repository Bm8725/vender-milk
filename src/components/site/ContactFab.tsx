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
 * - Sunetele de notificare se definesc în SOUNDS (adaugi/schimbi note acolo).
 * - Setările (sunet + notificări) se salvează în localStorage: "vm-fab-prefs".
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

type View = 'menu' | 'form' | 'done' | 'chat';
type ChatMsg = { role: 'user' | 'assistant'; content: string };

// ───────── sunete de notificare: [frecvență Hz, întârziere s, durată s] ─────────
type SoundId = 'ding' | 'chime' | 'pop' | 'off';
const SOUNDS: { id: SoundId; label: string; wave: OscillatorType; vol: number; tones: [number, number, number][] }[] = [
  { id: 'ding', label: 'Ding', wave: 'sine', vol: 0.14, tones: [[880, 0, 0.4], [1318.5, 0.09, 0.4]] },
  { id: 'chime', label: 'Clopoțel', wave: 'triangle', vol: 0.12, tones: [[1046.5, 0, 0.5], [1568, 0.12, 0.5], [2093, 0.24, 0.6]] },
  { id: 'pop', label: 'Pop', wave: 'sine', vol: 0.18, tones: [[520, 0, 0.14], [780, 0.04, 0.12]] },
  { id: 'off', label: 'Fără sunet', wave: 'sine', vol: 0, tones: [] },
];
const DEFAULT_SOUND: SoundId = 'ding';

const CHAT_GREETING = 'Salut! Sunt asistentul VendorMilk. Te pot ajuta cu automate de lapte, tancuri de răcire și service. Ce te interesează?';
const CHAT_SUGGESTIONS = ['Ce automat mi se potrivește?', 'Cum funcționează un automat de lapte?', 'Am nevoie de service sau piese', 'Cum cer o ofertă?'];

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
  spark: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z M19 3v4 M21 5h-4 M5 17v4 M7 19H3',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
  sliders: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  volume: 'M11 5 6 9H2v6h4l5 4V5z M15.54 8.46a5 5 0 0 1 0 7.07 M19.07 4.93a10 10 0 0 1 0 14.14',
  mute: 'M11 5 6 9H2v6h4l5 4V5z M23 9l-6 6 M17 9l6 6',
};

// câmpuri albe cu bordură fină și inel verde la focus; 16px pe mobil (fără zoom iOS)
const input =
  'w-full rounded-lg border border-[#DDE3D7] bg-white px-4 py-3.5 text-base text-[#17251F] outline-none transition placeholder:text-[#17251F]/35 focus:border-[#1E4D3B] focus:ring-4 focus:ring-[#1E4D3B]/10 sm:py-2.5 sm:text-sm';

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

const DAY_RO = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];

/** ziua (1 = luni … 7 = duminică) și ora curentă în fusul din WORK.tz */
function nowParts(): { day: number; hour: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: WORK.tz, weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const wd = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
    const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(wd) + 1;
    return day ? { day, hour } : null;
  } catch {
    return null;
  }
}

/** true dacă acum, în România, suntem în program */
function isOnlineNow() {
  const n = nowParts();
  return !!n && WORK.days.includes(n.day) && n.hour >= WORK.from && n.hour < WORK.to;
}

/** „azi la 8:00", „mâine la 8:00" sau „luni la 8:00" */
function nextOpening(): string | null {
  const n = nowParts();
  if (!n) return null;
  if (WORK.days.includes(n.day) && n.hour < WORK.from) return `azi la ${WORK.from}:00`;
  for (let i = 1; i <= 7; i++) {
    const d = ((n.day - 1 + i) % 7) + 1;
    if (WORK.days.includes(d)) return `${i === 1 ? 'mâine' : DAY_RO[d - 1]} la ${WORK.from}:00`;
  }
  return null;
}

/** „Luni–Vineri, 8:00–17:00" */
function scheduleLabel() {
  const ds = [...WORK.days].sort((a, b) => a - b);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const contiguous = ds.every((d, i) => i === 0 || d === ds[i - 1] + 1);
  const days =
    ds.length === 1
      ? cap(DAY_RO[ds[0] - 1])
      : contiguous
        ? `${cap(DAY_RO[ds[0] - 1])}–${cap(DAY_RO[ds[ds.length - 1] - 1])}`
        : ds.map((d) => cap(DAY_RO[d - 1])).join(', ');
  return `${days}, ${WORK.from}:00–${WORK.to}:00`;
}

/** ce se poate face cu notificările de browser pe dispozitivul ăsta */
function notifSupport(): 'ok' | 'denied' | 'none' {
  try {
    if (!('Notification' in window)) return 'none';
    return Notification.permission === 'denied' ? 'denied' : 'ok';
  } catch {
    return 'none';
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

  // program: calculat doar în browser, ca să nu apară diferențe la hidratare
  const [next, setNext] = useState<string | null>(null);
  function refreshOnline() {
    setOnline(isOnlineNow());
    setNext(nextOpening());
  }

  // ───────── chat AI (Groq, prin /api/chat) ─────────
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatErr, setChatErr] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // ───────── notificări + sunet + setări ─────────
  const [unread, setUnread] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [sound, setSound] = useState<SoundId>(DEFAULT_SOUND);
  const [notif, setNotif] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const openRef = useRef(open);
  const viewRef = useRef<View>(view);
  const soundRef = useRef<SoundId>(sound);
  const notifRef = useRef(notif);
  const titleRef = useRef('');

  useEffect(() => { openRef.current = open; }, [open]);
  useEffect(() => { viewRef.current = view; }, [view]);
  useEffect(() => { soundRef.current = sound; }, [sound]);
  useEffect(() => { notifRef.current = notif; }, [notif]);

  // setările se păstrează între vizite
  useEffect(() => {
    try {
      const raw = localStorage.getItem('vm-fab-prefs');
      if (!raw) return;
      const p = JSON.parse(raw) as { sound?: string; notif?: boolean };
      if (p.sound && SOUNDS.some((s) => s.id === p.sound)) setSound(p.sound as SoundId);
      if (typeof p.notif === 'boolean') setNotif(p.notif);
    } catch { /* ignore */ }
  }, []);

  function savePrefs(s: SoundId, n: boolean) {
    try { localStorage.setItem('vm-fab-prefs', JSON.stringify({ sound: s, notif: n })); } catch { /* ignore */ }
  }

  // browserele cer un gest al utilizatorului înainte de sunet: apelăm la click / trimitere mesaj
  function unlockAudio() {
    try {
      if (!audioRef.current) {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (AC) audioRef.current = new AC();
      }
      if (audioRef.current?.state === 'suspended') void audioRef.current.resume();
    } catch { /* ignore */ }
  }

  function playSound(id: SoundId) {
    const def = SOUNDS.find((s) => s.id === id);
    const ctx = audioRef.current;
    if (!def || !ctx || !def.tones.length) return;
    try {
      const now = ctx.currentTime;
      def.tones.forEach(([freq, t, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = def.wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + t);
        gain.gain.exponentialRampToValueAtTime(def.vol, now + t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + t + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + dur + 0.05);
      });
    } catch { /* ignore */ }
  }

  // alegi un sunet: se salvează și se aude pe loc
  function pickSound(id: SoundId) {
    setSound(id);
    savePrefs(id, notif);
    unlockAudio();
    playSound(id);
  }

  function askNotifPermission() {
    try {
      if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    } catch { /* ignore */ }
  }

  function toggleNotif() {
    const n = !notif;
    setNotif(n);
    savePrefs(sound, n);
    if (n) askNotifPermission();
  }

  function openChat() {
    dismissHint();
    setPreview(null);
    setUnread(0);
    refreshOnline();
    setView('chat');
    setOpen(true);
  }

  // apelată când asistentul a terminat un răspuns
  function notifyReply(text: string) {
    if (soundRef.current !== 'off') playSound(soundRef.current);
    const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 90);
    const seen = openRef.current && viewRef.current === 'chat' && !document.hidden;
    if (!seen) {
      setUnread((n) => n + 1);
      setPreview(snippet);
    }
    if (document.hidden) {
      if (!titleRef.current) titleRef.current = document.title;
      document.title = `💬 Răspuns nou · ${titleRef.current}`;
      try {
        if (notifRef.current && 'Notification' in window && Notification.permission === 'granted') {
          const n = new Notification('VendorMilk', { body: snippet, tag: 'vm-chat' });
          n.onclick = () => { window.focus(); openChat(); n.close(); };
        }
      } catch { /* ignore */ }
    }
  }

  // când chatul e vizibil, ștergem notificările
  useEffect(() => {
    if (open && view === 'chat') { setUnread(0); setPreview(null); }
  }, [open, view]);

  // meniul de setări se închide când schimbi ecranul sau închizi panoul
  useEffect(() => { setMenuOpen(false); }, [open, view]);

  // revenirea în tab readuce titlul normal
  useEffect(() => {
    const restore = () => {
      if (!document.hidden && titleRef.current) {
        document.title = titleRef.current;
        titleRef.current = '';
      }
    };
    document.addEventListener('visibilitychange', restore);
    window.addEventListener('focus', restore);
    return () => {
      document.removeEventListener('visibilitychange', restore);
      window.removeEventListener('focus', restore);
    };
  }, []);

  // derulează automat la ultimul mesaj
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, chatBusy, chatErr, view]);

  async function sendChat(raw?: string) {
    const text = (raw ?? chatInput).trim();
    if (!text || chatBusy) return;
    unlockAudio();
    if (notifRef.current) askNotifPermission();
    setMenuOpen(false);
    setChatInput('');
    setChatErr(null);

    const next: ChatMsg[] = [...msgs, { role: 'user', content: text }];
    setMsgs([...next, { role: 'assistant', content: '' }]);
    setChatBusy(true);

    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-12), page: pathname }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        let m = 'Nu am putut obține un răspuns. Încearcă din nou sau sună-ne.';
        try { m = (await res.json()).error ?? m; } catch { /* ignore */ }
        throw new Error(m);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs((m) => {
          const c = [...m];
          c[c.length - 1] = { role: 'assistant', content: acc };
          return c;
        });
      }
      if (!acc.trim()) throw new Error('Nu am primit niciun răspuns. Încearcă din nou.');
      notifyReply(acc);
    } catch (e) {
      if (!ac.signal.aborted) setChatErr(e instanceof Error ? e.message : 'Ceva nu a mers. Încearcă din nou.');
    } finally {
      // scoatem balonul gol al asistentului dacă n-a venit nimic
      setMsgs((m) => (m.length && m[m.length - 1].role === 'assistant' && !m[m.length - 1].content ? m.slice(0, -1) : m));
      setChatBusy(false);
      abortRef.current = null;
    }
  }

  function stopChat() {
    abortRef.current?.abort();
  }

  // trece din chat în cererea de ofertă, cu mesajul deja completat din ce a scris omul
  function chatToForm() {
    const said = msgs.filter((m) => m.role === 'user').map((m) => m.content).join('\n').slice(0, 900);
    if (said && !form.message.trim()) set('message', said);
    openForm();
  }

  // starea „online" se calculează în browser (evită diferențe la hidratare) și se reîmprospătează
  useEffect(() => {
    refreshOnline();
    const t = setInterval(refreshOnline, 60_000);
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
    refreshOnline();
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

  // mesajul se deschide gata scris în WhatsApp; omul îl poate edita și apasă el „Trimite"
  function openWhatsApp() {
    let text = `Bună! Vă scriu de pe site-ul VendorMilk (${pathname}).`;

    const lines = msgs
      .filter((m) => m.content.trim())
      .slice(-6) // ultimele 6 mesaje
      .map((m) => {
        const t = m.content.replace(/\s+/g, ' ').trim();
        return m.role === 'user' ? `Eu: ${t.slice(0, 200)}` : `Asistent: ${t.slice(0, 150)}`;
      });

    if (lines.length) {
      text += `\n\nAm vorbit cu asistentul de pe site:\n${lines.join('\n')}`;
      text = text.slice(0, 1400); // linkurile prea lungi pot fi tăiate de unele aplicații
    } else {
      text += ' Aș dori informații despre automatele de lapte.';
    }

    window.open(`https://wa.me/${PHONE_DIGITS}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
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
    view === 'chat'
      ? 'Asistent AI VendorMilk'
      : view === 'done'
        ? 'Mesaj trimis'
        : view === 'form'
          ? step === 1 ? 'Ce te interesează?' : 'Cum te contactăm?'
          : 'Contactează-ne';
  const sub =
    view === 'chat'
      ? 'Întreabă orice despre automate și tancuri'
      : view === 'done'
        ? 'Mulțumim pentru mesaj'
        : view === 'form'
          ? `Pasul ${step} din 2`
          : online ? 'Echipa e disponibilă acum' : next ? `Echipa revine ${next}` : 'Alege cum preferi să vorbim';

  return (
    <div ref={root} className="vm-fab">
      <style>{`
        @keyframes fab-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes fab-draw{to{stroke-dashoffset:0}}
        @keyframes fab-dot{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-4px);opacity:1}}
        @keyframes fab-wiggle{0%,100%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(5deg)}}
        @keyframes fab-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
        @keyframes fab-drop{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion:reduce){.vm-fab *{animation:none!important;transition:none!important}}
      `}</style>

      {/* invitație */}
      {hint && !open && !preview && (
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

      {/* previzualizare răspuns nou, când panoul e închis */}
      {preview && !open && (
        <div
          className="fixed bottom-[max(1.75rem,env(safe-area-inset-bottom))] right-[4.75rem] z-50 w-[min(16rem,calc(100vw-7rem))] rounded-xl rounded-br-sm bg-white p-4 text-sm leading-relaxed text-[#17251F]/70 shadow-xl shadow-[#1E4D3B]/15 ring-1 ring-[#DDE3D7] sm:bottom-9 sm:right-[5.5rem]"
          style={{ animation: 'fab-pop .35s ease both' }}
          role="status"
        >
          <button type="button" onClick={() => setPreview(null)} aria-label="Închide" className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E4D3B] text-white">
            <Stroke d={ICON.close} className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={openChat} className="block text-left">
            <span className="block font-semibold text-[#1E4D3B]">Asistent VendorMilk</span>
            <span className="line-clamp-3">{preview}</span>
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
        className={`fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-[#FBFAF6] outline-none transition-all duration-300 ease-out sm:inset-auto sm:bottom-[6.25rem] sm:right-6 sm:h-auto sm:max-h-[min(80dvh,46rem)] sm:w-[420px] sm:origin-bottom-right sm:rounded-2xl sm:shadow-2xl sm:shadow-[#0d1f17]/30 sm:ring-1 sm:ring-[#1E4D3B]/10 lg:w-[460px] ${
          open
            ? 'visible translate-y-0 opacity-100 sm:scale-100'
            : 'invisible pointer-events-none translate-y-full opacity-0 sm:translate-y-0 sm:scale-95'
        }`}
      >
        {/* header */}
        <div className="relative shrink-0 overflow-hidden bg-[#1E4D3B] px-5 pb-7 pt-[max(1.25rem,env(safe-area-inset-top))] text-white sm:px-7 sm:pb-6 sm:pt-6">
          <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/[0.06]" aria-hidden />
          <span className="pointer-events-none absolute -right-2 -top-8 h-24 w-24 rounded-full bg-[#F4C542]/10" aria-hidden />
          <div className="flex items-start gap-2">
            {(view === 'form' || view === 'chat') && (
              <button type="button" onClick={goBack} aria-label="Înapoi" className="-ml-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 active:bg-white/15">
                <Stroke d={ICON.back} />
              </button>
            )}
            <div className="min-w-0 flex-1" key={`${view}-${step}`} style={enter()}>
              <p className="text-2xl font-semibold leading-tight tracking-tight">{title}</p>
              <p className="mt-2 flex items-center gap-2 text-[15px] leading-snug text-emerald-100/75 sm:text-sm">
                {view === 'menu' && online && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#4ADE80]" aria-hidden />
                )}
                {sub}
              </p>
            </div>
            {view === 'chat' && (
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Setări chat"
                aria-expanded={menuOpen}
                aria-haspopup="true"
                className={`-mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-white/10 active:bg-white/15 ${menuOpen ? 'bg-white/15' : ''}`}
              >
                <Stroke d={ICON.sliders} className="h-5 w-5" />
              </button>
            )}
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

        <div
          className={
            view === 'chat'
              ? 'relative flex min-h-0 flex-1 flex-col'
              : 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7 sm:px-7 sm:pb-7'
          }
        >
          {/* ───────── MENIU ───────── */}
          {view === 'menu' && (
            <div className="flex flex-col gap-5">
              {/* în afara programului: spunem clar când revenim și ce se poate face între timp */}
              {!online && next && (
                <div className="flex items-start gap-3 rounded-xl bg-[#EEF2EA] p-3.5" style={enter()} role="status">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#1E4D3B] ring-1 ring-[#DDE3D7]">
                    <Stroke d={ICON.clock} className="h-4 w-4" />
                  </span>
                  <p className="text-sm leading-snug text-[#17251F]/70">
                    <span className="block font-semibold text-[#17251F]">Acum suntem offline</span>
                    Revenim {next}. Până atunci poți întreba asistentul sau lăsa o cerere de ofertă.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-3">
                <button type="button" onClick={callNow} style={enter(0)} className={`group ${primaryBtn} min-h-16 text-lg sm:min-h-14 sm:text-base`}>
                  <span className="text-[#F4C542] transition group-hover:[animation:fab-wiggle_.6s_ease]">
                    <Stroke d={ICON.phone} className="h-5 w-5" />
                  </span>
                  Sună acum
                </button>

                <div className="divide-y divide-[#DDE3D7] overflow-hidden rounded-xl bg-white ring-1 ring-[#DDE3D7]" style={enter(1)}>
                  <button type="button" onClick={() => setView('chat')} className="group flex min-h-16 w-full items-center gap-4 px-4 py-3.5 text-left transition active:bg-[#EEF2EA] sm:hover:bg-[#F6F8F3]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1E4D3B] text-[#F4C542] transition group-hover:scale-110 group-hover:rotate-12">
                      <Stroke d={ICON.spark} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[15px] font-semibold text-[#17251F]">
                        Întreabă asistentul
                        <span className="rounded-md bg-[#F4C542] px-1.5 py-0.5 text-[10px] font-bold text-[#1E4D3B]">AI</span>
                      </span>
                      <span className="block text-sm text-[#17251F]/55">Răspunsuri imediate la întrebările tale</span>
                    </span>
                    <Stroke d={ICON.chevron} className="h-4 w-4 shrink-0 text-[#17251F]/30 transition group-hover:translate-x-0.5" />
                  </button>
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
                      className="group flex min-h-[5.25rem] flex-col items-start justify-center rounded-xl bg-white px-4 py-3 sm:min-h-[4.5rem] sm:px-3.5 sm:py-2.5 text-left ring-1 ring-[#DDE3D7] transition hover:-translate-y-0.5 hover:ring-[#1E4D3B]/50 active:scale-[.97]"
                    >
                      <span className="text-sm font-semibold text-[#17251F]">{t.id}</span>
                      <span className="text-xs text-[#17251F]/50">{t.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="flex items-center justify-center gap-1.5 text-xs text-[#17251F]/50" style={enter(7)}>
                <Stroke d={ICON.clock} className="h-3.5 w-3.5" /> Program: {scheduleLabel()}
              </p>
            </div>
          )}

          {/* ───────── CHAT AI ───────── */}
          {view === 'chat' && (
            <>
              <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7" aria-live="polite">
                <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[15px] leading-relaxed text-[#17251F] ring-1 ring-[#DDE3D7]" style={enter()}>
                  {CHAT_GREETING}
                </div>

                {msgs.length === 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {CHAT_SUGGESTIONS.map((s, i) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => sendChat(s)}
                        style={enter(i + 1)}
                        className="rounded-xl bg-white px-3.5 py-2.5 text-left text-sm font-medium text-[#1E4D3B] ring-1 ring-[#DDE3D7] transition hover:ring-[#1E4D3B]/50 active:scale-95"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {msgs.map((m, i) =>
                  m.role === 'user' ? (
                    <div key={i} className="ml-auto max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#1E4D3B] px-4 py-3 text-[15px] leading-relaxed text-white" style={enter()}>
                      {m.content}
                    </div>
                  ) : (
                    <div key={i} className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[15px] leading-relaxed text-[#17251F] ring-1 ring-[#DDE3D7]">
                      {m.content || (
                        <span className="flex items-center gap-1 py-1" aria-label="Asistentul scrie">
                          {[0, 1, 2].map((d) => (
                            <span key={d} className="h-1.5 w-1.5 rounded-full bg-[#1E4D3B]/50" style={{ animation: 'fab-dot 1.1s ease-in-out infinite', animationDelay: `${d * 0.15}s` }} />
                          ))}
                        </span>
                      )}
                    </div>
                  ),
                )}

                {chatErr && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                    {chatErr}
                  </p>
                )}
              </div>

              <div className="shrink-0 border-t border-[#DDE3D7] bg-[#FBFAF6] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-4">
                {/* după primul schimb de mesaje, oferim trecerea la om */}
                {msgs.length >= 2 && !chatBusy && (
                  <div className="mb-3 grid grid-cols-3 gap-2" style={enter()}>
                    <button type="button" onClick={chatToForm} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#1E4D3B] px-2 text-sm font-semibold text-white transition hover:bg-[#163A2C] active:scale-95">
                      <Stroke d={ICON.mail} className="h-4 w-4 shrink-0 text-[#F4C542]" /> Ofertă
                    </button>
                    <button type="button" onClick={openWhatsApp} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-white px-2 text-sm font-semibold text-[#128C4A] ring-1 ring-[#DDE3D7] transition hover:bg-[#EEF2EA] active:scale-95">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden><path d={WA_PATH} /></svg> WhatsApp
                    </button>
                    <button type="button" onClick={callNow} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-white px-2 text-sm font-semibold text-[#1E4D3B] ring-1 ring-[#DDE3D7] transition hover:bg-[#EEF2EA] active:scale-95">
                      <Stroke d={ICON.phone} className="h-4 w-4 shrink-0" /> Sună
                    </button>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendChat();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    className={`${input} flex-1`}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Scrie întrebarea ta…"
                    maxLength={500}
                    enterKeyHint="send"
                    autoComplete="off"
                    aria-label="Mesajul tău"
                  />
                  {chatBusy ? (
                    <button type="button" onClick={stopChat} aria-label="Oprește" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF2EA] text-[#1E4D3B] transition active:scale-95 sm:h-11 sm:w-11">
                      <span className="h-3.5 w-3.5 rounded-sm bg-[#1E4D3B]" />
                    </button>
                  ) : (
                    <button type="submit" disabled={!chatInput.trim()} aria-label="Trimite" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1E4D3B] text-[#F4C542] transition hover:bg-[#163A2C] active:scale-95 disabled:opacity-40 sm:h-11 sm:w-11">
                      <Stroke d={ICON.send} className="h-5 w-5" />
                    </button>
                  )}
                </form>
                <p className="mt-2.5 text-center text-[11px] leading-snug text-[#17251F]/45">
                  Asistent AI, poate greși. Pentru prețuri și detalii exacte vorbește cu echipa.  Powered by vendormilk.online
                </p>
              </div>

              {/* ───────── dropdown setări chat ───────── */}
              {menuOpen && (
                <>
                  {/* fundal transparent: click în afară închide meniul */}
                  <button type="button" aria-label="Închide setările" onClick={() => setMenuOpen(false)} className="absolute inset-0 z-10 cursor-default" />
                  <div
                    role="group"
                    aria-label="Setări chat"
                    className="absolute right-3 top-2 z-20 w-[min(17rem,calc(100%-1.5rem))] origin-top-right rounded-xl bg-white p-2 shadow-xl shadow-[#1E4D3B]/20 ring-1 ring-[#DDE3D7] sm:right-5"
                    style={{ animation: 'fab-drop .18s ease-out both' }}
                  >
                    <p className="flex items-center gap-1.5 px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wide text-[#17251F]/45">
                      <Stroke d={sound === 'off' ? ICON.mute : ICON.volume} className="h-3.5 w-3.5" /> Sunet notificare
                    </p>
                    <div role="radiogroup" aria-label="Sunet notificare">
                      {SOUNDS.map((s) => {
                        const active = sound === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => pickSound(s.id)}
                            className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-[#EEF2EA] active:bg-[#E4EADF] ${active ? 'font-semibold text-[#1E4D3B]' : 'font-medium text-[#17251F]/80'}`}
                          >
                            {s.label}
                            {active && <Stroke d={ICON.check} className="h-4 w-4 text-[#1E4D3B]" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="my-1.5 h-px bg-[#DDE3D7]" />

                    {(() => {
                      const sup = notifSupport();
                      const blocked = sup !== 'ok';
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={notif && !blocked}
                          disabled={blocked}
                          onClick={toggleNotif}
                          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-[#EEF2EA] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
                        >
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-[#17251F]/80">Notificări în browser</span>
                            <span className="block text-xs leading-snug text-[#17251F]/50">
                              {sup === 'denied'
                                ? 'Blocate din setările browserului'
                                : sup === 'none'
                                  ? 'Indisponibile pe acest dispozitiv'
                                  : 'Când ești pe alt tab'}
                            </span>
                          </span>
                          <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${notif && !blocked ? 'bg-[#1E4D3B]' : 'bg-[#DDE3D7]'}`} aria-hidden>
                            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${notif && !blocked ? 'left-[1.125rem]' : 'left-0.5'}`} />
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </>
              )}
            </>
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
                      className={`${input} min-h-44 resize-y sm:min-h-32`}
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

                  <div className="sticky bottom-0 -mx-5 -mb-1 flex flex-col gap-3 bg-gradient-to-t from-[#FBFAF6] via-[#FBFAF6] to-[#FBFAF6]/0 px-5 pb-1 pt-6 sm:-mx-7 sm:px-7">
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
        {/* punct verde: echipa e disponibilă acum (ascuns când ai mesaje necitite) */}
        {online && !open && unread === 0 && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-[#22C55E] ring-2 ring-white" aria-hidden />}
        {unread > 0 && !open && (
          <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white ring-2 ring-white" style={{ animation: 'fab-pop .35s ease both' }} aria-label={`${unread} mesaje noi`}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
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