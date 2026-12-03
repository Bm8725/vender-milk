/**
 * src/components/site/icons.tsx
 * Iconițe simple (SVG inline), fără bibliotecă externă.
 */
export type IconName =
  | 'thermo' | 'card' | 'pulse' | 'bell' | 'shield' | 'users' | 'drop' | 'tank'
  | 'box' | 'wrench' | 'map' | 'arrow' | 'check' | 'plus' | 'machine';

const paths: Record<IconName, React.ReactNode> = {
  thermo: <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z" />,
  card: (<><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6.5 15h4" /></>),
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  bell: (<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  shield: (<><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>),
  users: (<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.8 0 5 2.2 5 5" /></>),
  drop: <path d="M12 2.5s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11z" />,
  tank: (<><rect x="5" y="3" width="14" height="15" rx="4" /><path d="M5 9h14M9 18v3M15 18v3" /></>),
  box: (<><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /></>),
  wrench: <path d="M14 7l3-3a4 4 0 0 1-5 5L5 16a2 2 0 0 0 3 3l7-7a4 4 0 0 0 5-5l-3 3-3-1-1-3z" />,
  map: (<><path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  machine: (<><rect x="5" y="2.5" width="14" height="19" rx="3" /><rect x="8" y="5.5" width="8" height="7" rx="1.5" /><path d="M10 17h4" /></>),
};

export function Icon({ name, className = 'h-6 w-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}