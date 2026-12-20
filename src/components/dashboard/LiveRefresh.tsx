'use client';

/**
 * src/components/dashboard/LiveRefresh.tsx
 * Reîncarcă datele paginii la fiecare `seconds` secunde (fără să piardă ce ai tastat sau ce ai deschis).
 * - se oprește cât timp tabul e ascuns și se actualizează imediat când te întorci
 * - nu încearcă nimic dacă ești offline
 * - butonul face actualizarea pe loc
 */

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

const fmtTime = (d: Date) =>
  d.toLocaleTimeString('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function LiveRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [last, setLast] = useState<Date | null>(null);
  const lastRef = useRef(Date.now());

  const refresh = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    lastRef.current = Date.now();
    startTransition(() => {
      router.refresh();
    });
  }, [router]);

  // ora ultimei actualizări: se arată doar după montare (evită diferențe la hidratare)
  useEffect(() => {
    setLast(new Date());
  }, []);
  useEffect(() => {
    if (!pending) setLast(new Date());
  }, [pending]);

  useEffect(() => {
    const ms = Math.max(10, seconds) * 1000;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, ms);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRef.current > ms) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [seconds, refresh]);

  return (
    <button
      type="button"
      onClick={refresh}
      aria-label="Actualizează acum"
      title="Actualizează acum"
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 active:scale-95"
    >
      {pending ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 animate-spin text-blue-600" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : (
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      )}
      <span className="tabular-nums">Live{last ? ` · ${fmtTime(last)}` : ''}</span>
    </button>
  );
}