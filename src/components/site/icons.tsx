export type DIconName =

  | 'dashboard' | 'machine' | 'bell' | 'chart' | 'users' | 'building' | 'file' | 'receipt'
  | 'settings' | 'shield' | 'pulse' | 'thermo' | 'drop' | 'clock' | 'check' | 'x' | 'menu'
  | 'logout' | 'back' | 'plus' | 'refresh' | 'key' | 'copy' | 'alert' | 'pin' | 'box' | 'globe'
  | 'wifi' | 'cart' | 'vendormilk' | 'x2pay' | 'arrow' | 'map' | 'wrench' | 'card' | 'tank';

export type IconName = DIconName;

const paths: Record<DIconName, React.ReactNode> = {
  dashboard: (<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  machine: (<><rect x="5" y="2.5" width="14" height="19" rx="3" /><rect x="8" y="5.5" width="8" height="7" rx="1.5" /><path d="M10 17h4" /></>),
  bell: (<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  chart: (<><path d="M3 21h18" /><rect x="5" y="11" width="3.5" height="8" rx="1" /><rect x="10.25" y="6" width="3.5" height="13" rx="1" /><rect x="15.5" y="13" width="3.5" height="6" rx="1" /></>),
  users: (<><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.8 0 5 2.2 5 5" /></>),
  building: (<><path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10M3 21h18M9 7h3M9 11h3M9 15h3" /></>),
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>),
  receipt: (<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>),
  settings: (<><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>),
  shield: (<><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>),
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  thermo: <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z" />,
  drop: <path d="M12 2.5s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11z" />,
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  logout: <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  refresh: <path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" />,
  key: (<><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3M14 9l2 2" /></>),
  copy: (<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>),
  alert: (<><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.5v.2" /></>),
  pin: (<><path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>),
  box: (<><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5v-9z" /><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9" /></>),
  globe: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  wifi: (<><path d="M3 9a14 14 0 0 1 18 0M6 12.5a9.5 9.5 0 0 1 12 0M9 16a5 5 0 0 1 6 0" /><circle cx="12" cy="19" r="1" /></>),
  cart: (<><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2.5 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.4-1.1L21 7.5H6" /></>),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  map: (<><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></>),
  wrench: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  card: (<><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></>),
  tank: (<><ellipse cx="12" cy="6" rx="7" ry="2.5" /><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6" /><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" /></>),
  vendormilk: (
    <>
      <defs>
        <linearGradient id="vm-purple" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="50%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#vm-purple)" fillOpacity="0.16" stroke="url(#vm-purple)" strokeWidth="1.8" />
      <path d="M7.5 7.5L12 17.5L16.5 7.5" stroke="url(#vm-purple)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.5" cy="6.5" r="1.3" fill="#d8b4fe" stroke="none" />
    </>
  ),
  x2pay: (
    <>
      <defs>
        <linearGradient id="x2pay-grad" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff8a00" />
          <stop offset="40%" stopColor="#ff5a1f" />
          <stop offset="100%" stopColor="#e11d2e" />
        </linearGradient>
      </defs>
      <path
        fill="url(#x2pay-grad)"
        stroke="none"
        d="M4.2 7.2L8.8 12.2L4.2 17.2H7.1L11 13.1L14.9 17.2H17.8L13.2 12.2L17.8 7.2H14.9L11 11.3L7.1 7.2H4.2Z"
      />
      <path
        fill="url(#x2pay-grad)"
        stroke="none"
        d="M9.8 5.8c1.8 0 3.2 1.1 3.2 2.6 0 1.2-0.7 2.1-1.8 2.4l2.6 2.4h-2.4l-2.1-2h-0.9v2h-2.1V5.8h3.5zm-1.4 3.3h1.3c0.7 0 1.1-0.3 1.1-0.8s-0.4-0.8-1.1-0.8h-1.3v1.6z"
      />
      <circle cx="19.4" cy="6.1" r="1.05" fill="#ff3b30" stroke="none" />
    </>
  ),
};

export function DIcon({ name, className = 'h-5 w-5' }: { name: DIconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export const Icon = DIcon;
