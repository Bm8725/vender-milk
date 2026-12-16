/**
 * src/app/(site)/politica-confidentialitate/page.tsx
 * Privacy Policy (GDPR). Datele firmei vin din src/lib/legal.ts.
 */
import type { Metadata } from 'next';
import LegalPage, { LegalSection } from '@/components/site/LegalPage';
import { LEGAL, PROCESSORS } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy | vendormilk.online',
  description: 'How vendormilk.online collects, uses and protects your personal data.',
};

const ROWS: { purpose: string; data: string; basis: string; retention: string }[] = [
  {
    purpose: 'Processing and delivering your orders',
    data: 'Name, email, phone, company details (name, tax ID, trade register no.), billing and shipping address, ordered items, order notes, payment method and status.',
    basis: 'Performance of a contract (Art. 6(1)(b) GDPR)',
    retention: 'For the period required by Romanian accounting and tax law.',
  },
  {
    purpose: 'Card payments',
    data: 'Handled by Viva.com on its payment page. We do not see or store your card number. We receive the payment status and a transaction ID.',
    basis: 'Performance of a contract (Art. 6(1)(b) GDPR)',
    retention: 'Transaction ID and status are kept with the order.',
  },
  {
    purpose: 'Quote requests and enquiries',
    data: 'Name, email, phone, company name, products and message.',
    basis: 'Steps taken at your request before a contract (Art. 6(1)(b) GDPR)',
    retention: 'Until the request is handled and up to 3 years afterwards (general limitation period).',
  },
  {
    purpose: 'User accounts',
    data: 'Email, name, phone, organisation and role.',
    basis: 'Performance of a contract (Art. 6(1)(b) GDPR)',
    retention: 'While the account is active, then until you ask for deletion, subject to legal obligations.',
  },
  {
    purpose: 'Invoicing, tax and accounting',
    data: 'Billing details and order amounts.',
    basis: 'Legal obligation (Art. 6(1)(c) GDPR)',
    retention: 'For the period required by Romanian accounting and tax law.',
  },
  {
    purpose: 'Website security and fraud prevention',
    data: 'Technical data such as IP address, browser type and request logs.',
    basis: 'Legitimate interest in keeping the site secure (Art. 6(1)(f) GDPR)',
    retention: 'For a limited period set by our hosting provider.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={LEGAL.updated}>
      <p>
        This policy explains how {LEGAL.brand} collects and uses your personal data when you browse
        the site, request a quote, create an account or place an order, and what rights you have.
      </p>

      <LegalSection title="1. Who we are">
        <p>
          The controller of your personal data is <strong>{LEGAL.companyName}</strong>, tax ID{' '}
          {LEGAL.cui}, trade register no. {LEGAL.regCom}, registered office: {LEGAL.address}.
        </p>
        <p>
          Privacy contact: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>
        </p>
      </LegalSection>

      <LegalSection title="2. What data we use, why, and for how long">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="border border-slate-200 px-3 py-2 font-semibold">Purpose</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Data</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Legal basis</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Retention</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.purpose} className="align-top">
                  <td className="border border-slate-200 px-3 py-2 font-medium text-slate-900">{r.purpose}</td>
                  <td className="border border-slate-200 px-3 py-2">{r.data}</td>
                  <td className="border border-slate-200 px-3 py-2">{r.basis}</td>
                  <td className="border border-slate-200 px-3 py-2">{r.retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Providing the data marked as required in our forms is necessary to handle your order or
          request. Without it we cannot process it. We do not use your data for marketing and we do
          not sell it.
        </p>
      </LegalSection>

      <LegalSection title="3. Who receives your data">
        <p>We share data only when needed for the purposes above, with:</p>
        <ul>
          {PROCESSORS.map((p) => (
            <li key={p.name}>
              <strong>{p.name}</strong>: {p.purpose}
            </li>
          ))}
          <li>
            <strong>Public authorities and advisers</strong>: where the law requires it (for example
            tax authorities, accountants, legal advisers).
          </li>
        </ul>
        <p>
          Service providers act on our instructions, except payment providers, which also process
          payment data under their own privacy notices.
        </p>
      </LegalSection>

      <LegalSection title="4. Transfers outside the EEA">
        <p>
          If a provider processes data outside the European Economic Area, we rely on an adequacy
          decision or appropriate safeguards such as the European Commission&rsquo;s Standard
          Contractual Clauses.
        </p>
      </LegalSection>

      <LegalSection title="5. Cookies">
        <p>
          We use only essential cookies (shopping cart and sign-in). See our{' '}
          <a href="/politica-cookie">Cookie Policy</a>.
        </p>
      </LegalSection>

      <LegalSection title="6. Your rights">
        <p>Under the GDPR you have the right to:</p>
        <ul>
          <li>access the personal data we hold about you;</li>
          <li>have inaccurate data corrected;</li>
          <li>have your data erased, where no legal obligation requires us to keep it;</li>
          <li>restrict the processing of your data;</li>
          <li>receive your data in a portable format;</li>
          <li>object to processing based on our legitimate interest.</li>
        </ul>
        <p>
          To exercise a right, write to <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
          We reply within one month. We may ask you to confirm your identity.
        </p>
        <p>
          You also have the right to lodge a complaint with the Romanian data protection authority,
          ANSPDCP (<a href="https://www.dataprotection.ro" rel="noopener noreferrer">www.dataprotection.ro</a>),
          or with the authority in your country of residence.
        </p>
      </LegalSection>

      <LegalSection title="7. Automated decisions">
        <p>We do not make decisions based solely on automated processing that significantly affect you.</p>
      </LegalSection>

      <LegalSection title="8. Security">
        <p>
          We protect your data with technical and organisational measures, including encrypted
          connections (HTTPS) and access controls. Card details are entered only on the payment
          provider&rsquo;s page.
        </p>
      </LegalSection>

      <LegalSection title="9. Minors">
        <p>The site is intended for businesses and adults. We do not knowingly collect data from minors.</p>
      </LegalSection>

      <LegalSection title="10. Changes to this policy">
        <p>
          We may update this policy. The date at the top shows the latest version. Significant
          changes will be announced on the site.
        </p>
      </LegalSection>
    </LegalPage>
  );
}