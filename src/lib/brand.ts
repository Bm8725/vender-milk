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

  // Date firmă (apar în footer)
  legalName: 'Denumire Firmă SRL', // TODO
  cui: 'RO00000000', // TODO
  regCom: 'J00/0000/0000', // TODO

  contact: {
    phone: '+40 700 000 000', // TODO
    phoneHref: 'tel:+40700000000', // TODO
    email: 'contact@vender-mlk.ro', // TODO
    address: 'Strada Exemplu 1, Localitate, Județ', // TODO
    schedule: 'Luni – Vineri, 08:00 – 17:00',
  },

  // Rețele sociale: apar în footer doar cele cu adresă completată.
  // Exemplu: { label: 'LinkedIn', href: 'https://www.linkedin.com/company/...' }
  social: [] as { label: string; href: string }[],

  // true = afișează în footer linkurile ANPC / SAL / SOL (necesare dacă vinzi online către consumatori).
  // Verifică adresele de mai jos înainte de a le activa.
  consumerLinks: false,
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

/** Coloanele din footer (coloana „Legal” se adaugă automat din legalLinks) */
export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'Produse',
    links: [
      { label: 'Automate de lapte', href: '/produse?categorie=automate' },
      { label: 'Tancuri de răcire', href: '/produse?categorie=tancuri' },
      { label: 'Consumabile', href: '/produse?categorie=consumabile' },
      { label: 'Piese de schimb', href: '/produse?categorie=piese' },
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
    title: 'Portal client',
    links: [
      { label: 'Autentificare', href: '/login' },
      { label: 'Creează cont', href: '/inregistrare' },
      { label: 'Cere ofertă', href: '/cerere-oferta' },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: 'Termeni și condiții', href: '/termeni' },
  { label: 'Confidențialitate', href: '/confidentialitate' },
  { label: 'Politica cookie', href: '/cookie' },
];

/** Meniul de pe telefon: elementele cu `children` se deschid ca un acordeon. */
export type NavItem = {
  label: string;
  href?: string; // dacă lipsește, rândul doar deschide sub-elementele
  icon: 'home' | 'box' | 'map' | 'building' | 'info' | 'book' | 'phone';
  children?: NavLink[];
};

export const mobileNav: NavItem[] = [
  { label: 'Acasă', href: '/', icon: 'home' },
  {
    label: 'Produse',
    href: '/produse',
    icon: 'box',
    children: [
      { label: 'Toate produsele', href: '/produse' },
      { label: 'Automate de lapte', href: '/produse?categorie=automate' },
      { label: 'Tancuri de răcire', href: '/produse?categorie=tancuri' },
      { label: 'Consumabile', href: '/produse?categorie=consumabile' },
      { label: 'Piese de schimb', href: '/produse?categorie=piese' },
    ],
  },
  { label: 'Rețea automate', href: '/retea', icon: 'map' },
  {
    label: 'Companie',
    icon: 'building',
    children: [
      { label: 'Despre noi', href: '/despre' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
    ],
  },
];

/** Linkuri pentru protecția consumatorului (folosite dacă brand.consumerLinks = true) */
export const consumerLinks: NavLink[] = [
  { label: 'ANPC', href: 'https://anpc.ro/' },
  { label: 'SAL', href: 'https://anpc.ro/ce-este-sal/' },
  { label: 'SOL', href: 'https://ec.europa.eu/consumers/odr' },
];