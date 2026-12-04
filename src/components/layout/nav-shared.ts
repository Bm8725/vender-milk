/**
 * src/components/layout/nav-shared.ts
 * Tipuri și ajutoare folosite de bara de sus, bara de jos (mobil) și meniul „Mai mult”.
 */
export type NavUser = { name: string | null; email: string };

export function initials(user: NavUser) {
  const parts = (user.name || user.email).trim().split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function pathActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}