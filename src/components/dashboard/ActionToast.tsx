'use client';

/**
 * src/components/dashboard/ActionToast.tsx
 * Mesaj scurt după o acțiune de server (ex. „Fermă suspendată”).
 * Mesajul vine dintr-un cookie scurt `vm_flash`, setat în acțiune și citit în pagină.
 */

import { useEffect, useRef, useState } from 'react';

type Flash = { id: string; kind: 'ok' | 'err'; text: string };

export default function ActionToast({ flash }: { flash?: string }) {
  const [toast, setToast] = useState<Flash | null>(null);
  const [show, setShow] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (!flash) return;

    let parsed: Flash | null = null;
    try {
      parsed = JSON.parse(flash) as Flash;
    } catch {
      return;
    }
    if (!parsed?.id || !parsed.text) return;

    // ștergem cookie-ul ca mesajul să nu apară din nou la următoarea încărcare
    document.cookie = 'vm_flash=; Max-Age=0; Path=/; SameSite=Lax';

    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];

    setToast(parsed);
    setShow(false);
    timers.current.push(window.setTimeout(() => setShow(true), 20));
    timers.current.push(window.setTimeout(() => setShow(false), 4500));
    timers.current.push(window.setTimeout(() => setToast(null), 4900));
  }, [flash]);

  useEffect(() => {
    const list = timers;
    return () => list.current.forEach((t) => window.clearTimeout(t));
  }, []);

  if (!toast) return null;
  const ok = toast.kind === 'ok';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      role="status"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
          show ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        } ${ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-900'}`}
      >
        <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {ok ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M12 8v5M12 17h.01" />}
        </svg>
        <span className="min-w-0 break-words">{toast.text}</span>
        <button
          type="button"
          onClick={() => {
            setShow(false);
            window.setTimeout(() => setToast(null), 300);
          }}
          className="-mr-1 -mt-0.5 shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100"
          aria-label="Închide mesajul"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}