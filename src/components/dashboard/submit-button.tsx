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
  name,
  value,
  disabled,
  pressed,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
  pressed?: boolean;
}) {
  const { pending, data } = useFormStatus();
  // Spinner doar pe butonul apăsat (când sunt mai multe butoane în același formular)
  const mine = pending && (!name || data?.get(name) === value);

  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      aria-busy={mine}
      aria-pressed={pressed}
      className={`${className} transition duration-150 ease-out active:scale-[0.97] active:brightness-95 disabled:cursor-not-allowed disabled:opacity-60 ${
        pending ? 'cursor-wait' : ''
      }`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        {mine && <Spinner />}
        {mine && pendingText ? pendingText : children}
      </span>
    </button>
  );
}