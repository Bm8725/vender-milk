/**
 * src/components/layout/NavbarClient.tsx
 * Navigare îmbunătățită:
 *  - Desktop: neschimbat (bine făcut)
 *  - Mobil: bottom nav + bara de sus se ascunde la scroll + touch targets mai mari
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

/* ---------- Coș ---------- */
const CART_COOKIE = 'vm_cart';

function readCartCount(): number {
  try {
    const entry = document.cookie.split('; ').find((c) => c.startsWith(`${CART_COOKIE}=`));
    if (!entry) return 0;
    const arr = JSON.parse(decodeURIComponent(entry.slice(CART_COOKIE.length + 1)));
    if (!Array.isArray(arr)) return 0;
    return arr.filter((x) => x && typeof x.id === 'string' && Number.isInteger(x.q) && x.q > 0).length;
  } catch {
    return 0;
  }
}

function CartLink({ count, active, size = 'md' }: { count: number; active: boolean; size?: 'md' | 'sm' }) {
  const label = count > 0 ? `Coș, ${count} ${count === 1 ? 'produs' : 'produse'}` : 'Coș';
  return (
    <Link
      href="/cos"
      aria-label={label}
      title={label}
      aria-current={active ? 'page' : undefined}
      className={`relative inline-flex shrink-0 items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
        size === 'md'
          ? `h-11 w-11 rounded-xl ${
              count > 0
                ? `text-rose-600 hover:bg-rose-50 ${active ? 'bg-rose-50' : ''}`
                : active
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-800 hover:bg-slate-50'
            }`
          : `h-11 w-11 rounded-xl ${active ? 'bg-slate-900/[0.06] text-slate-950' : 'text-slate-800 hover:bg-slate-100/80'}`
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.1a1.5 1.5 0 0 0 1.5-1.1L20 8H6.1" />
        <circle cx="9.5" cy="19.5" r="1.3" />
        <circle cx="17" cy="19.5" r="1.3" />
      </svg>
      {count > 0 && (
        <span
          key={count}
          aria-hidden="true"
          className={`vmnav-pop absolute -right-1 -top-1 flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white ${
            size === 'md' ? 'bg-rose-600' : 'bg-blue-600'
          }`}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

const navCss = `
@keyframes vmnav-shine { 0% { transform: translateX(-130%); } 60%, 100% { transform: translateX(230%); } }
@keyframes vmnav-drop { from { opacity: 0; transform: translateY(-8px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes vmnav-blob { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(30px, -24px) scale(1.12); } }
@keyframes vmnav-pop { 0% { transform: scale(.4); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
.vmnav-shine { position: relative; overflow: hidden; }
.vmnav-shine::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.45) 50%, transparent 70%); transform: translateX(-130%); animation: vmnav-shine 3.6s ease-in-out infinite; }
.vmnav-drop { animation: vmnav-drop .22s cubic-bezier(.2,.7,.2,1) both; transform-origin: top right; }
.vmnav-blob { animation: vmnav-blob 14s ease-in-out infinite; }
.vmnav-pop { animation: vmnav-pop .35s cubic-bezier(.2,.7,.2,1) both; }
.vmnav-progress { transform: scaleX(var(--vm-progress, 0)); }
@media (prefers-reduced-motion: reduce) { .vmnav-shine::after, .vmnav-drop, .vmnav-blob, .vmnav-pop { animation: none; } }
`;

export default function NavbarClient({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [hiddenTop, setHiddenTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);
  const [cartCount, setCartCount] = useState(0);

  const menuRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const activeHref = navLinks.find((l) => pathActive(pathname, l.href))?.href ?? null;
  const target = hover ?? activeHref;
  const cartActive = pathname === '/cos' || pathname.startsWith('/cos/');

  useEffect(() => {
    const sync = () => setCartCount(readCartCount());
    sync();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') sync();
    }, 1500);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [pathname]);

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

  useEffect(() => {
    const measure = () => {
      const el = target ? linkRefs.current[target] : null;
      setInd(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [target, scrolled]);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
    setHiddenTop(false);
  }, [pathname]);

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

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => { if (mq.matches) setMobileOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const toggleMobile = () => {
    try { navigator.vibrate?.(8); } catch { /* ignore */ }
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

  const bottomNav = [
    { href: '/', label: 'Acasă', icon: 'home' },
    { href: ctaLink.href, label: 'Ofertă', icon: 'offer' },
    { href: '/cos', label: 'Coș', icon: 'cart', badge: cartCount },
    { href: user ? '/admin' : '/login', label: user ? 'Cont' : 'Intră', icon: 'user' },
  ];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: navCss }} />

      {/* ================= DESKTOP ================= */}
      <header className="sticky top-0 z-50 hidden lg:block">
        <div
          className={`mx-auto transition-all duration-300 ease-out ${
            scrolled
              ? 'max-w-[90rem] px-6 pt-2 xl:px-8'
              : 'max-w-[100rem] px-6 pt-4 xl:px-10'
          }`}
        >
          <nav
            aria-label="Navigare principală"
            className={`relative grid grid-cols-[1fr_auto_1fr] items-center gap-6 rounded-xl border bg-white/95 backdrop-blur-xl transition-all duration-300 ease-out xl:gap-10 ${
              scrolled
                ? 'h-16 border-slate-300/70 px-5 shadow-lg shadow-slate-900/10 xl:px-6'
                : 'h-[4.5rem] border-slate-200 px-6 shadow-sm shadow-slate-900/5 xl:px-8'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden rounded-t-xl" aria-hidden="true">
              <span className="vmnav-progress block h-full origin-left bg-slate-950" />
            </span>

            <Link
              href="/"
              className={`shrink-0 origin-left justify-self-start rounded-lg transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                scrolled ? 'scale-95' : 'scale-100'
              }`}
              aria-label="Vender-MLK, pagina principală"
            >
              <Logo />
            </Link>

            <ul
              className="relative flex items-center justify-center gap-1 self-stretch"
              onMouseLeave={() => setHover(null)}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-slate-950 transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
                style={{
                  left: (ind?.left ?? 0) + 16,
                  width: Math.max((ind?.width ?? 0) - 32, 0),
                  opacity: ind ? 1 : 0,
                }}
              />
              {navLinks.map((l) => {
                const active = pathActive(pathname, l.href);
                return (
                  <li key={l.href} className="flex">
                    <Link
                      href={l.href}
                      ref={(el) => { linkRefs.current[l.href] = el; }}
                      onMouseEnter={() => setHover(l.href)}
                      onFocus={() => setHover(l.href)}
                      onBlur={() => setHover(null)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex items-center px-4 text-[14px] tracking-[-0.005em] transition-colors focus:outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 ${
                        active
                          ? 'font-semibold text-slate-950'
                          : 'font-medium text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex shrink-0 items-center gap-1.5 justify-self-end">
              <CartLink count={cartCount} active={cartActive} />

              {user ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    title={user.email}
                    className={`group flex h-10 items-center gap-2.5 rounded-lg pl-1.5 pr-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                      menuOpen ? 'bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 text-[11px] font-bold tracking-[0.04em] text-white">
                      {initials(user)}
                    </span>
                    <span className="max-w-[9rem] truncate text-[13px] font-semibold tracking-[-0.01em] text-slate-900">
                      {user.name || 'Cont'}
                    </span>
                    <NavIcon
                      name="chevron"
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 ${
                        menuOpen ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="vmnav-drop absolute right-0 z-40 mt-2.5 w-72 origin-top-right overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
                    >
                      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-[0.04em] text-white">
                          {initials(user)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-950">
                            {user.name || 'Administrator'}
                          </span>
                          <span className="block truncate text-xs text-slate-500">{user.email}</span>
                        </span>
                      </div>

                      <div className="p-1.5">
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 hover:text-slate-950"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700 transition-colors group-hover:bg-slate-200/70">
                            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                              <rect x="2.5" y="2.5" width="4.5" height="5.5" rx="1" />
                              <rect x="9" y="2.5" width="4.5" height="3.5" rx="1" />
                              <rect x="9" y="8" width="4.5" height="5.5" rx="1" />
                              <rect x="2.5" y="10" width="4.5" height="3.5" rx="1" />
                            </svg>
                          </span>
                          <span className="flex-1">Panou Administrare</span>
                          <NavIcon name="chevron" className="h-3.5 w-3.5 -rotate-90 text-slate-300 transition-colors group-hover:text-slate-500" />
                        </Link>
                      </div>

                      <div className="border-t border-slate-100 p-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSignOut}
                          disabled={signingOut}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100">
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
                  className="inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                >
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="8" cy="5.5" r="2.75" />
                    <path d="M2.75 13.5c.6-2.4 2.6-3.75 5.25-3.75s4.65 1.35 5.25 3.75" />
                  </svg>
                  Autentificare
                </Link>
              )}

              <span className="mx-1 h-7 w-px bg-slate-200" aria-hidden="true" />

              <Link
                href={ctaLink.href}
                className="inline-flex h-10 items-center rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white shadow-sm shadow-slate-950/20 transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
              >
                {ctaLink.label}
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* ================= MOBIL - BARĂ SUS ================= */}
      <header
        className={`sticky top-0 w-full transition-transform duration-300 lg:hidden ${
          mobileOpen ? 'z-[70]' : 'z-50'
        } ${hiddenTop && !mobileOpen ? '-translate-y-full' : 'translate-y-0'}`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div
          className={`flex h-16 w-full items-center justify-between gap-2 px-4 transition-colors duration-300 ${
            mobileOpen
              ? 'border-b border-transparent bg-transparent'
              : scrolled
                ? 'border-b border-slate-900/10 bg-white/95 shadow-sm shadow-slate-900/5 backdrop-blur-xl'
                : 'border-b border-slate-900/[0.06] bg-white/90 backdrop-blur-xl'
          }`}
        >
          <Link
            href="/"
            onClick={closeMobile}
            className="shrink-0 rounded-lg transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            aria-label="Vender-MLK, pagina principală"
          >
            <Logo />
          </Link>

          <div className="flex items-center gap-2">
            {!mobileOpen && <CartLink count={cartCount} active={cartActive} size="sm" />}

            <button
              ref={burgerRef}
              type="button"
              onClick={toggleMobile}
              aria-expanded={mobileOpen}
              aria-controls="meniu-mobil"
              aria-label={mobileOpen ? 'Închide meniul' : 'Deschide meniul'}
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                mobileOpen ? 'bg-slate-900 text-white' : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <span className="relative block h-4 w-5" aria-hidden="true">
                <span
                  className="absolute left-0 top-0 h-[1.8px] w-5 rounded-full bg-current transition-transform duration-300"
                  style={{ transform: mobileOpen ? 'translateY(7px) rotate(45deg)' : 'none' }}
                />
                <span
                  className="absolute left-0 top-[7px] h-[1.8px] w-5 rounded-full bg-current transition-all duration-200"
                  style={{ opacity: mobileOpen ? 0 : 1, transform: mobileOpen ? 'scaleX(0.3)' : 'none' }}
                />
                <span
                  className="absolute left-0 top-[14px] h-[1.8px] w-5 rounded-full bg-current transition-transform duration-300"
                  style={{ transform: mobileOpen ? 'translateY(-7px) rotate(-45deg)' : 'none' }}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= BOTTOM NAV (MOBIL) ================= */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 backdrop-blur-xl lg:hidden ${
          mobileOpen ? 'hidden' : 'block'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        aria-label="Navigare rapidă"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {bottomNav.map((item) => {
            const active = pathActive(pathname, item.href) || (item.href === '/cos' && cartActive);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-w-[64px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-slate-950' : 'text-slate-500'
                }`}
              >
                <span className={`flex h-6 w-6 items-center justify-center ${active ? 'text-slate-950' : 'text-slate-400'}`}>
                  {item.icon === 'home' && (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z" />
                    </svg>
                  )}
                  {item.icon === 'offer' && (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 2 4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4z" />
                    </svg>
                  )}
                  {item.icon === 'cart' && (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.1a1.5 1.5 0 0 0 1.5-1.1L20 8H6.1" />
                      <circle cx="9.5" cy="19.5" r="1.3" />
                      <circle cx="17" cy="19.5" r="1.3" />
                    </svg>
                  )}
                  {item.icon === 'user' && (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
                    </svg>
                  )}
                </span>
                <span>{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <span className="absolute right-2 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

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