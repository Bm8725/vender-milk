/**
 * src/components/layout/MobileMenu.tsx
 */
'use client';

import { useEffect, useRef } from 'react';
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
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

export default function MobileMenu({ open, onClose, user, onSignOut, signingOut }: MobileMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <div
      id="meniu-mobil"
      className={`fixed inset-0 z-[65] lg:hidden ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-white/90 backdrop-blur-2xl transition-opacity duration-500 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      <div
        className="absolute right-4 top-4 h-11 w-11 origin-center rounded-full bg-slate-900 transition-transform duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]"
        style={{
          transform: open ? 'scale(80)' : 'scale(1)',
          opacity: open ? 1 : 0,
        }}
      />

      <div
        ref={menuRef}
        className={`absolute inset-0 flex flex-col pt-[env(safe-area-inset-top,0px)] transition-all duration-500 ease-out ${
          open ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
        style={{ transitionDelay: open ? '150ms' : '0ms' }}
      >
        <div className="h-[60px]" />

        <nav className="flex-1 overflow-y-auto px-6 pt-6">
          <ul className="space-y-1">
            {navLinks.map((link) => {
              const active = pathActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onClose}
                    className={`flex items-center rounded-2xl px-4 py-3.5 text-[17px] font-medium transition-colors ${
                      active ? 'bg-slate-100 text-slate-950' : 'text-slate-700 active:bg-slate-50'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 px-2">
            <Link
              href={ctaLink.href}
              onClick={onClose}
              className="flex h-12 items-center justify-center rounded-2xl bg-slate-950 text-base font-semibold text-white active:scale-[0.98]"
            >
              {ctaLink.label}
            </Link>
          </div>
        </nav>

        <div className="border-t border-slate-200/70 px-6 py-5">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                  {initials(user)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">{user.name || 'Cont'}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="flex-1 rounded-xl bg-slate-100 py-3 text-center text-sm font-medium text-slate-900 active:bg-slate-200"
                >
                  Administrare
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="flex-1 rounded-xl bg-rose-50 py-3 text-sm font-medium text-rose-600 active:bg-rose-100 disabled:opacity-50"
                >
                  {signingOut ? '...' : 'Deconectare'}
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 text-base font-semibold text-slate-900 active:bg-slate-50"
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