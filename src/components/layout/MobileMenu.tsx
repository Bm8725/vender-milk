'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ctaLink, legalLinks, mobileNav, type NavItem } from '@/lib/brand';
import { initials, pathActive, type NavUser } from './nav-shared';

const ORIGIN = 'calc(100% - 2.75rem) calc(env(safe-area-inset-top, 0px) + 2.25rem)';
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

  const reveal = (i: number) => ({
    className: `transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
      open ? 'translate-y-0 opacity-100 blur-0' : 'translate-y-4 opacity-0 blur-[2px]'
    }`,
    style: { transitionDelay: open ? `${140 + i * 45}ms` : '0ms' } as React.CSSProperties,
  });

  const rowBase =
    'group flex w-full items-center justify-between py-4 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-lg';

  return (
    <div
      id="meniu-mobil"
      role="dialog"
      aria-modal="true"
      aria-label="Meniu"
      aria-hidden={!open}
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-white/95 backdrop-blur-2xl lg:hidden"
      style={{
        clipPath: open ? `circle(170% at ${ORIGIN})` : `circle(0px at ${ORIGIN})`,
        visibility: open ? 'visible' : 'hidden',
        transition: `clip-path ${open ? '0.65s' : '0.45s'} cubic-bezier(0.7, 0, 0.2, 1), visibility 0s linear ${open ? '0s' : '0.45s'}`,
      }}
    >
      {/* Aură ambientală subtilă pentru efect premium */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 right-0 h-80 w-80 rounded-full bg-gradient-to-br from-indigo-500/10 via-sky-400/10 to-transparent blur-3xl"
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
                <span className="flex items-center gap-3">
                  <span
                    className={`text-[1.25rem] tracking-[-0.02em] transition-transform duration-300 group-hover:translate-x-1 ${
                      active ? 'font-bold text-slate-950' : 'font-medium text-slate-800 group-hover:text-slate-950'
                    }`}
                  >
                    {item.label}
                  </span>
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
                          className={`flex h-7 w-7 items-center justify-center rounded-full border border-slate-900/10 bg-slate-50 text-slate-600 transition-transform duration-300 ${
                            isOpen ? 'rotate-45 bg-slate-950 text-white border-slate-950' : 'group-hover:border-slate-900/25'
                          }`}
                        >
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                            <path d="M6 2.5v7M2.5 6h7" />
                          </svg>
                        </span>
                      </button>

                      <div
                        id={`sub-${i}`}
                        className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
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
                                    className={`flex items-center justify-between rounded-lg py-2.5 px-2 text-[0.95rem] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                                      ca
                                        ? 'bg-slate-900/[0.04] font-semibold text-slate-950'
                                        : 'text-slate-600 hover:bg-slate-900/[0.02] hover:translate-x-1 hover:text-slate-950'
                                    }`}
                                  >
                                    <span>{c.label}</span>
                                    {ca && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-hidden="true" />}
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
                      {active ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-slate-950/5 px-2.5 py-1 text-[11px] font-semibold text-slate-900">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-hidden="true" />
                          Activ
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="text-slate-400 opacity-0 -translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0"
                        >
                          →
                        </span>
                      )}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Buton CTA Principal cu efect de profunzime */}
        <div className={`${reveal(mobileNav.length).className} mt-7`} style={reveal(mobileNav.length).style}>
          <Link
            href={ctaLink.href}
            onClick={onClose}
            className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-slate-950 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-slate-950/15 transition-all duration-200 active:scale-[0.98] hover:bg-slate-900"
          >
            <span>{ctaLink.label}</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>

        {/* Secțiune Cont Utilizator */}
        <div className={`${reveal(mobileNav.length + 1).className} mt-4`} style={reveal(mobileNav.length + 1).style}>
          {user ? (
            <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-4 shadow-sm backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 text-xs font-bold text-white shadow-inner">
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
                  className="rounded-xl bg-slate-950 px-4 py-2.5 text-center text-sm font-semibold text-white transition active:scale-95 hover:bg-slate-800"
                >
                  Contul meu
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="rounded-xl border border-slate-900/15 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition active:scale-95 hover:bg-slate-50 disabled:opacity-50"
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
                className="rounded-2xl border border-slate-900/15 bg-white/80 px-4 py-3.5 text-center text-sm font-semibold text-slate-900 transition active:scale-95 hover:bg-slate-50"
              >
                Autentificare
              </Link>
              <Link
                href="/inregistrare"
                onClick={onClose}
                className="rounded-2xl bg-slate-900/5 px-4 py-3.5 text-center text-sm font-semibold text-slate-950 transition active:scale-95 hover:bg-slate-900/10"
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
              <Link href={l.href} onClick={onClose} className="transition hover:text-slate-950">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
