/**
 * src/app/(site)/politica-cookie/page.tsx
 * Cookie Policy. Doar cookie-uri esențiale. Dacă adaugi analytics/publicitate, actualizează
 * pagina și înlocuiește CookieNotice cu un banner de consimțământ.
 */
import type { Metadata } from 'next';
import LegalPage, { LegalSection } from '@/components/site/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Cookie Policy | vendormilk.online',
  description: 'Which cookies vendormilk.online uses and why.',
};

const COOKIES: { name: string; purpose: string; duration: string }[] = [
  {
    name: 'vm_cart',
    purpose: 'Remembers the products in your shopping cart.',
    duration: '30 days',
  },
  {
    name: 'Sign-in session cookie',
    purpose: 'Keeps you signed in after you log in. Set by our authentication provider.',
    duration: 'Session or as set by the provider',
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage title="Cookie Policy" updated={LEGAL.updated}>
      <p>
        Cookies are small files stored on your device. {LEGAL.brand} uses only the cookies that are
        strictly necessary for the site to work. We do not use advertising, profiling or analytics
        cookies.
      </p>

      <LegalSection title="Essential cookies">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="border border-slate-200 px-3 py-2 font-semibold">Cookie</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Purpose</th>
                <th className="border border-slate-200 px-3 py-2 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((c) => (
                <tr key={c.name} className="align-top">
                  <td className="border border-slate-200 px-3 py-2 font-mono text-slate-900">{c.name}</td>
                  <td className="border border-slate-200 px-3 py-2">{c.purpose}</td>
                  <td className="border border-slate-200 px-3 py-2">{c.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Essential cookies do not require your consent. Without them the cart and sign-in cannot
          work. We also store a small browser setting (<span className="font-mono">vm_notice_v1</span>)
          to remember that you dismissed the cookie notice. It is not sent to our servers.
        </p>
      </LegalSection>

      <LegalSection title="Payments">
        <p>
          When you pay by card, you are redirected to the payment page of Viva.com. That page is
          operated by Viva.com and may set its own cookies, governed by its own policies.
        </p>
      </LegalSection>

      <LegalSection title="Managing cookies">
        <p>
          You can delete or block cookies in your browser settings. If you block essential cookies,
          the cart and sign-in will not work.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about this policy: <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. See also
          our <a href="/politica-confidentialitate">Privacy Policy</a>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}