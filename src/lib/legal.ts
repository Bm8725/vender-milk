/**
 * src/lib/legal.ts
 * Datele operatorului, folosite în toate paginile legale.
 * COMPLETEAZĂ toate valorile marcate cu TODO înainte de publicare.
 */
export const LEGAL = {
  brand: 'vendormilk.online',
  companyName: 'TODO – legal company name (e.g. XYZ S.R.L.)',
  cui: 'TODO – VAT / tax ID (CUI)',
  regCom: 'TODO – trade register no. (J../../....)',
  address: 'TODO – registered office address',
  privacyEmail: 'TODO – privacy contact email',
  updated: '16 December 2026',
} as const;

/** Persoane / firme care primesc date de la noi. Editează lista după ce stabilești furnizorii. */
export const PROCESSORS: { name: string; purpose: string }[] = [
  { name: 'Viva.com', purpose: 'Card payment processing (Smart Checkout, Google Pay, Apple Pay).' },
  { name: 'Neon', purpose: 'Database and authentication hosting.' },
  { name: 'TODO – hosting provider', purpose: 'Website hosting and delivery.' },
  { name: 'Couriers and transport companies', purpose: 'Delivery of your order (name, address, phone).' },
];