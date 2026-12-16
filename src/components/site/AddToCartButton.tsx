'use client';

/**
 * src/components/site/AddToCartButton.tsx
 * Buton de submit pentru formularul „Add to cart”. Trebuie să fie în interiorul <form>.
 * Stări: normal → „Adding…” (spinner) → „Added” (verde, 2.5 s) → normal.
 * `addedKey` se schimbă la fiecare adăugare (vine din ?adaugat=<timestamp>), ca animația
 * să pornească și la a doua adăugare consecutivă.
 */
import { useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';

type Props = {
  addedKey?: string | null;
  variant?: 'full' | 'compact' | 'block';
  label?: string;
};

export default function AddToCartButton({
  addedKey = null,
  variant = 'full',
  label = 'Add to cart',
}: Props) {
  const { pending } = useFormStatus();
  const [showAdded, setShowAdded] = useState(false);

  useEffect(() => {
    if (!addedKey) return;
    setShowAdded(true);
    const t = setTimeout(() => setShowAdded(false), 2500);
    return () => clearTimeout(t);
  }, [addedKey]);

  const size =
    variant === 'full'
      ? 'h-12 flex-1 px-5'
      : variant === 'block'
        ? 'w-full px-4 py-2.5'
        : 'px-4 py-2.5';
  const tone = showAdded && !pending
    ? 'bg-emerald-600 text-white'
    : 'bg-slate-900 text-white hover:bg-slate-800';

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`inline-flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-wider transition-colors duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-80 ${size} ${tone}`}
    >
      {pending ? (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
          <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : showAdded ? (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      ) : null}
      <span aria-live="polite">{pending ? 'Adding…' : showAdded ? 'Added' : label}</span>
    </button>
  );
}