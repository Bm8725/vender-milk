/**
 * src/components/auth/LogoutButton.tsx
 * Înlocuiește vechiul src/app/(cont)/cont/LogoutButton.tsx (care avea cod de rută lipit în el).
 */
'use client';

import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className="px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-red-600 bg-slate-100 hover:bg-red-50 rounded-xl transition"
    >
      Deconectare
    </button>
  );
}