'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navLinks, ctaLink } from '@/lib/brand';
import { initials, pathActive, type NavUser } from './nav-shared';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  user: NavUser | null;
  onSignOut: () => void;
  signingOut: boolean;
}

export default function MobileMenu({ open, onClose, user, onSignOut, signingOut }: MobileMenuProps) {
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <div
      id="meniu-mobil"
      className={`fixed inset-0 z-[65] lg:hidden transition-all duration-400 ease-out ${
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Fundal */}
      <div
        className={`absolute inset-0 bg-gradient-to-b from-slate-50/95 to-white/95 backdrop-blur-2xl transition-all duration-500 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Conținutul principal */}
      <div
        className={`relative flex h-full flex-col pt-[env(safe-area-inset-top,0px)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
        }`}
      >
        <div className="h-[60px]" />

        <nav className="flex-1 overflow-y-auto px-5 pt-3">
          <p
            className={`mb-4 px-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 transition-all duration-500 ${
              open ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transitionDelay: open ? '100ms' : '0ms' }}
          >
            Navigare
          </p>

          <ul className="space-y-2">
            {navLinks.map((link, i) => {
              const active = pathActive(pathname, link.href);
              return (
                <li
                  key={link.href}
                  className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                  }`}
                  style={{ transitionDelay: open ? `${140 + i * 50}ms` : '0ms' }}
                >
                  <Link
                    href={link.href}
                    onClick={onClose}
                    className={`group relative flex items-center rounded-2xl px-4 py-3.5 text-[16.5px] font-medium transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? 'bg-white text-slate-950 shadow-md shadow-slate-900/5 ring-1 ring-slate-200/90'
                        : 'text-slate-700 active:bg-white/70'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-slate-900 transition-all" />
                    )}
                    <span className={active ? 'pl-2' : 'pl-1'}>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* CTA */}
          <div
            className={`mt-8 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
            style={{ transitionDelay: open ? '420ms' : '0ms' }}
          >
            <Link
              href={ctaLink.href}
              onClick={onClose}
              className="flex h-[54px] items-center justify-center rounded-2xl bg-slate-950 text-base font-semibold text-white shadow-lg shadow-slate-900/10 transition-transform active:scale-[0.97]"
            >
              {ctaLink.label}
            </Link>
          </div>
        </nav>

        {/* Zona cont */}
        <div
          className={`mt-auto border-t border-slate-200/70 bg-white/90 px-5 py-5 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
          style={{ transitionDelay: open ? '480ms' : '0ms' }}
        >
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-sm font-bold text-white">
                  {initials(user)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">{user.name || 'Cont'}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="flex h-11 items-center justify-center rounded-xl bg-slate-100 text-sm font-medium text-slate-900 transition-colors active:bg-slate-200"
                >
                  Administrare
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="flex h-11 items-center justify-center rounded-xl bg-rose-50 text-sm font-medium text-rose-600 transition-colors active:bg-rose-100 disabled:opacity-50"
                >
                  {signingOut ? '...' : 'Deconectare'}
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="flex h-[52px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-base font-semibold text-slate-900 shadow-sm transition-transform active:scale-[0.98]"
            >
              Autentificare
            </Link>
          )}
        </div>

        <div style={{ height: 'env(safe-area-inset-bottom, 0px)' }} />
      </div>
    </div>
  );
}