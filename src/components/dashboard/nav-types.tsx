/**
 * src/components/dashboard/nav-types.ts
 */
import type { DIconName } from './icons';

export type NavItem = {
  href: string;
  label: string;
  icon: DIconName;
  exact?: boolean;
  badge?: number;
  /** apare dezactivat, cu „curând” */
  soon?: boolean;
};

export type NavGroup = { title?: string; items: NavItem[] };

export type ShellUser = { name: string | null; email: string; roleLabel: string };