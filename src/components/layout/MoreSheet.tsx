/**
 * src/components/layout/MoreSheet.tsx
 * Panoul „Mai mult” care urcă de jos (bottom sheet): cont, pagini, contact rapid.
 * Se închide trăgându-l în jos, cu Escape sau apăsând pe fundal.
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { brand, legalLinks } from '@/lib/brand';
import { NavIcon, type NavIconName } from './NavIcons';
import { initials, type NavUser } from './nav-shared';

const pages: { label: string; href: string; icon: NavIconName }[] = [
  { label: 'Despre noi', href: '/despre', icon: 'info' },
  { label: 'Blog', href: '/blog', icon: 'book' },
  { label: 'Contact', href: '/contact', icon: 'phone' },
];

export default function MoreSheet({
  open,
  onClose,
  user,
  onSignOut,
  signingOut,
}: {
  open: boolean;
  onClose: () => void;
  user: NavUser | null;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const [dy, setDy] = useState(0);
  const startY = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const onTouchStart = (e: React.TouchEvent) => { startY.current = e.touches[0].clientY; };
  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    setDy(Math.max(0, e.touches[0].clientY - startY.current));
  };
  const onTouchEnd = () => {
    if (dy > 100) onClose();
    setDy(0);
    startY.current = null;
  };

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Meniu"
        aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-[70] max-h-[88dvh] overflow-y-auto rounded-t-[2rem] bg-white shadow-[0_-20px_60px_-10px_rgba(15,23,42,0.35)] lg:hidden ${
          open
            ? 'visible translate-y-0 [transition:transform_.42s_cubic-bezier(.32,.72,0,1),visibility_0s]'
            : 'invisible translate-y-full [transition:transform_.35s_cubic-bezier(.32,.72,0,1),visibility_0s_linear_.35s]'
        }`}
        style={dy > 0 ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
      >
        {/* Mâner + titlu (zona de tras) */}
        <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} className="touch-none">
          <div className="mx-auto mt-3 h-1.5 w-11 rounded-full bg-slate-300" aria-hidden="true" />
          <div className="flex items-center justify-between px-5 pb-2 pt-3">
            <p className="text-base font-bold text-slate-900">Meniu</p>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Închide meniul"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <NavIcon name="x" className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-2">
          {/* Cont */}
          {user ? (
            <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 p-4 ring-1 ring-blue-100">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-base font-bold text-white shadow-md shadow-blue-600/30">
                  {initials(user)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{user.name || 'Contul meu'}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href="/bun-venit" onClick={onClose} className="rounded-xl bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition active:scale-95">
                  Contul meu
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition active:scale-95 disabled:opacity-50"
                >
                  <NavIcon name="logout" className="h-4 w-4" />
                  {signingOut ? 'Se deconectează...' : 'Deconectare'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/login" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700 transition active:scale-95">
                Autentificare
              </Link>
              <Link href="/inregistrare" onClick={onClose} className="rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white transition active:scale-95">
                Creează cont
              </Link>
            </div>
          )}

          {/* Pagini */}
          <div className="grid grid-cols-3 gap-3">
            {pages.map((p) => (
              <Link
                key={p.href}
                href={p.href}
                onClick={onClose}
                className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2 py-4 text-center transition active:scale-95 active:bg-slate-50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <NavIcon name={p.icon} className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold text-slate-700">{p.label}</span>
              </Link>
            ))}
          </div>

          {/* Contact rapid */}
          <div className="grid grid-cols-2 gap-3">
            <a href={brand.contact.phoneHref} className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white transition active:scale-95">
              <NavIcon name="phone" className="h-4 w-4" /> Sună acum
            </a>
            <a href={`mailto:${brand.contact.email}`} className="flex items-center justify-center gap-2 rounded-2xl border border-slate-300 px-4 py-3.5 text-sm font-semibold text-slate-700 transition active:scale-95">
              <NavIcon name="mail" className="h-4 w-4" /> Scrie-ne
            </a>
          </div>

          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-400">
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={onClose} className="hover:text-slate-600">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}