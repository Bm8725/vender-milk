/**
 * src/components/layout/MobileMenu.tsx
 * Meniul de telefon, în stil corporate, pe fundal deschis: ecran întreg care se deschide din colțul
 * dreapta-sus, cu elemente care se desfac (acordeon) acolo unde există sub-pagini.
 * Structura meniului se editează în src/lib/brand.ts (mobileNav).
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { brand, ctaLink, legalLinks, mobileNav, type NavItem } from '@/lib/brand';
import { NavIcon } from './NavIcons';
import { initials, pathActive, type NavUser } from './nav-shared';

// Punctul din care se deschide cercul: centrul butonului din colțul dreapta-sus
const ORIGIN = 'calc(100% - 2.75rem) calc(env(safe-area-inset-top, 0px) + 2.25rem)';

const childActive = (pathname: string, href: string) => !href.includes('?') && pathActive(pathname, href);

function itemActive(pathname: string, item: NavItem) {
  if (item.href && pathActive(pathname, item.href)) return true;
  return !!item.children?.some((c) => childActive(pathname, c.href));
}

export default function MobileMenu({
  open,
  onClose,
  user,
  onSignOut,
  signingOut,
  buttonRef,
}: {
  open: boolean;
  onClose: () => void;
  user: NavUser | null;
  onSignOut: () => void;
  signingOut: boolean;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  // La deschidere, se desface secțiunea în care te afli
  useEffect(() => {
    if (!open) return;
    const current = mobileNav.find((it) => it.children && itemActive(pathname, it));
    setExpanded(current ? current.label : null);
  }, [open, pathname]);

  // Blochează derularea paginii din spate, Escape, ciclarea focusului cu Tab
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const inside = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter(
        (el) => !el.closest('[inert]')
      );
      const nodes = [buttonRef.current, ...inside].filter(Boolean) as HTMLElement[];
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);

    const t = setTimeout(() => panelRef.current?.querySelector<HTMLElement>('a[href], button')?.focus(), 380);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, buttonRef]);

  // La închidere, focusul se întoarce pe butonul de meniu
  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open, buttonRef]);

  // Intrare ușoară, pe rând
  const reveal = (i: number): { className: string; style: React.CSSProperties } => ({
    className: `transition-all duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`,
    style: { transitionDelay: open ? `${200 + i * 50}ms` : '0ms' },
  });

  const rowBase =
    'flex w-full items-center gap-3.5 py-4 text-left transition active:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

  return (
    <div
      id="meniu-mobil"
      role="dialog"
      aria-modal="true"
      aria-label="Meniu"
      aria-hidden={!open}
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-white lg:hidden"
      style={{
        clipPath: open ? `circle(170% at ${ORIGIN})` : `circle(0px at ${ORIGIN})`,
        visibility: open ? 'visible' : 'hidden',
        transition: `clip-path ${open ? '0.8s' : '0.5s'} cubic-bezier(0.7, 0, 0.2, 1), visibility 0s linear ${open ? '0s' : '0.5s'}`,
      }}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white to-slate-50" />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-100/70 blur-3xl" />
      </div>

      <div
        ref={panelRef}
        className="relative mx-auto flex min-h-full max-w-xl flex-col px-5"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 5rem)',
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* Navigare */}
        <nav aria-label="Meniu mobil">
          <ul className="divide-y divide-slate-200 border-y border-slate-200">
            {mobileNav.map((item, i) => {
              const active = itemActive(pathname, item);
              const kids = item.children;
              const isOpen = expanded === item.label;
              const r = reveal(i);

              const icon = (
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                    active ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30' : 'bg-blue-50 text-blue-600'
                  }`}
                >
                  <NavIcon name={item.icon} active={active} className="h-5 w-5" />
                </span>
              );
              const label = (
                <span className={`flex-1 text-[1.05rem] font-semibold ${active ? 'text-blue-700' : 'text-slate-900'}`}>{item.label}</span>
              );

              return (
                <li key={item.label} className={r.className} style={r.style}>
                  {kids ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.label)}
                        aria-expanded={isOpen}
                        aria-controls={`sub-${i}`}
                        className={rowBase}
                      >
                        {icon}
                        {label}
                        <NavIcon name="chevron" className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                      </button>

                      <div
                        id={`sub-${i}`}
                        className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                      >
                        <div className="overflow-hidden">
                          <ul inert={!isOpen} className="mb-3 ml-5 space-y-0.5 border-l border-slate-200 pl-5">
                            {kids.map((c) => {
                              const ca = childActive(pathname, c.href);
                              return (
                                <li key={c.label}>
                                  <Link
                                    href={c.href}
                                    onClick={onClose}
                                    aria-current={ca ? 'page' : undefined}
                                    className={`block rounded-lg py-2.5 pr-2 text-[0.95rem] transition active:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                                      ca ? 'font-semibold text-blue-700' : 'text-slate-600'
                                    }`}
                                  >
                                    {c.label}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </>
                  ) : (
                    <Link
                      href={item.href ?? '/'}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={rowBase}
                    >
                      {icon}
                      {label}
                      <NavIcon name="chevron" className="h-4 w-4 -rotate-90 text-slate-300" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Cere ofertă */}
        <div className={`${reveal(mobileNav.length).className} mt-6`} style={reveal(mobileNav.length).style}>
          <Link
            href={ctaLink.href}
            onClick={onClose}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition active:scale-[0.98] hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {ctaLink.label}
            <NavIcon name="arrow" className="h-4 w-4" />
          </Link>
        </div>

        {/* Cont */}
        <div className={`${reveal(mobileNav.length + 1).className} mt-5`} style={reveal(mobileNav.length + 1).style}>
          {user ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                  {initials(user)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{user.name || 'Contul meu'}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href="/bun-venit" onClick={onClose} className="rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition active:scale-95">
                  Contul meu
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-red-600 transition active:scale-95 disabled:opacity-50"
                >
                  <NavIcon name="logout" className="h-4 w-4" />
                  {signingOut ? 'Se deconectează...' : 'Deconectare'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/login" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-800 transition active:scale-95">
                Autentificare
              </Link>
              <Link href="/inregistrare" onClick={onClose} className="rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white transition active:scale-95">
                Creează cont
              </Link>
            </div>
          )}
        </div>

        {/* Contact */}
        <div className={`${reveal(mobileNav.length + 2).className} mt-5`} style={reveal(mobileNav.length + 2).style}>
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            <li>
              <a href={brand.contact.phoneHref} className="flex items-center gap-3 px-4 py-3.5 transition active:bg-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <NavIcon name="phone" className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Telefon</span>
                  <span className="block truncate text-sm font-semibold text-slate-900">{brand.contact.phone}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={`mailto:${brand.contact.email}`} className="flex items-center gap-3 px-4 py-3.5 transition active:bg-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <NavIcon name="mail" className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Email</span>
                  <span className="block truncate text-sm font-semibold text-slate-900">{brand.contact.email}</span>
                </span>
              </a>
            </li>
          </ul>
        </div>

        {/* Legal */}
        <ul
          className={`${reveal(mobileNav.length + 3).className} mt-auto flex flex-wrap justify-center gap-x-4 gap-y-1 pt-8 text-[11px] text-slate-400`}
          style={reveal(mobileNav.length + 3).style}
        >
          {legalLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={onClose} className="transition hover:text-slate-600">{l.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}