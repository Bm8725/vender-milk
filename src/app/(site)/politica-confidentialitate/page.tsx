/**
 * src/app/(site)/politica-confidentialitate/page.tsx
 * Politica de Confidențialitate (GDPR). Datele firmei vin din src/lib/legal.ts.
 */
import type { Metadata } from 'next';
import LegalPage, { LegalSection } from '@/components/site/LegalPage';
import { LEGAL, PROCESSORS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Politica de Confidențialitate | vendormilk.online',
  description: 'Modul în care vendormilk.online colectează și protejează datele dumneavoastră.',
};

const ROWS = [
  {
    purpose: 'Comenzi și livrare',
    data: 'Nume, e-mail, telefon, date firmă (CUI, Reg. Com.), adresă facturare/livrare, detalii comandă.',
    basis: 'Executarea contractului (Art. 6(1)(b) GDPR)',
    retention: 'Conform legislației fiscale și contabile.',
  },
  {
    purpose: 'Plăți cu cardul',
    data: 'Procesate de Viva.com. Nu stocăm datele cardului, ci doar ID-ul și statusul tranzacției.',
    basis: 'Executarea contractului (Art. 6(1)(b) GDPR)',
    retention: 'Păstrate împreună cu istoricul comenzii.',
  },
  {
    purpose: 'Cereri de ofertă',
    data: 'Nume, e-mail, telefon, companie/fermă, produsele vizate și mesajul transmis.',
    basis: 'Demersuri precontractuale (Art. 6(1)(b) GDPR)',
    retention: 'Până la soluționare și max. 3 ani ulterior.',
  },
  {
    purpose: 'Conturi Portal',
    data: 'E-mail, nume, telefon, organizație și rol (Proprietar / Angajat).',
    basis: 'Executarea contractului (Art. 6(1)(b) GDPR)',
    retention: 'Pe durata existenței contului sau până la ștergere.',
  },
  {
    purpose: 'Securitate și jurnale',
    data: 'Adresă IP, browser și jurnale tehnice de cereri (logs).',
    basis: 'Interes legitim (Art. 6(1)(f) GDPR)',
    retention: 'Perioadă limitată, stabilită de furnizorul de hosting.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Politica de Confidențialitate" updated={LEGAL.updated}>
      <p>
        Această politică descrie modul în care {LEGAL.brand} prelucrează datele dumneavoastră la
        utilizarea platformei și drepturile de care beneficiați.
      </p>

      <LegalSection title="1. Cine suntem">
        <p>
          Operatorul datelor este <strong>{LEGAL.companyName}</strong>, CUI {LEGAL.cui}, Reg. Com.{' '}
          {LEGAL.regCom}, sediu: {LEGAL.address}. Platforma oferă infrastructura tehnică; pentru
          comenzi, datele sunt transmise comerciantului partener care onorează vânzarea. Contact:{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </LegalSection>

      <LegalSection title="2. Date prelucrate, scop și durată">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="border border-slate-200 px-3 py-2 font-semibold">Scop</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Date</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Temei legal</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Stocare</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.purpose} className="align-top">
                  <td className="border border-slate-200 px-3 py-2 font-medium text-slate-900">
                    {r.purpose}
                  </td>
                  <td className="border border-slate-200 px-3 py-2">{r.data}</td>
                  <td className="border border-slate-200 px-3 py-2">{r.basis}</td>
                  <td className="border border-slate-200 px-3 py-2">{r.retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Datele obligatorii din formulare sunt necesare procesării cererilor. Nu vindem datele și
          nu le folosim pentru marketing.
        </p>
      </LegalSection>

      <LegalSection title="3. Infrastructură și destinatari">
        <ul>
          <li>
            <strong>Vercel Inc.</strong>: găzduirea și rularea codului aplicației.
          </li>
          <li>
            <strong>Neon</strong>: găzduirea securizată a bazei de date cloud (PostgreSQL).
          </li>
          <li>
            <strong>Comercianți parteneri și curieri</strong>: facturarea și livrarea comenzilor.
          </li>
          {PROCESSORS.map((p) => (
            <li key={p.name}>
              <strong>{p.name}</strong>: {p.purpose}
            </li>
          ))}
          <li>
            <strong>Autorități publice</strong>: doar atunci când legea o impune.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Transferuri internaționale și securitate">
        <p>
          Anumiți furnizori cloud (ex. Vercel, Neon) pot procesa date în afara SEE în baza EU-US
          Data Privacy Framework sau a Clauzelor Contractuale Standard. Protejăm datele prin
          conexiuni criptate (HTTPS) și control strict al accesului. Site-ul se adresează exclusiv
          adulților (18+) și nu utilizează decizii automate cu impact juridic.
        </p>
      </LegalSection>

      <LegalSection title="5. Cookie-uri">
        <p>
          Folosim doar cookie-uri esențiale (coș și autentificare). Detalii în{' '}
          <a href="/politica-cookie" className="underline">
            Politica Cookie
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="6. Drepturile dumneavoastră">
        <p>
          Conform GDPR, aveți dreptul de acces, rectificare, ștergere, restricționare, portabilitate
          și opoziție. Solicitarile se trimit la{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> (răspuns în max. 30 de
          zile). De asemenea, vă puteți adresa ANSPDCP (
          <a href="https://dataprotection.ro" target="_blank" rel="noopener noreferrer">
            www.dataprotection.ro
          </a>
          ). Putem actualiza această politică, data de sus indicând ultima versiune.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
