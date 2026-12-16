'use client';

/**
 * src/components/site/PayButton.tsx
 * Buton de submit cu stare de loading. Trebuie să fie în interiorul <form>.
 */
import { useFormStatus } from 'react-dom';

export default function PayButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="relative flex w-full items-center justify-center gap-2 bg-slate-900 px-4 py-3.5 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
          <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
      {pending ? 'Processing…' : 'Place order'}
    </button>
  );
}