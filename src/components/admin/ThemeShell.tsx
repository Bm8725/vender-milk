'use client';

/**
 * src/components/admin/ThemeShell.tsx
 * Învelitoare + buton de temă (Auto / Light / Dark) pentru paginile de admin.
 * Alegerea se salvează în localStorage. "Auto" urmează setarea dispozitivului.
 * Culorile vin din variabile CSS definite în pagină (clasa .vz).
 */
import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'auto' | 'light' | 'dark';

const KEY = 'vz-theme';
const ThemeCtx = createContext<{ theme: Theme; setTheme: (t: Theme) => void }>({
  theme: 'auto',
  setTheme: () => {},
});

export function ThemeShell({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('auto');

  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      if (v === 'light' || v === 'dark') setThemeState(v);
    } catch {
      /* localStorage indisponibil: rămâne Auto */
    }
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    try {
      if (t === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, t);
    } catch {
      /* ignorat */
    }
  };

  return (
    <ThemeCtx.Provider value={{ theme, setTheme }}>
      <div
        className="vz vz-bg vz-t1 min-h-screen"
        data-theme={theme === 'auto' ? undefined : theme}
      >
        {children}
      </div>
    </ThemeCtx.Provider>
  );
}

const OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  {
    value: 'light',
    label: 'Luminos',
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="10" cy="10" r="3.5" />
        <path strokeLinecap="round" d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Întunecat',
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path strokeLinejoin="round" d="M16.5 11.5A6.5 6.5 0 0 1 8.5 3.5a6.5 6.5 0 1 0 8 8z" />
      </svg>
    ),
  },
  {
    value: 'auto',
    label: 'Automat',
    icon: (
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="2.5" y="3.5" width="15" height="10" rx="1" />
        <path strokeLinecap="round" d="M7 17h6M10 13.5V17" />
      </svg>
    ),
  },
];

export function ThemeToggle() {
  const { theme, setTheme } = useContext(ThemeCtx);
  return (
    <div role="group" aria-label="Temă" className="vz-card inline-flex border">
      {OPTIONS.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => setTheme(o.value)}
            aria-pressed={active}
            title={o.label}
            className={`flex h-9 w-9 items-center justify-center transition ${
              active ? 'vz-active' : 'vz-t2 vz-hover'
            }`}
          >
            {o.icon}
            <span className="sr-only">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}