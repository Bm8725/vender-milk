/**
 * src/components/layout/Logo.tsx
 */
export default function Logo({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const dark = variant === 'dark';
  const mainColor = dark ? '#60A5FA' : '#1D5BD6';
  const accentColor = dark ? '#3B82F6' : '#1546AB';

  return (
    <span className="group inline-flex items-center gap-2.5">
      {/* Monogramă geometrică V + Picătură */}
      <svg
        viewBox="0 0 36 36"
        className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        aria-hidden="true"
      >
        {/* Buclele superioare ale literei V */}
        <path
          d="M5.5 6.5H10.5C13.8 6.5 16.2 9.1 17.5 13.5L18 15.2L14.2 19.6L9.8 11.2"
          stroke={mainColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M30.5 6.5H25.5C22.2 6.5 19.8 9.1 18.5 13.5L18 15.2L21.8 19.6L26.2 11.2"
          stroke={mainColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Umbre discrete la intersecția panglicilor */}
        <path
          d="M11.6 17.8L13.6 21.4M24.4 17.8L22.4 21.4"
          stroke={accentColor}
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* Conturul continuu exterior al lui V și picătura centrală */}
        <path
          d="M7.2 6.5L13.1 24.8C14 27.6 15.8 29.5 18 29.5C20.2 29.5 22 27.6 22.9 24.8L28.8 6.5"
          stroke={mainColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 15.2C18 15.2 22.8 20.5 22.8 24.2C22.8 26.9 20.7 29.1 18 29.1C15.3 29.1 13.2 26.9 13.2 24.2C13.2 20.5 18 15.2 18 15.2Z"
          stroke={mainColor}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
      </svg>

      {/* Textul brandului */}
      <span
        className={`text-xl font-bold tracking-tight ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        vendormilki
        <span className={dark ? 'text-blue-400' : 'text-red-600'}>.online</span>
      </span>
    </span>
  );
}
