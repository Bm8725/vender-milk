/**
 * src/components/layout/Logo.tsx
 */
export default function Logo({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const dark = variant === 'dark';

  // Paleta de culori adaptată pentru tema light și dark
  const outlineColor = dark ? '#E2E8F0' : '#0B2240'; // Bleumarin închis pe light, alb-gri pe dark
  const bodyBg = dark ? '#1E293B' : '#FFFFFF';
  const cyanMain = dark ? '#38BDF8' : '#00B4D8';
  const cyanLight = dark ? '#0284C7' : '#CAF0F8';
  const badgeBg = dark ? '#0F172A' : '#FFFFFF';

  return (
    <span className="group inline-flex items-center gap-2.5">
      {/* Iconiță SVG: Automat de lapte + Fulg de nea + Picătură */}
      <svg
        viewBox="0 0 40 40"
        className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        aria-hidden="true"
      >
        {/* Picioarele automatului */}
        <rect x="11" y="33.5" width="3.5" height="2.5" rx="1" fill={outlineColor} />
        <rect x="25.5" y="33.5" width="3.5" height="2.5" rx="1" fill={outlineColor} />

        {/* Corpul principal al automatului */}
        <rect
          x="8.5"
          y="8.5"
          width="23"
          height="25.5"
          rx="3"
          fill={bodyBg}
          stroke={outlineColor}
          strokeWidth="2.2"
        />

        {/* Partea dreaptă colorată (val cyan) */}
        <path
          d="M20.5 34V24.5C20.5 20.5 23.5 18.5 27.5 18.5H31.5V31C31.5 32.6569 30.1569 34 28.5 34H20.5Z"
          fill={cyanMain}
        />
        <path
          d="M20.5 34V24.5C20.5 20.5 23.5 18.5 27.5 18.5H31.5"
          stroke={outlineColor}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Fereastra stângă (vitrina) */}
        <rect
          x="11.5"
          y="11.5"
          width="8.5"
          height="13.5"
          rx="1.5"
          fill={cyanLight}
          stroke={outlineColor}
          strokeWidth="1.8"
        />

        {/* Fanta de eliberare din partea de jos */}
        <rect
          x="11.5"
          y="27.5"
          width="8.5"
          height="3.5"
          rx="1"
          fill={cyanMain}
          stroke={outlineColor}
          strokeWidth="1.8"
        />

        {/* Panoul de comandă / display din dreapta */}
        <rect x="24" y="22.5" width="4" height="2.5" rx="0.6" fill={outlineColor} />
        <line
          x1="24"
          y1="27"
          x2="28"
          y2="27"
          stroke={outlineColor}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Fundal alb de contur pentru fulg și picătură (efect sticker/decupaj) */}
        <g stroke={badgeBg} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 3V15M14.8 6L25.2 12M25.2 6L14.8 12" />
          <path d="M20 12.5C20 12.5 24.5 17.5 24.5 20.8C24.5 23.3 22.5 25.3 20 25.3C17.5 25.3 15.5 23.3 15.5 20.8C15.5 17.5 20 12.5 20 12.5Z" />
        </g>

        {/* Fulgerul / Fulgerul de nea (Răcire) */}
        <g stroke={cyanMain} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {/* Axele principale */}
          <path d="M20 3V14.5" />
          <path d="M14.8 6L25.2 12" />
          <path d="M25.2 6L14.8 12" />
          {/* Ramificații mici sus și lateral */}
          <path d="M18.2 4.8L20 6.5L21.8 4.8" />
          <path d="M15.5 8.2L17.6 7.6L17 5.5" />
          <path d="M24.5 8.2L22.4 7.6L23 5.5" />
          <path d="M15.5 9.8L17.6 10.4L17 12.5" />
          <path d="M24.5 9.8L22.4 10.4L23 12.5" />
        </g>

        {/* Picătura de lapte centrală */}
        <path
          d="M20 12.5C20 12.5 24.5 17.5 24.5 20.8C24.5 23.3 22.5 25.3 20 25.3C17.5 25.3 15.5 23.3 15.5 20.8C15.5 17.5 20 12.5 20 12.5Z"
          fill={bodyBg}
          stroke={cyanMain}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Reflexie discretă în interiorul picăturii */}
        <path
          d="M21.8 18.8C22.3 19.6 22.4 20.7 22 21.6"
          stroke={cyanMain}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>

      {/* Textul brandului */}
      <span
        className={`text-xl font-bold tracking-tight ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        vendormilk
        <span className={dark ? 'text-sky-400' : 'text-cyan-500'}>.online</span>
      </span>
    </span>
  );
}
