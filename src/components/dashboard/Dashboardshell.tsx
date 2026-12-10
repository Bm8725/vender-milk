/**
 * src/components/dashboard/DashboardShell.tsx
 * Cadrul panourilor: meniu lateral pe desktop, bară de sus + sertar pe telefon.
 * Folosit atât în /cont (fermier, angajat), cât și în /admin.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import Logo from '@/components/layout/Logo';
import { DIcon } from './icons';
import type { NavGroup, ShellUser } from './nav-types';

const initialsOf = (u: ShellUser) => {
  const parts = (u.name || u.email).trim().split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
};

function SidebarContent({
  groups, user, areaLabel, homeHref, pathname, onNavigate, onSignOut, signingOut,
}: {
  groups: NavGroup[]; user: ShellUser; areaLabel: string; homeHref: string; pathname: string;
  onNavigate?: () => void; onSignOut: () => void; signingOut: boolean;
}) {
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + '/'));

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 px-5 py-5">
        <Link href={homeHref} onClick={onNavigate} className="inline-block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600" aria-label="Vender-MLK, prezentare">
          <Logo />
        </Link>
        <p className="mt-3 truncate rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">{areaLabel}</p>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Navigare panou">
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.title && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href, it.exact);
                const base = 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium';
                if (it.soon) {
                  return (
                    <li key={it.href}>
                      <span className={`${base} cursor-not-allowed text-slate-400`} aria-disabled="true">
                        <DIcon name={it.icon} className="h-[1.15rem] w-[1.15rem]" />
                        <span className="flex-1">{it.label}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">curând</span>
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`${base} transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <DIcon name={it.icon} className={`h-[1.15rem] w-[1.15rem] ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                      <span className="flex-1">{it.label}</span>
                      {it.badge ? (
                        <span className="min-w-5 rounded-full bg-blue-600 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">{it.badge > 99 ? '99+' : it.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">{initialsOf(user)}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name || user.email}</p>
            <p className="truncate text-xs text-slate-500">{user.roleLabel}</p>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Link href="/" onClick={onNavigate} className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
            <DIcon name="globe" className="h-3.5 w-3.5" /> Site public
          </Link>
          <button type="button" onClick={onSignOut} disabled={signingOut} className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50">
            <DIcon name="logout" className="h-3.5 w-3.5" /> {signingOut ? '...' : 'Ieși'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardShell({
  area, groups, user, areaLabel, children,
}: { area: 'cont' | 'admin'; groups: NavGroup[]; user: ShellUser; areaLabel: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const homeHref = area === 'admin' ? '/admin' : '/cont';

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  const signOut = useCallback(async () => {
    setSigningOut(true);
    try { await authClient.signOut(); } finally {
      setSigningOut(false);
      router.push('/');
      router.refresh();
    }
  }, [router]);

  const content = (onNavigate?: () => void) => (
    <SidebarContent groups={groups} user={user} areaLabel={areaLabel} homeHref={homeHref} pathname={pathname} onNavigate={onNavigate} onSignOut={signOut} signingOut={signingOut} />
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:pl-64">
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">{content()}</aside>

      {/* Telefon: bara de sus */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <button type="button" onClick={() => setOpen(true)} aria-label="Deschide meniul" aria-expanded={open} className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
          <DIcon name="menu" />
        </button>
        <Link href={homeHref} aria-label="Prezentare"><Logo /></Link>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white" aria-hidden="true">{initialsOf(user)}</span>
      </header>

      {/* Telefon: sertar */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Meniu panou"
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-50 w-[85%] max-w-xs bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden ${open ? 'translate-x-0' : '-translate-x-full invisible'}`}
        style={{ transitionProperty: 'transform, visibility' }}
      >
        <button type="button" onClick={() => setOpen(false)} aria-label="Închide meniul" className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <DIcon name="x" className="h-4 w-4" />
        </button>
        {content(() => setOpen(false))}
      </aside>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}