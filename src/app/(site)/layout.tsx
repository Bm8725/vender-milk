/**
 * src/app/(site)/layout.tsx
 * 
 *  src/app/(retea)/layout.tsx.
 */
import SiteShell from '@/components/layout/SiteShell';
import CookieNotice from '@/components/site/CookieNotice';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell>
      <CookieNotice />
      {children}
    </SiteShell>
  );
}