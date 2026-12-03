/**
 * src/lib/session.ts
 * Legătura dintre contul din Neon Auth și utilizatorul din baza ta de date (Prisma).
 *
 * REGULI DE SIGURANȚĂ:
 *  - Rolul NU vine niciodată din formular. Clientul poate cere doar „fermier” sau „admin”.
 *  - „admin” creează un cont PENDING (rolul rămâne neschimbat) până îl aprobă un SUPER_ADMIN.
 *  - SUPER_ADMIN automat, doar pentru emailurile din ADMIN_EMAILS și doar dacă emailul e verificat.
 */
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export type Intent = 'fermier' | 'admin';

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/**
 * Întoarce utilizatorul din baza de date pentru sesiunea curentă.
 * Dacă nu există încă (prima autentificare), îl creează în funcție de `intent`.
 * `intent` contează doar la creare; după aceea e ignorat.
 */
export async function getAppUser(intent?: Intent) {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;

  const email = session.user.email.trim().toLowerCase();
  const verified = session.user.emailVerified === true;
  const isBootstrapAdmin = verified && ADMIN_EMAILS.includes(email);

  let user = await db.user.findUnique({ where: { email } });

  if (!user) {
    const wantsAdmin = intent === 'admin' && !isBootstrapAdmin;
    try {
      user = await db.user.create({
        data: {
          id: session.user.id,
          email,
          fullName: session.user.name || null,
          role: isBootstrapAdmin ? 'SUPER_ADMIN' : 'ORG_OWNER',
          approvalStatus: wantsAdmin ? 'PENDING' : 'APPROVED',
          requestedRole: wantsAdmin ? 'SUPER_ADMIN' : null,
          approvedAt: isBootstrapAdmin ? new Date() : null,
        },
      });
    } catch {
      // două cereri simultane: cealaltă a creat deja rândul
      user = await db.user.findUnique({ where: { email } });
    }
  } else if (isBootstrapAdmin && user.role !== 'SUPER_ADMIN') {
    user = await db.user.update({
      where: { id: user.id },
      data: { role: 'SUPER_ADMIN', approvalStatus: 'APPROVED', approvedAt: new Date() },
    });
  }

  return user;
}

/** Pentru paginile din /cont: cere sesiune + cont aprobat. */
export async function requireAppUser() {
  const user = await getAppUser();
  if (!user) redirect('/login');
  if (user.approvalStatus !== 'APPROVED') redirect('/in-asteptare');
  return user;
}

/** Pentru paginile din /admin: doar SUPER_ADMIN aprobat. */
export async function requireSuperAdmin() {
  const user = await requireAppUser();
  if (user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}