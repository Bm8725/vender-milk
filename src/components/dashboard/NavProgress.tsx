'use client';

/**
 * src/components/dashboard/NavProgress.tsx
 * Bară subțire de progres sus + conținutul se estompează ușor cât se încarcă o pagină nouă.
 * Pornește la clic pe un link intern și se oprește când se schimbă ruta sau parametrii.
 */

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

type Phase = 'idle' | 'loading' | 'done';

export default function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [phase, setPhase] = useState<Phase>('idle');
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  // ruta s-a schimbat -> terminăm bara
  useEffect(() => {
    clearTimers();
    document.body.removeAttribute('data-nav-pending');
    setPhase((p) => (p === 'loading' ? 'done' : p));
    timers.current.push(window.setTimeout(() => setPhase('idle'), 600));
  }, [pathname, search]);

  // clic pe link intern -> pornim bara
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;

      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname + url.search === window.location.pathname + window.location.search) return;

      clearTimers();
      setPhase('loading');
      document.body.setAttribute('data-nav-pending', '1');
      // siguranță: dacă ceva rămâne blocat, oprim indicatorul după 12 secunde
      timers.current.push(
        window.setTimeout(() => {
          setPhase('idle');
          document.body.removeAttribute('data-nav-pending');
        }, 12000),
      );
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      clearTimers();
      document.body.removeAttribute('data-nav-pending');
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <div
        className={`h-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.6)] ${
          phase === 'loading' ? 'vm-bar-load' : phase === 'done' ? 'vm-bar-done' : 'opacity-0'
        }`}
      />
    </div>
  );
}