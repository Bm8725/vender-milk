/**
 * ============================================================================
 * File:        src/app/(site)/layout.tsx
 * Project:     VendorMilk (vendormilk.online)
 * Description: Public site layout wrapper providing navigation, responsive
 *              structure, and unified branding for VendorMilk — a digitalized
 *              platform built to modernize sales, telemetry, and real-time
 *              monitoring for self-service milk vending machines. AI. 
 *
 * Website:     https://vendormilk.online
 * Author:      B. Marius (BM)
 * Owner:       B. Marius (BM) — Legal Owner & Sole Rights Holder (2026–2027)
 * GitHub:      https://github.com/Bm8725/vender-milk
 * Version:     0.9.13 Basic BETA
 * Copyright:   © 2026–2027 B. Marius (BM). All Rights Reserved.
 *              Unauthorized copying, distribution, or modification is strictly
 *              prohibited.
 * ============================================================================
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
//************************************    end of story ***************************************** */