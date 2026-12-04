/**
 * src/components/layout/SiteShell.tsx
 * Cadrul comun al paginilor publice: bară de sus + conținut + footer.
 * Pe telefon, sub footer rămâne loc pentru bara de jos fixă, ca să nu acopere ultimele rânduri.
 */
import Navbar from './Navbar';
import Footer from './Footer';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-slate-900">
      <a
        href="#continut"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Sari la conținut
      </a>
      <Navbar />
      <main id="continut" className="flex-1">
        {children}
      </main>
      <Footer />
      <div className="bg-slate-900 lg:hidden" style={{ height: 'calc(5.5rem + env(safe-area-inset-bottom, 0px))' }} aria-hidden="true" />
    </div>
  );
}