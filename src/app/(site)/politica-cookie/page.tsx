/**
 * src/app/(site)/politica-cookie/page.tsx
 * Politica Cookie. Doar cookie-uri esențiale. Dacă adaugi analytics/publicitate, actualizează
 * pagina și înlocuiește CookieNotice cu un banner de consimțământ.
 */
import type { Metadata } from 'next';
import LegalPage, { LegalSection } from '@/components/site/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Politica Cookie | vendormilk.online',
  description: 'Ce module cookie utilizează vendormilk.online și în ce scop.',
};

const COOKIES: { name: string; purpose: string; duration: string }[] = [
  {
    name: 'vm_cart',
    purpose: 'Reține produsele adăugate în coșul dumneavoastră de cumpărături.',
    duration: '30 de zile',
  },
  {
    name: 'Cookie de sesiune (autentificare)',
    purpose: 'Vă menține autentificat în cont. Setat de furnizorul nostru de autentificare.',
    duration: 'Pe durata sesiunii sau conform setărilor furnizorului',
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage title="Politica Cookie" updated={LEGAL.updated}>
      <p>
        Modulele cookie sunt fișiere de mici dimensiuni stocate pe dispozitivul dumneavoastră.{' '}
        {LEGAL.brand} utilizează exclusiv cookie-uri strict necesare pentru funcționarea site-ului.
        Nu folosim cookie-uri de publicitate, profilare sau analiză (analytics).
      </p>

      <LegalSection title="Cookie-uri esențiale">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="border border-slate-200 px-3 py-2 font-semibold">Cookie</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Scop</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Durată</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((c) => (
                <tr key={c.name} className="align-top">
                  <td className="border border-slate-200 px-3 py-2 font-mono text-slate-900">
                    {c.name}
                  </td>
                  <td className="border border-slate-200 px-3 py-2">{c.purpose}</td>
                  <td className="border border-slate-200 px-3 py-2">{c.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Cookie-urile esențiale nu necesită consimțământul dumneavoastră, deoarece fără ele coșul
          de cumpărături și autentificarea nu pot funcționa. De asemenea, salvăm o mică setare locală
          în browser (<span className="font-mono">vm_notice_v1</span>) pentru a reține că ați
          închis notificarea privind cookie-urile. Aceasta nu este trimisă către serverele noastre.
        </p>
      </LegalSection>

      <LegalSection title="Plăți online">
        <p>
          Atunci când plătiți cu cardul, sunteți redirecționat către pagina securizată a{' '}
          <strong>Viva.com</strong>. Acea pagină este operată de Viva.com și poate seta propriile
          cookie-uri, guvernate de politicile lor de confidențialitate.
        </p>
      </LegalSection>

      <LegalSection title="Gestionarea cookie-urilor">
        <p>
          Puteți șterge sau bloca modulele cookie din setările browserului dumneavoastră. Dacă
          blocați cookie-urile esențiale, coșul de cumpărături și autentificarea în cont nu vor
          funcționa.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Întrebări legate de această politică:{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. Consultați și{' '}
          <a href="/politica-confidentialitate" className="underline">
            Politica de Confidențialitate
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
