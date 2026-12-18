/**
 * src/app/(site)/layout.tsx
 * 
 *  
 */
import SiteShell from '@/components/layout/SiteShell';
import CookieNotice from '@/components/site/CookieNotice';
import ContactFab from '@/components/site/ContactFab';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <CookieNotice />
      {children}
      <ContactFab />
    </SiteShell>
  );
}