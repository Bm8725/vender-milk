/**
 * src/components/layout/Logo.tsx
 */
export default function Logo({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const dark = variant === 'dark';

  return (
    <span className="inline-flex items-center select-none">
      <span
        className={`text-2xl font-extrabold uppercase tracking-[0.08em] ${
          dark ? 'text-white' : 'text-[#0B2240]'
        }`}
      >
        VENDOR<span className={dark ? 'text-sky-400' : 'text-[#00B4D8]'}>MILK</span>
      </span>
    </span>
  );
}
