/**
 * src/lib/admin-guard.ts
 * Doar SUPER_ADMIN aprobat are acces la paginile de vânzări.
 */
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email;
  if (!email) redirect('/login');
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.role !== 'SUPER_ADMIN' || user.approvalStatus !== 'APPROVED') redirect('/');
  return user;
}