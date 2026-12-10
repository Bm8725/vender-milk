/**
 * src/components/dashboard/SubmitButton.tsx
 * Buton de formular care se dezactivează cât timp se trimite.
 */
'use client';

import { useFormStatus } from 'react-dom';

export default function SubmitButton({
  children, pendingText = 'Se salvează...', className,
}: { children: React.ReactNode; pendingText?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}