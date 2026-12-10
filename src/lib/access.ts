/**
 * src/modules/dashboard/access.ts
 * Cine ce are voie să vadă. Orice interogare din /cont trece prin `scopeFor`, deci
 * fermierul și angajatul văd DOAR aparatele propriei ferme.
 */
import type { Scope, UserRole } from '@/modules/dashboard/types';

type AccessUser = { role: UserRole; organizationId: string | null };

export function scopeFor(user: AccessUser): Scope {
  if (user.role === 'SUPER_ADMIN') return { all: true };
  if (!user.organizationId) throw new Error('Contul nu este asociat unei ferme.');
  return { organizationId: user.organizationId };
}

/** Banii (vânzări, comenzi, facturi) îi vede doar proprietarul și administratorul. */
export const canSeeMoney = (user: AccessUser) => user.role !== 'ORG_OPERATOR';

export const isOwnerOrAdmin = canSeeMoney;