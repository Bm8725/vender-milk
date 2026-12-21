'use client';

/**
 * src/components/admin/ThemeShell.tsx
 * Învelitoare + buton de temă (Auto / Light / Dark) pentru paginile de admin.
 * Alegerea se salvează în localStorage. "Auto" urmează setarea dispozitivului.
 * Conține și tot CSS-ul comun (variabile de culoare, animații) pentru clasa .vz.
 */
import { createContext, useContext, useEffect, useState } from 'react';


const LIGHT_VARS = `
  --bg:#f8fafc; --surface:#ffffff; --soft:#f1f5f9; --line:#e2e8f0; --line2:#f1f5f9;
  --t1:#0f172a; --t2:#475569; --t3:#94a3b8;
  --accent:#0f172a; --accent2:#0d9488; --onaccent:#ffffff;
  --pos:#047857; --neg:#b91c1c;
  --c-pending:#475569; --c-warn:#b45309; --c-info:#0369a1; --c-violet:#6d28d9;
  --c-indigo:#4338ca; --c-ok:#047857; --c-bad:#b91c1c;
  color-scheme: light;`;

const DARK_VARS = `
  --bg:#0b1120; --surface:#111a2e; --soft:#1a2540; --line:#25324d; --line2:#1c2740;
  --t1:#e8edf7; --t2:#a3b1c9; --t3:#6b7a96;
  --accent:#7dd3fc; --accent2:#34d399; --onaccent:#0b1120;
  --pos:#34d399; --neg:#f87171;
  --c-pending:#94a3b8; --c-warn:#fbbf24; --c-info:#38bdf8; --c-violet:#a78bfa;
  --c-indigo:#818cf8; --c-ok:#34d399; --c-bad:#f87171;
  color-scheme: dark;`;

const THEME_CSS = `
.vz{${LIGHT_VARS}}
.vz[data-theme="dark"]{${DARK_VARS}}
@media (prefers-color-scheme: dark){
  .vz:not([data-theme="light"]):not([data-theme="dark"]){${DARK_VARS}}
}
.vz.vz-bg, .vz .vz-bg{background:var(--bg)}
.vz .vz-card{background:var(--surface);border-color:var(--line)}
.vz .vz-bd{border-color:var(--line)}
.vz .vz-div > *{border-color:var(--line2)}
.vz .vz-soft{background:var(--soft)}
.vz .vz-track{background:var(--soft)}
.vz .vz-fill{background:var(--accent)}
.vz .vz-fill2{background:var(--accent2)}
.vz .vz-active{background:var(--accent);color:var(--onaccent)}
.vz .vz-hover{transition:background-color .15s,color .15s}
.vz .vz-hover:hover{background:var(--soft);color:var(--t1)}
.vz .vz-lift{transition:border-color .2s}
.vz .vz-lift:hover{border-color:var(--t3)}
.vz .vz-t1{color:var(--t1)}
.vz .vz-t2{color:var(--t2)}
.vz .vz-t3{color:var(--t3)}
.vz .vz-pos{color:var(--pos)}
.vz .vz-neg{color:var(--neg)}
.vz .vz-input{background:var(--surface);border:1px solid var(--line);color:var(--t1);height:2.25rem;padding:0 .75rem;font-size:.875rem;width:100%}
.vz textarea.vz-input{height:auto;padding:.5rem .75rem}
.vz .vz-input:focus{outline:2px solid var(--accent);outline-offset:-1px}
.vz [data-s],.vz [data-p]{--c:var(--c-pending)}
.vz [data-s="PENDING_PAYMENT"],.vz [data-p="UNPAID"]{--c:var(--c-warn)}
.vz [data-s="CONFIRMED"]{--c:var(--c-info)}
.vz [data-s="IN_PRODUCTION"]{--c:var(--c-violet)}
.vz [data-s="SHIPPED"]{--c:var(--c-indigo)}
.vz [data-s="DELIVERED"],.vz [data-p="PAID"]{--c:var(--c-ok)}
.vz [data-s="CANCELLED"],.vz [data-p="FAILED"]{--c:var(--c-bad)}
.vz [data-s]{background:color-mix(in srgb,var(--c) 14%,transparent);color:var(--c)}
.vz [data-p]{color:var(--c)}
.vz a:focus-visible,.vz button:focus-visible,.vz summary:focus-visible,.vz [tabindex="0"]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.vz ::selection{background:var(--accent);color:var(--onaccent)}

/* detalii / acordeon */
.vz summary{list-style:none;cursor:pointer}
.vz summary::-webkit-details-marker{display:none}
.vz .vz-chev{transition:transform .2s}
.vz details[open] .vz-chev{transform:rotate(180deg)}

/* animații */
@keyframes vz-grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes vz-grow-x{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes vz-pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes vz-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.vz .vz-bar{transform-origin:bottom;animation:vz-grow .6s cubic-bezier(.2,.7,.2,1) both;transition:filter .15s}
.vz .group:hover .vz-bar,.vz .group:focus .vz-bar{filter:brightness(1.2)}
.vz .vz-bar-x{transform-origin:left;animation:vz-grow-x .8s cubic-bezier(.2,.7,.2,1) both}
.vz .vz-pop{animation:vz-pop .25s ease-out both}
.vz .vz-skel{background:linear-gradient(90deg,var(--soft) 25%,var(--line) 50%,var(--soft) 75%);background-size:200% 100%;animation:vz-shimmer 1.4s linear infinite}
@media (prefers-reduced-motion: reduce){
  .vz *{animation:none !important;transition:none !important}
}
`;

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
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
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