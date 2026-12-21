'use client';

import { useState } from 'react';

export default function ConfirmDelete({
  action,
  label = 'Șterge',
  message = 'Ești sigur că vrei să ștergi?',
  className = '',
}: {
  action: () => Promise<void>;
  label?: string;
  message?: string;
  className?: string;
}) {
  const [pending, setPending] = useState(false);

  return (
    <form
      action={async () => {
        if (!window.confirm(message)) return;
        setPending(true);
        try {
          await action();
        } finally {
          setPending(false);
        }
      }}
    >
      <button
        type="submit"
        disabled={pending}
        className={className}
        aria-label={label}
      >
        {pending ? 'Se șterge…' : label}
      </button>
    </form>
  );
}
