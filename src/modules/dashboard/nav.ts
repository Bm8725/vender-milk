/**
 * src/modules/dashboard/nav.ts
 * Meniurile laterale: ce vede fiecare rol. Elementele cu `soon: true` apar dezactivate.
 */
import type { NavGroup } from '@/components/dashboard/nav-types';
import type { UserRole } from './types';

export function contNav(role: UserRole, openAlerts: number): NavGroup[] {
  const owner = role !== 'ORG_OPERATOR';
  const groups: NavGroup[] = [
    {
      title: 'Ferma ta',
      items: [
        { href: '/cont', label: 'Prezentare', icon: 'dashboard', exact: true },
        { href: '/cont/automate', label: 'Automate', icon: 'machine' },
        { href: '/cont/alerte', label: 'Alerte', icon: 'bell', badge: openAlerts },
      ],
    },
  ];
  if (owner) {
    groups.push({
      title: 'Afacere',
      items: [
        { href: '/cont/vanzari', label: 'Vânzări', icon: 'chart' },
        { href: '/cont/comenzi', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
        { href: '/cont/echipa', label: 'Echipă', icon: 'users', soon: true },
        { href: '/cont/setari', label: 'Setări fermă', icon: 'settings', soon: true },
      ],
    });
  }
  return groups;
}

export function adminNav(counts: { pendingApprovals: number; openAlerts: number }): NavGroup[] {
  return [
    {
      title: 'Rețea',
      items: [
        { href: '/admin', label: 'Prezentare', icon: 'dashboard', exact: true },
        { href: '/admin/automate', label: 'Automate', icon: 'machine' },
        { href: '/admin/iot', label: 'IoT live', icon: 'pulse', badge: counts.openAlerts },
        { href: '/admin/fermieri', label: 'Fermieri', icon: 'building' },
      ],
    },
    {
      title: 'Business',
      items: [
        { href: '/admin/oferte', label: 'Cereri de ofertă', icon: 'file', soon: true },
        { href: '/admin/comenzi', label: 'Comenzi și facturi', icon: 'receipt', soon: true },
        { href: '/admin/produse', label: 'Catalog produse', icon: 'box', soon: true },
      ],
    },
    {
      title: 'Administrare',
      items: [{ href: '/admin/cereri', label: 'Cereri administrator', icon: 'shield', badge: counts.pendingApprovals }],
    },
  ];
}