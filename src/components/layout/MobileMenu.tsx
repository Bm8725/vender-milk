'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ctaLink, legalLinks, mobileNav, type NavItem } from '@/lib/brand';
import { initials, pathActive, type NavUser } from './nav-shared';

const childActive = (pathname: string, href: string) => !href.includes('?') && pathActive(pathname, href);
const itemActive = (pathname: string, item: NavItem) =>
  Boolean((item.href && pathActive(pathname, item.href)) || item.children?.some((c) => childActive(pathname, c.href)));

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

  useEffect(() => {
    if (!open) return;
    const current = mobileNav.find((it) => it.children && itemActive(pathname, it));
    setExpanded(current ? current.label : null);
  }, [open, pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab') return;
      const inside = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter(
        (el) => !el.closest('[inert]')
      );
      const nodes = [buttonRef.current, ...inside].filter(Boolean) as HTMLElement[];
      if (!nodes.length) return;
      const [first, last] = [nodes[0], nodes[nodes.length - 1]];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => panelRef.current?.querySelector<HTMLElement>('a[href], button')?.focus(), 180);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, buttonRef]);

  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open, buttonRef]);

  const reveal = (i: number) => ({
    className: `transform-gpu transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
      open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
    }`,
    style: { transitionDelay: open ? `${40 + i * 22}ms` : '0ms' } as React.CSSProperties,
  });

  const rowBase =
    'group flex w-full items-center justify-between py-4 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-lg';

  return (
    <div
      id="meniu-mobil"
      role="dialog"
      aria-modal="true"
      aria-label="Meniu"
      aria-hidden={!open}
      className={`fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-white transform-gpu transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
        open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_90%_5%,rgba(99,102,241,0.07),transparent_45%)]"
      />

      <div
        ref={panelRef}
        className="relative mx-auto flex min-h-full max-w-xl flex-col px-6"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 5.25rem)',
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <nav aria-label="Meniu mobil">
          <ul className="divide-y divide-slate-900/[0.07]">
            {mobileNav.map((item, i) => {
              const active = itemActive(pathname, item);
              const isOpen = expanded === item.label;
              const r = reveal(i);

              const label = (
                <span
                  className={`text-[1.25rem] tracking-[-0.02em] transition-transform duration-150 group-hover:translate-x-1 ${
                    active ? 'font-bold text-slate-950' : 'font-medium text-slate-800 group-hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </span>
              );

              return (
                <li key={item.label} className={r.className} style={r.style}>
                  {item.children ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.label)}
                        aria-expanded={isOpen}
                        aria-controls={`sub-${i}`}
                        className={rowBase}
                      >
                        {label}
                        <span
                          aria-hidden="true"
                          className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform duration-200 ${
                            isOpen
                              ? 'rotate-45 border-slate-950 bg-slate-950 text-white'
                              : 'border-slate-900/10 bg-slate-50 text-slate-600 group-hover:border-slate-900/25'
                          }`}
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                            <path d="M6 2.5v7M2.5 6h7" />
                          </svg>
                        </span>
                      </button>

                      <div
                        id={`sub-${i}`}
                        className={`grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <ul inert={!isOpen} className="mb-4 ml-1 space-y-1 border-l-2 border-slate-900/10 pl-4">
                            {item.children.map((c) => {
                              const ca = childActive(pathname, c.href);
                              return (
                                <li key={c.label}>
                                  <Link
                                    href={c.href}
                                    onClick={onClose}
                                    aria-current={ca ? 'page' : undefined}
                                    className={`block rounded-lg px-2 py-2.5 text-[0.95rem] transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                                      ca
                                        ? 'bg-slate-900/[0.04] font-semibold text-slate-950'
                                        : 'text-slate-600 hover:translate-x-1 hover:bg-slate-900/[0.02] hover:text-slate-950'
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
                      {label}
                      <span
                        aria-hidden="true"
                        className="text-slate-400 opacity-0 -translate-x-1.5 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100"
                      >
                        →
                      </span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Buton CTA Principal */}
        <div className={`${reveal(mobileNav.length).className} mt-7`} style={reveal(mobileNav.length).style}>
          <Link
            href={ctaLink.href}
            onClick={onClose}
            className="group flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-6 py-4 text-sm font-semibold text-white shadow-md shadow-slate-950/10 transition-transform duration-150 active:scale-[0.98] hover:bg-slate-900"
          >
            <span>{ctaLink.label}</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        {/* Secțiune Cont Utilizator */}
        <div className={`${reveal(mobileNav.length + 1).className} mt-4`} style={reveal(mobileNav.length + 1).style}>
          {user ? (
            <div className="rounded-2xl border border-slate-900/10 bg-slate-50/70 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 text-xs font-bold text-white">
                  {initials(user)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">{user.name || 'Contul meu'}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Link
                  href="/bun-venit"
                  onClick={onClose}
                  className="rounded-xl bg-slate-950 px-4 py-2.5 text-center text-sm font-semibold text-white transition-transform duration-150 active:scale-95 hover:bg-slate-800"
                >
                  Contul meu
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="rounded-xl border border-slate-900/15 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-transform duration-150 active:scale-95 hover:bg-slate-50 disabled:opacity-50"
                >
                  {signingOut ? 'Se iese...' : 'Deconectare'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/login"
                onClick={onClose}
                className="rounded-2xl border border-slate-900/15 bg-white px-4 py-3.5 text-center text-sm font-semibold text-slate-900 transition-transform duration-150 active:scale-95 hover:bg-slate-50"
              >
                Autentificare
              </Link>
              <Link
                href="/inregistrare"
                onClick={onClose}
                className="rounded-2xl bg-slate-900/5 px-4 py-3.5 text-center text-sm font-semibold text-slate-950 transition-transform duration-150 active:scale-95 hover:bg-slate-900/10"
              >
                Creează cont
              </Link>
            </div>
          )}
        </div>

        {/* Footer Legal */}
        <ul
          className={`${reveal(mobileNav.length + 2).className} mt-auto flex flex-wrap justify-center gap-x-5 gap-y-2 pt-8 text-[11px] font-medium text-slate-400`}
          style={reveal(mobileNav.length + 2).style}
        >
          {legalLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={onClose} className="transition-colors duration-150 hover:text-slate-950">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
