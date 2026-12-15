/**
 * src/components/layout/NavbarClient.tsx
 * Navigarea completă:
 *  - Desktop: bară plutitoare din sticlă mată, cu indicator care alunecă, progres de citire și meniu de cont.
 *  - Telefon: bară plutitoare sus (se ascunde la derulare în jos) cu buton care se transformă în X;
 *    meniul se deschide pe tot ecranul, în cerc, din colțul dreapta-sus (vezi MobileMenu).
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { navLinks, ctaLink } from '@/lib/brand';
import { authClient } from '@/lib/auth-client';
import Logo from './Logo';
import { NavIcon } from './NavIcons';
import MobileMenu from './MobileMenu';
import { initials, pathActive, type NavUser } from './nav-shared';

export type { NavUser } from './nav-shared';

function RoLangMark() {
  return (
    <span
      title="Limba română"
      aria-label="Limba română"
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white px-2.5 shadow-sm"
    >
      <span className="h-3.5 w-5 overflow-hidden rounded-[3px] ring-1 ring-slate-900/15">
        <svg viewBox="0 0 3 2" className="block h-full w-full" aria-hidden="true">
          <rect width="1" height="2" fill="#002B7F" />
          <rect x="1" width="1" height="2" fill="#FCD116" />
          <rect x="2" width="1" height="2" fill="#CE1126" />
        </svg>
      </span>
      <span className="text-[11px] font-semibold tracking-[0.14em] text-slate-600">RO</span>
    </span>
  );
}

const navCss = `
@keyframes vmnav-shine { 0% { transform: translateX(-130%); } 60%, 100% { transform: translateX(230%); } }
@keyframes vmnav-drop { from { opacity: 0; transform: translateY(-8px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes vmnav-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(30px, -24px) scale(1.12); } }
.vmnav-shine { position: relative; overflow: hidden; }
.vmnav-shine::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.45) 50%, transparent 70%); transform: translateX(-130%); animation: vmnav-shine 3.6s ease-in-out infinite; }
.vmnav-drop { animation: vmnav-drop .22s cubic-bezier(.2,.7,.2,1) both; transform-origin: top right; }
.vmnav-blob { animation: vmnav-blob 14s ease-in-out infinite; }
.vmnav-progress { transform: scaleX(var(--vm-progress, 0)); }
@media (prefers-reduced-motion: reduce) { .vmnav-shine::after, .vmnav-drop, .vmnav-blob { animation: none; } }
`;

export default function NavbarClient({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [hiddenTop, setHiddenTop] = useState(false); // bara de sus de pe telefon
  const [menuOpen, setMenuOpen] = useState(false); // meniul de cont (desktop)
  const [mobileOpen, setMobileOpen] = useState(false); // meniul de telefon
  const [signingOut, setSigningOut] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const activeHref = navLinks.find((l) => pathActive(pathname, l.href))?.href ?? null;
  const target = hover ?? activeHref;

  // Scroll: umbră, progres de citire, ascunderea barei de sus pe telefon
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      setScrolled(y > 8);

      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty('--vm-progress', String(max > 0 ? Math.min(1, y / max) : 0));

      if (Math.abs(y - lastY) < 6) return;
      if (y > lastY && y > 120) setHiddenTop(true);
      else setHiddenTop(false);
      lastY = y;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  // Indicatorul care alunecă sub linkurile din desktop
  useEffect(() => {
    const measure = () => {
      const el = target ? linkRefs.current[target] : null;
      setInd(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [target]);

  // La schimbarea paginii se închid meniurile
  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
    setHiddenTop(false);
  }, [pathname]);

  // Meniul de cont (desktop): click în afară sau Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Dacă ecranul devine lat (rotire, redimensionare), meniul de telefon se închide
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => { if (mq.matches) setMobileOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const toggleMobile = () => {
    try { navigator.vibrate?.(8); } catch { /* nu peste tot e disponibil */ }
    setMobileOpen((o) => !o);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      setSigningOut(false);
      setMenuOpen(false);
      setMobileOpen(false);
      router.push('/');
      router.refresh();
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: navCss }} />

      {/* ================= DESKTOP ================= */}
      <header className="sticky top-0 z-50 hidden lg:block">
        <div
          className={`mx-auto transition-all duration-300 ease-out ${
            scrolled
              ? 'max-w-6xl px-6 pt-2.5 lg:px-8'
              : 'max-w-[86rem] px-6 pt-5 lg:px-10'
          }`}
        >
          <nav
            aria-label="Navigare principală"
            className={`relative flex items-center justify-between gap-4 rounded-2xl border backdrop-blur-xl transition-all duration-300 ease-out ${
              scrolled
                ? 'h-16 border-slate-900/10 bg-white/90 px-4 shadow-lg shadow-slate-900/10'
                : 'h-20 border-slate-900/[0.08] bg-white/75 px-6 shadow-sm shadow-slate-900/5'
            }`}
          >
            <Link
              href="/"
              className={`shrink-0 rounded-lg transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                scrolled ? 'scale-95' : 'scale-100'
              }`}
              aria-label="Vender-MLK, pagina principală"
            >
              <Logo />
            </Link>

            <ul className="relative flex items-center gap-1" onMouseLeave={() => setHover(null)}>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 h-9 -translate-y-1/2 rounded-xl bg-slate-900/[0.06] ring-1 ring-slate-900/10 transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
                style={{ left: ind?.left ?? 0, width: ind?.width ?? 0, opacity: ind ? 1 : 0 }}
              />
              {navLinks.map((l) => {
                const active = pathActive(pathname, l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      ref={(el) => { linkRefs.current[l.href] = el; }}
                      onMouseEnter={() => setHover(l.href)}
                      onFocus={() => setHover(l.href)}
                      onBlur={() => setHover(null)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative z-10 block rounded-xl px-3.5 py-2 text-sm tracking-[-0.01em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                        active
                          ? 'font-semibold text-slate-950'
                          : 'font-medium text-slate-900 hover:text-black'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex shrink-0 items-center gap-2">
      
              {user ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    title={user.email}
                    className={`group flex h-10 items-center gap-2.5 rounded-xl border p-1 pr-3 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                      menuOpen
                        ? 'border-violet-500/30 bg-violet-50/60 shadow-sm ring-2 ring-violet-500/10'
                        : 'border-slate-900/10 bg-white/90 shadow-sm hover:border-slate-900/20 hover:bg-slate-50/90'
                    }`}
                  >
                    {/* Avatar cu gradient mov + punct online static */}
                    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-[11px] font-bold tracking-[0.04em] text-white shadow-inner">
                      {initials(user)}
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                      />
                    </span>

                    <div className="flex flex-col items-start text-left">
                      <span className="max-w-[8.5rem] truncate text-[13px] font-semibold leading-none tracking-[-0.01em] text-slate-950">
                        {user.name || 'Contul meu'}
                      </span>
                      <span className="mt-0.5 max-w-[8.5rem] truncate text-[10px] font-medium leading-none text-slate-500">
                        {user.email}
                      </span>
                    </div>

                    <NavIcon
                      name="chevron"
                      className={`ml-0.5 h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 ${
                        menuOpen ? 'rotate-180 text-violet-600' : ''
                      }`}
                    />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="vmnav-drop absolute right-0 z-40 mt-2.5 w-76 origin-top-right overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-slate-900/15 backdrop-blur-xl"
                    >
                      {/* Header Card User */}
                      <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-slate-50 via-violet-50/40 to-indigo-50/40 p-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-sm font-bold tracking-[0.04em] text-white shadow-md shadow-violet-600/20">
                            {initials(user)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-slate-950">
                                {user.name || 'Utilizator'}
                              </p>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/20">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Activ
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>
                      </div>

                      {/* Link-uri Rapide */}
                      <div className="p-1.5">
                        <Link
                          href="/bun-venit"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100/80 hover:text-slate-950"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-violet-100 group-hover:text-violet-700">
                              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                <circle cx="8" cy="5.25" r="2.25" />
                                <path d="M3.25 13.25v-.5A3.25 3.25 0 0 1 6.5 9.5h3a3.25 3.25 0 0 1 3.25 3.25v.5" strokeLinecap="round" />
                              </svg>
                            </span>
                            Contul meu
                          </span>
                          <span className="text-xs text-slate-400 transition-transform group-hover:translate-x-0.5">→</span>
                        </Link>

                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100/80 hover:text-slate-950"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-violet-100 group-hover:text-violet-700">
                              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                <rect x="2.5" y="2.5" width="4.5" height="5.5" rx="1" />
                                <rect x="9" y="2.5" width="4.5" height="3.5" rx="1" />
                                <rect x="9" y="8" width="4.5" height="5.5" rx="1" />
                                <rect x="2.5" y="10" width="4.5" height="3.5" rx="1" />
                              </svg>
                            </span>
                            Panou Administrare
                          </span>
                          <span className="text-xs text-slate-400 transition-transform group-hover:translate-x-0.5">→</span>
                        </Link>
                      </div>

                      {/* Footer Deconectare */}
                      <div className="border-t border-slate-100 bg-slate-50/60 p-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSignOut}
                          disabled={signingOut}
                          className="group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 transition-colors group-hover:bg-rose-500/15">
                            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                              <path d="M6.5 3.5H4.25A1.25 1.25 0 0 0 3 4.75v6.5A1.25 1.25 0 0 0 4.25 12.5H6.5" strokeLinecap="round" />
                              <path d="M7 8h6.25M11 5.75 13.25 8 11 10.25" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          {signingOut ? 'Se deconectează…' : 'Deconectare'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center rounded-xl border border-slate-900/10 bg-white px-3.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:border-slate-900/20 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                >
                  Autentificare
                </Link>
              )}


              <Link
                href={ctaLink.href}
                className="vmnav-shine inline-flex h-10 items-center rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white shadow-sm shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
              >
                {ctaLink.label}
              </Link>
            </div>

            {/* Progres de citire */}
            <span className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] overflow-hidden rounded-full" aria-hidden="true">
              <span className="vmnav-progress block h-full origin-left bg-slate-950" />
            </span>
          </nav>
        </div>
      </header>

      {/* ================= TELEFON ================= */}
      <header
        className={`sticky top-0 transition-transform duration-300 lg:hidden ${mobileOpen ? 'z-[70]' : 'z-50'} ${
          hiddenTop && !mobileOpen ? '-translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div
          className={`relative mx-3 mt-2 flex h-14 items-center justify-between gap-2 rounded-2xl border px-3 transition-all duration-500 ${
            mobileOpen
              ? 'border-transparent bg-transparent shadow-none'
              : scrolled
                ? 'border-slate-200 bg-white/90 shadow-lg shadow-slate-900/10 backdrop-blur-xl'
                : 'border-slate-200/60 bg-white/70 shadow-sm backdrop-blur-xl'
          }`}
        >
          <Link href="/" onClick={closeMobile} className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600" aria-label="Vender-MLK, pagina principală">
            <Logo />
          </Link>

          <div className="flex items-center gap-2">
            <span className={mobileOpen ? 'pointer-events-none scale-90 opacity-0 transition duration-300' : 'transition duration-300'}>
              <RoLangMark />
            </span>

            <Link
              href={ctaLink.href}
              tabIndex={mobileOpen ? -1 : 0}
              className={`vmnav-shine hidden items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 transition duration-300 active:scale-95 min-[380px]:inline-flex ${
                mobileOpen ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
              }`}
            >
              Ofertă
            </Link>

            <button
              ref={burgerRef}
              type="button"
              onClick={toggleMobile}
              aria-expanded={mobileOpen}
              aria-controls="meniu-mobil"
              aria-label={mobileOpen ? 'Închide meniul' : 'Deschide meniul'}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                mobileOpen ? 'bg-slate-200 text-slate-900' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <span className="relative block h-4 w-5" aria-hidden="true">
                <span
                  className="absolute left-0 top-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300"
                  style={{ transform: mobileOpen ? 'translateY(7px) rotate(45deg)' : 'none' }}
                />
                <span
                  className="absolute left-0 top-[7px] h-0.5 w-5 rounded-full bg-current transition-all duration-200"
                  style={{ opacity: mobileOpen ? 0 : 1, transform: mobileOpen ? 'scaleX(0.2)' : 'none' }}
                />
                <span
                  className="absolute left-0 top-[14px] h-0.5 w-5 rounded-full bg-current transition-transform duration-300"
                  style={{ transform: mobileOpen ? 'translateY(-7px) rotate(-45deg)' : 'none' }}
                />
              </span>
            </button>
          </div>

          <span
            className={`pointer-events-none absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full transition-opacity ${mobileOpen ? 'opacity-0' : 'opacity-100'}`}
            aria-hidden="true"
          >
            <span className="vmnav-progress block h-full origin-left bg-gradient-to-r from-blue-500 via-sky-400 to-blue-600" />
          </span>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={closeMobile}
        user={user}
        onSignOut={handleSignOut}
        signingOut={signingOut}
        buttonRef={burgerRef}
      />
    </>
  );
}