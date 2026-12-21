'use server';

/**
 * src/app/(cont)/admin/social/actions.ts
 * Salvează rețelele sociale din footer. Doar Super Admin (verificat din nou aici,
 * pentru că acțiunile de server sunt endpoint-uri publice).
 */
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { NETWORKS, sanitizeSocialUrl } from '@/lib/social';

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user) redirect('/login');
  if (user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}

/** Același mecanism de toast ca în pagina de admin (cookie vm_flash, citit de ActionToast). */
async function flash(kind: 'ok' | 'err', text: string) {
  const jar = await cookies();
  jar.set(
    'vm_flash',
    JSON.stringify({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind, text }),
    { path: '/', maxAge: 30, httpOnly: false, sameSite: 'lax' },
  );
  revalidatePath('/admin');
}

export async function saveSocialLinks(formData: FormData) {
  await requireSuperAdmin();

  const rows: { network: string; url: string; enabled: boolean; sortOrder: number }[] = [];
  const problems: string[] = [];

  NETWORKS.forEach((n, i) => {
    const rawUrl = String(formData.get(`${n.id}_url`) ?? '').trim();
    const enabled = formData.get(`${n.id}_enabled`) === 'on';

    if (rawUrl && !sanitizeSocialUrl(n.id, rawUrl)) {
      problems.push(`${n.label}: linkul trebuie să înceapă cu https:// și să fie de pe ${n.hosts[0]}.`);
    } else if (enabled && !rawUrl) {
      problems.push(`${n.label}: adaugă un link înainte să o activezi.`);
    }
    rows.push({ network: n.id, url: rawUrl, enabled, sortOrder: i + 1 });
  });

  // Nu salvăm nimic dacă ceva e greșit, ca să nu rămână o stare pe jumătate.
  if (problems.length > 0) return flash('err', problems.join(' '));

  await db.$transaction(
    rows.map((r) =>
      db.socialLink.upsert({
        where: { network: r.network },
        update: { url: r.url, enabled: r.enabled, sortOrder: r.sortOrder },
        create: r,
      }),
    ),
  );

  // Footerul e în layout: îl reîmprospătăm peste tot, imediat.
  revalidatePath('/', 'layout');
  await flash('ok', 'Rețelele sociale au fost salvate. Footerul s-a actualizat.');
}