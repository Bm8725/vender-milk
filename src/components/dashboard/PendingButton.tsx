'use client';

/**
 * src/components/dashboard/PendingButton.tsx
 * Buton de submit pentru formulare cu server action: se dezactivează și arată un spinner cât rulează acțiunea.
 */

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

export default function PendingButton({
  children,
  pendingText = 'Se procesează…',
  className = '',
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${className} ${pending ? 'cursor-wait opacity-70' : ''}`}
    >
      {pending && (
        <svg
          viewBox="0 0 24 24"
          className="mr-2 inline h-4 w-4 animate-spin align-[-2px]"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
      {pending ? pendingText : children}
    </button>
  );
}