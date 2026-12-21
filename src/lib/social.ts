/**
 * src/lib/social.ts
 * Rețelele sociale din footer, citite din Prisma (tabelul SocialLink).
 * Modificările din dashboard apar imediat: acțiunea de salvare face revalidatePath('/', 'layout').
 */
import { db } from '@/lib/db';

export type NetworkId = 'facebook' | 'instagram' | 'youtube' | 'tiktok';

export type SocialLink = {
  network: NetworkId;
  url: string;
  enabled: boolean;
};

// Ordinea de afișare și domeniile permise pentru fiecare rețea.
export const NETWORKS: { id: NetworkId; label: string; hosts: string[]; placeholder: string }[] = [
  { id: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'fb.com'], placeholder: 'https://facebook.com/numele-paginii' },
  { id: 'instagram', label: 'Instagram', hosts: ['instagram.com'], placeholder: 'https://instagram.com/contul-tau' },
  { id: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'youtu.be'], placeholder: 'https://youtube.com/@canalul-tau' },
  { id: 'tiktok', label: 'TikTok', hosts: ['tiktok.com'], placeholder: 'https://tiktok.com/@contul-tau' },
];

/**
 * Acceptă doar https și doar domeniul rețelei respective (inclusiv subdomenii, ex. www.).
 * Returnează URL-ul curățat sau null. Blochează javascript:, data: și domenii străine.
 */
export function sanitizeSocialUrl(network: NetworkId, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const meta = NETWORKS.find((n) => n.id === network);
  if (!meta) return null;
  const host = u.hostname.toLowerCase();
  return meta.hosts.some((h) => host === h || host.endsWith(`.${h}`)) ? u.toString() : null;
}

/** Toate rețelele, în ordinea din NETWORKS; cele care nu au rând în baza de date apar oprite. */
export async function getAllSocialLinks(): Promise<SocialLink[]> {
  const rows = await db.socialLink.findMany();
  const byId = new Map(rows.map((r) => [r.network, r]));
  return NETWORKS.map((n) => {
    const r = byId.get(n.id);
    return { network: n.id, url: r?.url ?? '', enabled: r?.enabled ?? false };
  });
}

/** Pentru footer: doar rețelele pornite, cu link valid. */
export async function getVisibleSocialLinks(): Promise<SocialLink[]> {
  try {
    const all = await getAllSocialLinks();
    return all.filter((l) => l.enabled && sanitizeSocialUrl(l.network, l.url));
  } catch {
    // Dacă baza de date nu răspunde, footerul se afișează fără rețele, nu cade pagina.
    return [];
  }
}