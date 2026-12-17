'use client';

/**
 * src/components/site/CookieNotice.tsx
 * Banner cookie – Accept / Reject, responsive, stil modern.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';

const KEY = 'vm_cookie_consent_v1';

type Consent = 'accepted' | 'rejected' | null;

export default function CookieNotice() {
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState<Consent>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as Consent;
      if (saved === 'accepted' || saved === 'rejected') {
        setConsent(saved);
      } else {
        // Pe mobil deschide automat prima dată
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, []);

  function save(value: 'accepted' | 'rejected') {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* ignore */
    }
    setConsent(value);
    setOpen(false);
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 sm:right-auto">
      {/* Cookie icon button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Cookie settings"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-900/25 transition active:scale-95 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5z" />
          <circle cx="8.5" cy="10" r="1" fill="currentColor" />
          <circle cx="12" cy="14.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="9" r="1" fill="currentColor" />
        </svg>
        {consent === null && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-orange-500 ring-2 ring-white" />
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="absolute bottom-16 left-0 w-full max-w-[360px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xl shadow-slate-900/20 backdrop-blur-sm sm:w-[360px]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5z" />
                  <circle cx="8.5" cy="10" r="0.8" fill="currentColor" />
                  <circle cx="12" cy="14.5" r="0.8" fill="currentColor" />
                  <circle cx="15.5" cy="9" r="0.8" fill="currentColor" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-900">Cookie settings</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Essential cookies are always on (cart & sign-in). Analytics and marketing cookies are optional.
          </p>

          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <Link
              href="/politica-cookie"
              className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700"
            >
              Cookie policy
            </Link>
            <Link
              href="/politica-confidentialitate"
              className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700"
            >
              Privacy policy
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => save('rejected')}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700 transition active:scale-[0.98] hover:bg-slate-50"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => save('accepted')}
              className="rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white transition active:scale-[0.98] hover:bg-slate-800"
            >
              Accept
            </button>
          </div>

          {consent && (
            <p className="mt-2.5 text-center text-[11px] text-slate-400">
              Current choice: {consent === 'accepted' ? 'Accepted' : 'Rejected'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}