'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton({
  children,
  className,
  formAction,
  name,
  value,
  formNoValidate,
}: {
  children: React.ReactNode;
  className?: string;
  formAction?: (formData: FormData) => void;
  name?: string;
  value?: string;
  formNoValidate?: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      formAction={formAction}
      name={name}
      value={value}
      formNoValidate={formNoValidate}
      disabled={pending}
      className={className}
    >
      {pending ? (
        <span className="flex items-center gap-2">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Updating…
        </span>
      ) : (
        children
      )}
    </button>
  );
}