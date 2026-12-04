/**
 * src/components/layout/MobileTabBar.tsx
 * Bara de jos pe telefon, ca într-o aplicație nativă: sticlă mată, indicator care alunecă,
 * buton central „Ofertă” ridicat, vibrație scurtă la apăsare.
 */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ctaLink } from '@/lib/brand';
import { NavIcon, type NavIconName } from './NavIcons';
import { initials, pathActive, type NavUser } from './nav-shared';

type Tab = { key: string; href: string; label: string; icon: NavIconName; fab?: boolean };

export default function MobileTabBar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();

  const tabs: Tab[] = [
    { key: 'home', href: '/', label: 'Acasă', icon: 'home' },
    { key: 'produse', href: '/produse', label: 'Produse', icon: 'box' },
    { key: 'oferta', href: ctaLink.href, label: 'Ofertă', icon: 'quote', fab: true },
    { key: 'retea', href: '/retea', label: 'Rețea', icon: 'map' },
    { key: 'cont', href: user ? '/bun-venit' : '/login', label: user ? 'Contul meu' : 'Intră', icon: 'user' },
  ];

  const idx = tabs.findIndex((t) => !t.fab && pathActive(pathname, t.href));
  const buzz = () => {
    try { navigator.vibrate?.(8); } catch { /* nu peste tot e disponibil */ }
  };

  return (
    <nav
      aria-label="Navigare rapidă"
      className="fixed inset-x-3 z-50 lg:hidden"
      style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="relative grid h-[4.25rem] grid-cols-5 rounded-[1.75rem] border border-white/70 bg-white/85 shadow-[0_12px_40px_-10px_rgba(15,23,42,0.4)] ring-1 ring-slate-900/5 backdrop-blur-2xl">
        {/* Indicator care alunecă */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 flex w-1/5 items-center justify-center transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{ transform: `translateX(${Math.max(idx, 0) * 100}%)`, opacity: idx < 0 ? 0 : 1 }}
        >
          <span className="h-12 w-[3.6rem] rounded-2xl bg-gradient-to-b from-blue-50 to-blue-100/70 shadow-inner shadow-blue-200/50" />
        </span>

        {tabs.map((t) => {
          const active = pathActive(pathname, t.href);

          if (t.fab) {
            return (
              <div key={t.key} className="relative flex flex-col items-center justify-end pb-2">
                <span
                  aria-hidden="true"
                  className="vmnav-ring absolute -top-6 left-1/2 h-14 w-14 -translate-x-1/2 rounded-full bg-blue-500/60"
                />
                <Link
                  href={t.href}
                  onClick={buzz}
                  aria-label="Cere o ofertă"
                  aria-current={active ? 'page' : undefined}
                  className={`absolute -top-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/40 ring-4 transition active:scale-90 focus:outline-none focus-visible:ring-blue-300 ${
                    active ? 'ring-blue-200' : 'ring-white/95'
                  }`}
                >
                  <NavIcon name={t.icon} className="h-6 w-6" />
                </Link>
                <span className={`text-[10px] font-semibold ${active ? 'text-blue-700' : 'text-slate-500'}`}>{t.label}</span>
              </div>
            );
          }

          return (
            <Link
              key={t.key}
              href={t.href}
              onClick={buzz}
              aria-current={active ? 'page' : undefined}
              className="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-2xl transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span className={`transition duration-300 ${active ? '-translate-y-0.5 scale-110 text-blue-600' : 'text-slate-500'}`}>
                {t.key === 'cont' && user ? (
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${active ? 'bg-blue-600' : 'bg-slate-700'}`}>
                    {initials(user)}
                  </span>
                ) : (
                  <NavIcon name={t.icon} active={active} className="h-[1.45rem] w-[1.45rem]" />
                )}
              </span>
              <span className={`text-[10px] font-semibold ${active ? 'text-blue-700' : 'text-slate-500'}`}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}