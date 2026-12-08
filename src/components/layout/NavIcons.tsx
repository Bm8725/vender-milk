/**
 * src/components/layout/NavIcons.tsx
 * Iconițele din navigare. Când `active` e adevărat, iconița devine „plină” și mai groasă, ca în aplicațiile native.
 */
export type NavIconName =
  | 'home' | 'box' | 'map' | 'user' | 'quote' | 'grid'
  | 'info' | 'book' | 'phone' | 'mail' | 'logout' | 'x' | 'chevron' | 'building' | 'arrow';

const paths: Record<NavIconName, { d: React.ReactNode; fill?: boolean }> = {
  home: { fill: true, d: <path d="M3.5 10.8L12 3.5l8.5 7.3V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" /> },
  box: { d: (<><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /></>) },
  map: { fill: true, d: (<><path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>) },
  user: { fill: true, d: (<><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5z" /></>) },
  quote: { d: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M12 11.5v6M9 14.5h6" /></>) },
  grid: { d: (<><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>) },
  info: { d: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.8v.2" /></>) },
  book: { d: (<><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5z" /><path d="M5 20.5A1.5 1.5 0 0 0 6.5 22H19v-3M9 8h6M9 12h6" /></>) },
  phone: { d: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" /> },
  mail: { d: (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></>) },
  logout: { d: <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9" /> },
  x: { d: <path d="M6 6l12 12M18 6L6 18" /> },
  chevron: { d: <path d="M6 9l6 6 6-6" /> },
  building: { d: (<><path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10M3 21h18M9 7h3M9 11h3M9 15h3" /></>) },
  arrow: { d: <path d="M5 12h14M13 6l6 6-6 6" /> },
};

export function NavIcon({
  name,
  active = false,
  className = 'h-6 w-6',
}: {
  name: NavIconName;
  active?: boolean;
  className?: string;
}) {
  const p = paths[name];
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active && p.fill ? 'currentColor' : 'none'}
      fillOpacity={active && p.fill ? 0.18 : undefined}
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {p.d}
    </svg>
  );
}