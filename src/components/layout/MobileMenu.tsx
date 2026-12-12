'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { brand, ctaLink, legalLinks, mobileNav, type NavItem } from '@/lib/brand';
import { pathActive, type NavUser } from './nav-shared';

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

  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open, buttonRef]);

  const reveal = (i: number): { className: string; style: React.CSSProperties } => ({
    className: `transition-all duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`,
    style: { transitionDelay: open ? `${160 + i * 40}ms` : '0ms' },
  });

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
        transition: `clip-path ${open ? '0.65s' : '0.45s'} cubic-bezier(0.7, 0, 0.2, 1), visibility 0s linear ${open ? '0s' : '0.45s'}`,
      }}
    >
      <div
        ref={panelRef}
        className="mx-auto flex min-h-full max-w-xl flex-col px-6"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 5rem)',
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <nav aria-label="Meniu mobil">
          <ul className="divide-y divide-slate-900/10 border-y border-slate-900/10">
            {mobileNav.map((item, i) => {
              const active = itemActive(pathname, item);
              const kids = item.children;
              const isOpen = expanded === item.label;
              const r = reveal(i);

              return (
                <li key={item.label} className={r.className} style={r.style}>
                  {kids ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.label)}
                        aria-expanded={isOpen}
                        aria-controls={`sub-${i}`}
                        className="flex w-full items-center justify-between py-4 text-left transition active:bg-slate-900/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                      >
                        <span className={`text-[1.05rem] tracking-[-0.01em] ${active ? 'font-bold text-slate-950' : 'font-medium text-slate-900'}`}>
                          {item.label}
                        </span>
                        <span aria-hidden="true" className="text-base font-normal text-slate-500">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>

                      <div
                        id={`sub-${i}`}
                        className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                      >
                        <div className="overflow-hidden">
                          <ul inert={!isOpen} className="mb-3 space-y-1 border-l border-slate-900/15 pl-4">
                            {kids.map((c) => {
                              const ca = childActive(pathname, c.href);
                              return (
                                <li key={c.label}>
                                  <Link
                                    href={c.href}
                                    onClick={onClose}
                                    aria-current={ca ? 'page' : undefined}
                                    className={`block py-2 text-[0.95rem] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                                      ca ? 'font-semibold text-slate-950' : 'text-slate-600 hover:text-slate-950'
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
                      href={item.href || '/'}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className="flex w-full items-center justify-between py-4 text-left transition active:bg-slate-900/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                    >
                      <span className={`text-[1.05rem] tracking-[-0.01em] ${active ? 'font-bold text-slate-950' : 'font-medium text-slate-900'}`}>
                        {item.label}
                      </span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-slate-950" aria-hidden="true" />}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-8 flex flex-col gap-2.5">
          {user ? (
            <>
              <div className="mb-1">
                <p className="text-sm font-semibold text-slate-950">{user.name}</p>
                {user.email && <p className="text-xs text-slate-500">{user.email}</p>}
              </div>
              <Link
                href="/dashboard"
                onClick={onClose}
                className="flex h-12 items-center justify-center rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Panou de control
              </Link>
              <button
                type="button"
                onClick={onSignOut}
                disabled={signingOut}
                className="flex h-11 items-center justify-center rounded-xl border border-slate-900/15 bg-white px-5 text-sm font-medium text-slate-900 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {signingOut ? 'Se deconectează...' : 'Deconectare'}
              </button>
            </>
          ) : (
            <>
              <Link
                href={ctaLink.href}
                onClick={onClose}
                className="flex h-12 items-center justify-center rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                {ctaLink.label}
              </Link>
              <Link
                href="/login"
                onClick={onClose}
                className="flex h-11 items-center justify-center rounded-xl border border-slate-900/15 bg-white px-5 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
              >
                Autentificare
              </Link>
            </>
          )}
        </div>

        <div className="mt-auto pt-8">
          {legalLinks?.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {legalLinks.map((l) => (
                <Link key={l.href} href={l.href} onClick={onClose} className="hover:text-slate-950">
                  {l.label}
                </Link>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-slate-400">© {new Date().getFullYear()} {brand.name}</p>
        </div>
      </div>
    </div>
  );
}
