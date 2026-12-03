/**
 * src/app/(site)/layout.tsx
 * Pune bara de sus și footerul pe toate paginile publice din (site).
 * Același fișier, la fel, în src/app/(retea)/layout.tsx.
 */
import SiteShell from '@/components/layout/SiteShell';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}