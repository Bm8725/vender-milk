'use client';

import { useFormStatus } from 'react-dom';

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SubmitButton({
  children,
  pendingText,
  className = '',
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${className} transition duration-150 ease-out active:scale-[0.97] active:brightness-95 disabled:cursor-wait disabled:opacity-70`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        {pending && <Spinner />}
        {pending && pendingText ? pendingText : children}
      </span>
    </button>
  );
}