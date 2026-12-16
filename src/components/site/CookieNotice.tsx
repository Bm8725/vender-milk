'use client';

/**
 * src/components/site/CookieNotice.tsx
 * Notificare scurtă: site-ul folosește DOAR cookie-uri esențiale (coș, autentificare).
 * Pentru cookie-uri esențiale nu e nevoie de consimțământ, deci nu există „Accept / Reject”.
 *
 * IMPORTANT: dacă adaugi vreodată analytics cu cookie-uri, publicitate sau embed-uri terțe
 * (Google Analytics, Meta Pixel, YouTube etc.), înlocuiește acest notice cu un banner de
 * consimțământ real (Accept / Refuză, fără încărcarea scripturilor înainte de acord).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';

const KEY = 'vm_notice_v1';

export default function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignorat: dacă storage e blocat, notice-ul reapare la următoarea vizită */
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600">
          We use only essential cookies (shopping cart and sign-in). We do not use advertising or
          tracking cookies.{' '}
          <Link href="/politica-cookie" className="font-medium text-slate-900 underline underline-offset-2">
            Cookie policy
          </Link>{' '}
          ·{' '}
          <Link href="/politica-confidentialitate" className="font-medium text-slate-900 underline underline-offset-2">
            Privacy policy
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 bg-slate-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          OK
        </button>
      </div>
    </div>
  );
}