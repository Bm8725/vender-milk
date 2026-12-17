'use client';

/**
 * src/components/site/CookieNotice.tsx
 * Iconiță permanentă stânga jos. Click → se deschide panoul cu detalii + opțiuni.
 * Doar cookie-uri esențiale (nu e nevoie de consimțământ).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';

const KEY = 'vm_notice_v1';

export default function CookieNotice() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(true);

  useEffect(() => {
    try {
      setSeen(!!localStorage.getItem(KEY));
    } catch {
      setSeen(false);
    }
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setSeen(true);
    setOpen(false);
  }

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {/* Icon button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Cookie settings"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-900/20 transition hover:scale-105 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* Cookie shape */}
          <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5z" />
          <circle cx="8.5" cy="10" r="1" fill="currentColor" />
          <circle cx="12" cy="14.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="9" r="1" fill="currentColor" />
        </svg>
        {!seen && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="absolute bottom-14 left-0 w-[min(92vw,320px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-slate-900">Cookie settings</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            We only use essential cookies for the shopping cart and sign-in. No advertising or tracking cookies.
          </p>

          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <Link href="/politica-cookie" className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700">
              Cookie policy
            </Link>
            <Link href="/politica-confidentialitate" className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700">
              Privacy policy
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[11px] text-slate-500">Essential only</span>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}