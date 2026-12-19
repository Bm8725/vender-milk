/**
 * src/components/layout/Footer.tsx  (varianta wow: „tancul”)
 * Componentă de server: fără stare, fără JavaScript în browser.
 *
 * Concept: partea de sus e tancul (negru, riglă de nivel, apel la acțiune), iar partea de jos
 * e laptele (alb), cu suprafața ondulată care se mișcă lent. Numele mărcii stă pe lapte, uriaș.
 * Mișcarea se oprește automat pentru cei care au activat „reduce motion”.
 */
import Link from 'next/link';
import { brand, footerColumns, legalLinks, ctaLink } from '@/lib/brand';
import Logo from './Logo';
import CurrentYear from './CurrentYear';

const MILK = '#fafafa';

const ringDark =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400';
const ringLight =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600';

// Argumentele sunt cele de pe pagina principală
const PROOF = ['Răcire controlată', 'Plată cu cardul', 'Monitorizare 24/7'];

// Rigla de nivel: gradații mici la 10 px, mari la 50 px, estompată spre margini
const rulerStyle = {
  height: 12,
  backgroundImage:
    'linear-gradient(90deg, #525252 0 1px, transparent 1px), linear-gradient(90deg, #737373 0 1px, transparent 1px)',
  backgroundSize: '10px 6px, 50px 12px',
  backgroundRepeat: 'repeat-x',
  backgroundPosition: 'left bottom',
  WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)',
  maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)',
} as const;

// Două perioade identice (1440 + 1440), ca deplasarea cu -50% să se închidă fără sărituri
const WAVE_PATH =
  'M0 60 C240 10 480 10 720 60 S1200 110 1440 60 C1680 10 1920 10 2160 60 S2640 110 2880 60 V120 H0 Z';

const css = `
@keyframes vm-wave-a { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes vm-wave-b { from { transform: translateX(-50%); } to { transform: translateX(0); } }
.vm-wave-a { animation: vm-wave-a 20s linear infinite; will-change: transform; }
.vm-wave-b { animation: vm-wave-b 30s linear infinite; will-change: transform; }
@media (prefers-reduced-motion: reduce) {
  .vm-wave-a, .vm-wave-b { animation: none; }
}
`;

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-black text-neutral-400">
      <style>{css}</style>

      {/* ===== TANCUL ===== */}

      {/* Riglă de nivel */}
      <div aria-hidden="true" className="mx-auto max-w-7xl" style={rulerStyle} />

      {/* Apel la acțiune */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <section
          aria-labelledby="footer-cta"
          className="relative overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 p-6 sm:p-10 lg:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: 'radial-gradient(60% 120% at 100% 0%, rgba(34,211,238,0.10), transparent 60%)' }}
          />

          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
            <div className="max-w-2xl">
              <h2
                id="footer-cta"
                className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl"
              >
                Vrei un automat de lapte sau echipamente de răcire?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400 sm:text-base">
                Consultanță tehnică dedicată, configurații personalizate și suport complet pentru afacerea sau ferma ta.
              </p>

              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-neutral-300">
                {PROOF.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <svg
                      className="h-4 w-4 text-cyan-400"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 10.5l4 4 8-9" />
                    </svg>
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                href={ctaLink.href}
                className={`inline-flex min-h-12 items-center justify-center rounded-lg bg-cyan-500 px-7 text-sm font-semibold text-black transition-colors hover:bg-cyan-400 ${ringDark}`}
              >
                {ctaLink.label}
              </Link>
              <Link
                href="/retea"
                className={`inline-flex min-h-12 items-center justify-center rounded-lg border border-neutral-700 px-7 text-sm font-semibold text-white transition-colors hover:border-neutral-500 hover:bg-neutral-900 ${ringDark}`}
              >
                Vezi rețeaua de automate
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Conținut principal */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
        <div className="lg:col-span-4">
          <Link href="/" aria-label={brand.name} className={`inline-block rounded-sm ${ringDark}`}>
            <Logo variant="dark" />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-neutral-400">{brand.description}</p>
          <address className="mt-6 flex max-w-sm items-start gap-2.5 text-sm not-italic text-neutral-400">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 18s6-5.2 6-10a6 6 0 10-12 0c0 4.8 6 10 6 10z" />
              <circle cx="10" cy="8" r="2.2" />
            </svg>
            <span>{brand.contact.address}</span>
          </address>
        </div>

        {/* Pe mobil: două coloane deschise, fără acordeon, zone de atingere de ~44 px.
            Dacă numărul de coloane e impar, ultima ocupă tot rândul. */}
        <nav
          aria-label="Navigare subsol"
          className="grid grid-cols-2 gap-x-6 gap-y-9 border-t border-neutral-800 pt-9 sm:grid-cols-3 lg:col-span-8 lg:border-t-0 lg:pl-10 lg:pt-0"
        >
          {footerColumns.map((col) => (
            <div
              key={col.title}
              className="[&:last-child:nth-child(odd)]:col-span-2 sm:[&:last-child:nth-child(odd)]:col-span-1"
            >
              <h3 className="flex items-center gap-2.5 border-b border-neutral-800 pb-3 text-sm font-semibold text-white">
                <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-cyan-400" />
                {col.title}
              </h3>
              <ul className="mt-1.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className={`inline-flex w-full items-center rounded-sm py-2.5 text-sm text-neutral-400 transition-colors hover:text-white active:text-cyan-400 lg:py-2 ${ringDark}`}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* ===== SUPRAFAȚA LAPTELUI ===== */}
      <div aria-hidden="true" className="relative h-10 w-full overflow-hidden sm:h-14 lg:h-20">
        {/* val din spate, mai transparent, în sens invers */}
        <svg
          className="vm-wave-b absolute bottom-0 left-0 h-full w-[200%]"
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
          fill="rgba(250,250,250,0.35)"
        >
          <path d={WAVE_PATH} />
        </svg>
        {/* val din față, plin */}
        <svg
          className="vm-wave-a absolute bottom-0 left-0 h-[80%] w-[200%]"
          viewBox="0 0 2880 120"
          preserveAspectRatio="none"
          fill={MILK}
        >
          <path d={WAVE_PATH} />
        </svg>
      </div>

      {/* ===== LAPTELE ===== */}
      <div style={{ backgroundColor: MILK }} className="text-neutral-600">
        <div className="mx-auto max-w-7xl space-y-5 px-4 pt-4 text-xs sm:px-6 lg:px-8">
          {/* Plăți și cloud */}
          <div className="flex flex-col items-start justify-between gap-5 border-b border-neutral-300 pb-5 md:flex-row md:items-center">
            <div className="flex select-none flex-wrap items-center gap-x-5 gap-y-3">
              <span className="text-sm font-extrabold tracking-tight text-sky-600">
                viva<span className="font-normal text-neutral-500">.com</span>
              </span>

              <span className="text-sm font-black italic tracking-wider text-neutral-800">VISA</span>

              <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-tight text-neutral-800">
                <span className="inline-flex -space-x-1.5">
                  <span className="h-3 w-3 rounded-full bg-sky-500" />
                  <span className="h-3 w-3 rounded-full bg-neutral-400" />
                </span>
                mastercard
              </span>

              <span className="text-xs font-bold tracking-tight text-neutral-800">{'\uF8FF'} Pay</span>

              <span className="text-xs font-bold tracking-tight text-neutral-800">
                <span className="text-sky-600">G</span> Pay
              </span>
            </div>

            <div className="flex select-none flex-wrap items-center gap-x-5 gap-y-3">
              <span className="text-[11px] uppercase tracking-wider text-neutral-500">Cloud</span>

              <div className="flex items-center gap-1.5 text-neutral-800">
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 76 65"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
                </svg>
                <span className="text-sm font-semibold tracking-tight">Vercel</span>
              </div>

              <span className="text-neutral-400">·</span>

              <div className="flex items-center gap-1.5 text-neutral-800">
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <path d="M12 12l9-5M12 12v10M12 12L3 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                <span className="text-sm font-semibold tracking-tight">Neon</span>
              </div>
            </div>
          </div>

          {/* Legal și copyright */}
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <nav aria-label="Informații legale">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
                {legalLinks.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className={`inline-block rounded-sm py-1.5 transition-colors hover:text-black hover:underline hover:underline-offset-4 ${ringLight}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href="https://anpc.ro"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={`inline-block rounded-sm py-1.5 transition-colors hover:text-black hover:underline hover:underline-offset-4 ${ringLight}`}
                  >
                    ANPC – SAL<span className="sr-only"> (se deschide într-o filă nouă)</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://europa.eu"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={`inline-block rounded-sm py-1.5 transition-colors hover:text-black hover:underline hover:underline-offset-4 ${ringLight}`}
                  >
                    Soluționarea Litigiilor<span className="sr-only"> (se deschide într-o filă nouă)</span>
                  </a>
                </li>
              </ul>
            </nav>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              <p>
                © <CurrentYear /> <strong className="font-medium text-neutral-900">{brand.name}</strong>. All rights
                reserved & crafted by BM • Vendor Milk Ltd.
              </p>
              <p className="text-[11px] text-neutral-500">Sisteme automate de distribuție lapte proaspăt</p>
            </div>
          </div>
        </div>

        {/* Semnătura: numele mărcii, uriaș, decupat la baza paginii */}
        <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden px-4 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden">
            <p className="translate-y-[14%] whitespace-nowrap text-center text-[clamp(3rem,12.5vw,11rem)] font-black uppercase leading-[0.85] tracking-tighter text-neutral-950">
              Vendormilk
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}