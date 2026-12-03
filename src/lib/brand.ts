/**
 * src/lib/brand.ts
 * Datele de brand și linkurile site-ului, într-un singur loc.
 * ⚠ Valorile marcate TODO sunt exemple: înlocuiește-le cu cele reale.
 */
export const brand = {
  name: 'Vender-MLK',
  tagline: 'Automate de lapte proaspăt, de la fermă direct la client',
  description:
    'Producem și închiriem automate de lapte cu răcire, plată cu cardul și monitorizare în timp real, pentru fermieri care vor să vândă direct.',
  legalName: 'TODO Denumire SRL', // TODO
  cui: 'TODO CUI', // TODO
  contact: {
    phone: '+40 700 000 000', // TODO
    phoneHref: 'tel:+40700000000', // TODO
    email: 'contact@vender-mlk.ro', // TODO
    address: 'TODO Strada, Număr, Localitate, Județ', // TODO
    schedule: 'Luni – Vineri, 08:00 – 17:00',
  },
} as const;

export type NavLink = { label: string; href: string };

/** Linkurile din bara de sus */
export const navLinks: NavLink[] = [
  { label: 'Produse', href: '/produse' },
  { label: 'Rețea automate', href: '/retea' },
  { label: 'Despre noi', href: '/despre' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

export const ctaLink: NavLink = { label: 'Cere ofertă', href: '/cerere-oferta' };

/** Coloanele din footer */
export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'Produse',
    links: [
      { label: 'Automate de lapte', href: '/produse' },
      { label: 'Tancuri de răcire', href: '/produse' },
      { label: 'Consumabile', href: '/produse' },
      { label: 'Piese de schimb', href: '/produse' },
    ],
  },
  {
    title: 'Companie',
    links: [
      { label: 'Despre noi', href: '/despre' },
      { label: 'Rețea automate', href: '/retea' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Cont',
    links: [
      { label: 'Autentificare', href: '/login' },
      { label: 'Creează cont', href: '/inregistrare' },
      { label: 'Cere ofertă', href: '/cerere-oferta' },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: 'Termeni și condiții', href: '/termeni' },
  { label: 'Politica de confidențialitate', href: '/confidentialitate' },
  { label: 'Politica cookie', href: '/cookie' },
];