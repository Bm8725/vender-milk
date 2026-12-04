/**
 * src/components/layout/NavbarClient.tsx
 * Navigarea completă:
 *  - Desktop: bară plutitoare din sticlă mată, cu indicator care alunecă, progres de citire și meniu de cont.
 *  - Telefon: bară mică sus (se ascunde la derulare în jos) + bară de jos ca în aplicațiile native
 *    (vezi MobileTabBar) + panou „Mai mult” care urcă de jos (vezi MoreSheet).
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { navLinks, ctaLink } from '@/lib/brand';
import { authClient } from '@/lib/auth-client';
import Logo from './Logo';
import { NavIcon } from './NavIcons';
import MobileTabBar from './MobileTabBar';
import MoreSheet from './MoreSheet';
import { initials, pathActive, type NavUser } from './nav-shared';

export type { NavUser } from './nav-shared';

const navCss = `
@keyframes vmnav-ring { 0% { transform: translateX(-50%) scale(.85); opacity: .55; } 100% { transform: translateX(-50%) scale(1.75); opacity: 0; } }
@keyframes vmnav-shine { 0% { transform: translateX(-130%); } 60%, 100% { transform: translateX(230%); } }
@keyframes vmnav-drop { from { opacity: 0; transform: translateY(-8px) scale(.97); } to { opacity: 1; transform: none; } }
.vmnav-ring { animation: vmnav-ring 2.4s ease-out infinite; }
.vmnav-shine { position: relative; overflow: hidden; }
.vmnav-shine::after { content: ''; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, rgba(255,255,255,.45) 50%, transparent 70%); transform: translateX(-130%); animation: vmnav-shine 3.6s ease-in-out infinite; }
.vmnav-drop { animation: vmnav-drop .22s cubic-bezier(.2,.7,.2,1) both; transform-origin: top right; }
.vmnav-progress { transform: scaleX(var(--vm-progress, 0)); }
@media (prefers-reduced-motion: reduce) { .vmnav-ring, .vmnav-shine::after, .vmnav-drop { animation: none; } }
`;

export default function NavbarClient({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [hiddenTop, setHiddenTop] = useState(false); // bara de sus de pe telefon
  const [menuOpen, setMenuOpen] = useState(false); // meniul de cont (desktop)
  const [sheetOpen, setSheetOpen] = useState(false); // „Mai mult” (telefon)
  const [signingOut, setSigningOut] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [ind, setInd] = useState<{ left: number; width: number } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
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
    setSheetOpen(false);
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

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      setSigningOut(false);
      setMenuOpen(false);
      setSheetOpen(false);
      router.push('/');
      router.refresh();
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: navCss }} />

      {/* ================= DESKTOP ================= */}
      <header className="sticky top-0 z-50 hidden lg:block">
        <div className="mx-auto max-w-7xl px-6 pt-3 lg:px-8">
          <nav
            aria-label="Navigare principală"
            className={`relative flex h-16 items-center justify-between gap-4 rounded-2xl border px-4 backdrop-blur-xl transition-all duration-300 ${
              scrolled
                ? 'border-slate-200 bg-white/85 shadow-lg shadow-slate-900/10'
                : 'border-slate-200/60 bg-white/60 shadow-sm shadow-slate-900/5'
            }`}
          >
            <Link href="/" className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600" aria-label="Vender-MLK, pagina principală">
              <Logo />
            </Link>

            <ul className="relative flex items-center gap-1" onMouseLeave={() => setHover(null)}>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 h-9 -translate-y-1/2 rounded-xl bg-blue-50 ring-1 ring-blue-100 transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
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
                      className={`relative z-10 block rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        active ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-2">
              {user ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 py-1.5 pl-1.5 pr-3 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 text-xs font-bold text-white">
                      {initials(user)}
                    </span>
                    <span className="max-w-[9rem] truncate text-sm font-medium text-slate-700">{user.name || user.email}</span>
                    <NavIcon name="chevron" className={`h-3.5 w-3.5 text-slate-400 transition ${menuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {menuOpen && (
                    <div role="menu" className="vmnav-drop absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-900/15">
                      <div className="px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-slate-900">{user.name || 'Contul meu'}</p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      </div>
                      <div className="my-1 border-t border-slate-100" />
                      <Link href="/bun-venit" role="menuitem" className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                        Contul meu
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {signingOut ? 'Se deconectează...' : 'Deconectare'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link href="/login" className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                  Autentificare
                </Link>
              )}

              <Link
                href={ctaLink.href}
                className="vmnav-shine rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/30 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {ctaLink.label}
              </Link>
            </div>

            {/* Progres de citire */}
            <span className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] overflow-hidden rounded-full" aria-hidden="true">
              <span className="vmnav-progress block h-full origin-left bg-gradient-to-r from-blue-500 via-sky-400 to-blue-600" />
            </span>
          </nav>
        </div>
      </header>

      {/* ================= TELEFON: bara de sus ================= */}
      <header
        className={`sticky top-0 z-50 transition-transform duration-300 lg:hidden ${hiddenTop && !sheetOpen ? '-translate-y-full' : 'translate-y-0'}`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div
          className={`relative mx-3 mt-2 flex h-14 items-center justify-between rounded-2xl border px-3 backdrop-blur-xl transition-shadow duration-300 ${
            scrolled ? 'border-slate-200 bg-white/90 shadow-lg shadow-slate-900/10' : 'border-slate-200/60 bg-white/70 shadow-sm'
          }`}
        >
          <Link href="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600" aria-label="Vender-MLK, pagina principală">
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Deschide meniul"
            aria-haspopup="dialog"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <NavIcon name="grid" className="h-5 w-5" />
          </button>
          <span className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full" aria-hidden="true">
            <span className="vmnav-progress block h-full origin-left bg-gradient-to-r from-blue-500 via-sky-400 to-blue-600" />
          </span>
        </div>
      </header>

      {/* ================= TELEFON: bara de jos + panou ================= */}
      <MobileTabBar user={user} />
      <MoreSheet open={sheetOpen} onClose={closeSheet} user={user} onSignOut={handleSignOut} signingOut={signingOut} />
    </>
  );
}