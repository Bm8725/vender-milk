/**
 * src/app/(site)/checkout/page.tsx
 * Checkout — creates a real Order. Cash on delivery (COD) works now;
 * card / Google Pay / Apple Pay will all go through Viva (integration pending).
 * author: BM 2026 19-12-2026
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import PayButton from '@/components/site/PayButton';

export const metadata: Metadata = {
  title: 'Checkout | vendormilk.online',
  robots: { index: false, follow: false },
};

const CART_COOKIE = 'vm_cart';
const MAX_QTY = 9999;
const MAX_ITEMS = 50;

const COD_FEE = 0;
const CARD_ENABLED = false;

// Transport: 6 EUR dacă subtotalul e ≤ 150 RON, gratuit peste 150 RON
const SHIPPING_FEE_EUR = 6;
const FREE_SHIPPING_FROM_RON = 150;
const EUR_RON = 5.1; // curs fix, ajustează-l când vrei

function shippingFor(subtotal: number, currency: string): number {
  const inRon =
    currency === 'RON' ? subtotal : currency === 'EUR' ? subtotal * EUR_RON : null;
  if (inRon === null || inRon > FREE_SHIPPING_FROM_RON) return 0;
  return currency === 'EUR'
    ? SHIPPING_FEE_EUR
    : Math.round(SHIPPING_FEE_EUR * EUR_RON * 100) / 100; // 6 EUR în RON
}

const EUROPEAN_COUNTRIES = [
  { code: 'RO', name: 'România', flag: '🇷🇴' },
  { code: 'MD', name: 'Moldova', flag: '🇲🇩' },
  { code: 'BG', name: 'Bulgaria', flag: '🇧🇬' },
  { code: 'HU', name: 'Ungaria', flag: '🇭🇺' },
  { code: 'RS', name: 'Serbia', flag: '🇷🇸' },
  { code: 'UA', name: 'Ucraina', flag: '🇺🇦' },
  { code: 'PL', name: 'Polonia', flag: '🇵🇱' },
  { code: 'CZ', name: 'Cehia', flag: '🇨🇿' },
  { code: 'SK', name: 'Slovacia', flag: '🇸🇰' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹' },
  { code: 'DE', name: 'Germania', flag: '🇩🇪' },
  { code: 'IT', name: 'Italia', flag: '🇮🇹' },
  { code: 'FR', name: 'Franța', flag: '🇫🇷' },
  { code: 'ES', name: 'Spania', flag: '🇪🇸' },
  { code: 'PT', name: 'Portugalia', flag: '🇵🇹' },
  { code: 'GR', name: 'Grecia', flag: '🇬🇷' },
  { code: 'NL', name: 'Olanda', flag: '🇳🇱' },
  { code: 'BE', name: 'Belgia', flag: '🇧🇪' },
  { code: 'CH', name: 'Elveția', flag: '🇨🇭' },
  { code: 'GB', name: 'Regatul Unit', flag: '🇬🇧' },
  { code: 'IE', name: 'Irlanda', flag: '🇮🇪' },
  { code: 'SE', name: 'Suedia', flag: '🇸🇪' },
  { code: 'NO', name: 'Norvegia', flag: '🇳🇴' },
  { code: 'DK', name: 'Danemarca', flag: '🇩🇰' },
  { code: 'FI', name: 'Finlanda', flag: '🇫🇮' },
  { code: 'LT', name: 'Lituania', flag: '🇱🇹' },
  { code: 'LV', name: 'Letonia', flag: '🇱🇻' },
  { code: 'EE', name: 'Estonia', flag: '🇪🇪' },
  { code: 'HR', name: 'Croația', flag: '🇭🇷' },
  { code: 'SI', name: 'Slovenia', flag: '🇸🇮' },
  { code: 'BA', name: 'Bosnia și Herțegovina', flag: '🇧🇦' },
  { code: 'ME', name: 'Muntenegru', flag: '🇲🇪' },
  { code: 'MK', name: 'Macedonia de Nord', flag: '🇲🇰' },
  { code: 'AL', name: 'Albania', flag: '🇦🇱' },
  { code: 'XK', name: 'Kosovo', flag: '🇽🇰' },
] as const;

const PAYMENT_OPTIONS = [
  {
    value: 'CARD',
    online: true,
    title: 'Credit / debit card',
    desc: 'Visa, Mastercard and other cards. Pay securely online via Viva.',
  },
  {
    value: 'GOOGLE_PAY',
    online: true,
    title: 'Google Pay',
    desc: 'Pay with your Google account. Processed by Viva.',
  },
  {
    value: 'APPLE_PAY',
    online: true,
    title: 'Apple Pay',
    desc: 'Pay with Apple Pay on supported devices. Processed by Viva.',
  },
  {
    value: 'COD',
    online: false,
    title: 'Cash on delivery',
    desc: 'Pay the courier when you receive the order.',
  },
] as const;

type PaymentChannel = (typeof PAYMENT_OPTIONS)[number]['value'];

const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const ERRORS: Record<string, string> = {
  date: 'Please fill in your name, a valid email and a valid phone number.',
  adresa: 'Please complete the billing and shipping address (street, city, county).',
  acord: 'Please confirm that you have read the Privacy Policy.',
  gol: 'Your cart is empty.',
  plata: 'Please choose a payment method.',
  card: 'Online payment is not available yet. Please choose cash on delivery.',
  moneda: 'Your cart contains products in different currencies. Please order them separately.',
  server: 'We could not process the order. Please try again.',
};

const money = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+()\-\s.]{7,20}$/;
const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

type CartItem = { id: string; q: number };

function parseCart(raw: string | undefined): CartItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: CartItem[] = [];
    for (const x of arr) {
      if (x && typeof x.id === 'string' && Number.isInteger(x.q) && x.q > 0) {
        out.push({ id: x.id.slice(0, 64), q: Math.min(x.q, MAX_QTY) });
      }
      if (out.length >= MAX_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function currentUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return null;
  return db.user.findUnique({
    where: { email: session.user.email },
    include: { organization: true },
  });
}

async function submitCheckout(formData: FormData) {
  'use server';
  const back: (code: string) => never = (code) => redirect(`/checkout?eroare=${code}`);

  if (str(formData, 'website')) redirect('/');

  const contactName = str(formData, 'contactName').slice(0, 100);
  const contactEmail = str(formData, 'contactEmail').slice(0, 120);
  const contactPhone = str(formData, 'contactPhone').slice(0, 20);
  const companyName = str(formData, 'companyName').slice(0, 120) || null;
  const companyCui = str(formData, 'companyCui').slice(0, 20) || null;
  const companyReg = str(formData, 'companyReg').slice(0, 30) || null;

  const billingStreet = str(formData, 'billingStreet').slice(0, 200);
  const billingCity = str(formData, 'billingCity').slice(0, 80);
  const billingCounty = str(formData, 'billingCounty').slice(0, 80);
  const billingPostal = str(formData, 'billingPostal').slice(0, 20);
  const billingCountry = str(formData, 'billingCountry').slice(0, 60) || 'România';

  const sameAsBilling = formData.get('sameAsBilling') === 'on';
  const shippingStreet = sameAsBilling ? billingStreet : str(formData, 'shippingStreet').slice(0, 200);
  const shippingCity = sameAsBilling ? billingCity : str(formData, 'shippingCity').slice(0, 80);
  const shippingCounty = sameAsBilling ? billingCounty : str(formData, 'shippingCounty').slice(0, 80);
  const shippingPostal = sameAsBilling ? billingPostal : str(formData, 'shippingPostal').slice(0, 20);
  const shippingCountry = sameAsBilling
    ? billingCountry
    : str(formData, 'shippingCountry').slice(0, 60) || 'România';

  const notes = str(formData, 'notes').slice(0, 2000) || null;

  const channel = str(formData, 'paymentMethod') as PaymentChannel;
  const option = PAYMENT_OPTIONS.find((o) => o.value === channel);
  if (!option) back('plata');
  if (option.online && !CARD_ENABLED) back('card');
  const paymentMethod: 'COD' | 'CARD' = option.online ? 'CARD' : 'COD';
  const paymentChannel: PaymentChannel = option.value;

  if (!contactName || !EMAIL_RE.test(contactEmail) || !PHONE_RE.test(contactPhone)) back('date');
  if (!billingStreet || !billingCity || !billingCounty) back('adresa');
  if (!shippingStreet || !shippingCity || !shippingCounty) back('adresa');
  if (formData.get('consent') !== 'on') back('acord');

  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);
  if (cart.length === 0) back('gol');

  const products = await db.product.findMany({
    where: { id: { in: cart.map((i) => i.id) }, ...visible },
    select: { id: true, name: true, sku: true, basePrice: true, currency: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = cart.flatMap((i) => {
    const p = byId.get(i.id);
    return p ? [{ p, q: i.q }] : [];
  });
  if (lines.length === 0) back('gol');

  const currencies = new Set(lines.map((l) => l.p.currency));
  if (currencies.size > 1) back('moneda');
  const currency = lines[0].p.currency;

  const subtotalCents = lines.reduce(
    (a, l) => a + Math.round(Number(l.p.basePrice) * 100) * l.q,
    0,
  );
  const shippingCents = Math.round(shippingFor(subtotalCents / 100, currency) * 100);
  const codCents = paymentMethod === 'COD' ? Math.round(COD_FEE * 100) : 0;
  const totalCents = subtotalCents + shippingCents + codCents;

  const user = await currentUser();
  const organizationId = user?.organizationId ?? null;

  const year = new Date().getFullYear();
  const base = await db.order.count({
    where: { createdAt: { gte: new Date(`${year}-01-01T00:00:00Z`) } },
  });

  let accessToken: string | null = null;
  for (let attempt = 0; attempt < 5 && !accessToken; attempt++) {
    const orderNumber = `CMD-${year}-${String(base + 1 + attempt).padStart(4, '0')}`;
    try {
      const order = await db.order.create({
        data: {
          orderNumber,
          status: paymentMethod === 'COD' ? 'CONFIRMED' : 'PENDING_PAYMENT',
          subtotal: subtotalCents / 100,
          shippingCost: shippingCents / 100,
          codFee: codCents / 100,
          totalAmount: totalCents / 100,
          currency,
          paymentMethod,
          paymentStatus: 'UNPAID',
          contactName,
          contactEmail,
          contactPhone,
          companyName,
          companyCui,
          companyReg,
          billingStreet,
          billingCity,
          billingCounty,
          billingPostal,
          billingCountry,
          shippingStreet,
          shippingCity,
          shippingCounty,
          shippingPostal,
          shippingCountry,
          notes,
          organizationId,
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              productName: l.p.name,
              sku: l.p.sku,
              quantity: l.q,
              unitPrice: l.p.basePrice,
            })),
          },
        },
        select: { accessToken: true },
      });
      accessToken = order.accessToken;
    } catch (e) {
      if (errCode(e) !== 'P2002') break;
    }
  }
  if (!accessToken) back('server');

  void paymentChannel;

  jar.delete(CART_COOKIE);
  revalidatePath('/admin/comenzi');
  redirect(`/comanda/${accessToken}`);
}

const inputCls =
  'w-full border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900';

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
    </div>
  );
}

function PaymentIcons() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <div className="flex h-9 w-[52px] items-center justify-center rounded border border-slate-200 bg-white" title="Visa">
        <svg viewBox="0 0 48 16" className="h-3.5 w-auto" aria-hidden="true">
          <path
            fill="#1A1F71"
            d="M19.5 2.5h-3.2l-2 11h3.2l2-11zm13.4 7.2l1.7-4.6.9 4.6h-2.6zm3.5 3.8h3l-2.6-11h-2.8c-.6 0-1.1.3-1.3.9l-4.6 10.1h3.2l.6-1.7h4l.5 1.7zm-8.3-3.5c0-3.5-4.8-3.7-4.8-5.3 0-.5.5-.9 1.5-.9 1.3 0 2.5.3 3.4.6l.6-2.8c-.9-.3-2.1-.6-3.5-.6-3.7 0-6.3 2-6.3 4.8 0 2.1 1.9 3.2 3.3 3.9 1.5.7 2 .9 2 1.5 0 .8-.9 1.1-1.8 1.1-1.5 0-2.4-.4-3.6-.8l-.6 2.9c1.1.5 2.9.8 4.3.8 4.1 0 6.8-2 6.8-5.1zM12.2 2.5L7 13.5H3.7L1.2 4.2C1.1 3.7.9 3.5.5 3.3.1 3.1-.5 2.9-1.2 2.7l.1-.2h5.4c.7 0 1.3.5 1.5 1.3l1.3 7.1 3.3-8.4h3.3z"
          />
        </svg>
      </div>
      <div className="flex h-9 w-[52px] items-center justify-center rounded border border-slate-200 bg-white" title="Mastercard">
        <svg viewBox="0 0 48 30" className="h-5 w-auto" aria-hidden="true">
          <circle cx="18" cy="15" r="10" fill="#EB001B" />
          <circle cx="30" cy="15" r="10" fill="#F79E1B" />
          <path d="M24 7.5a10 10 0 0 1 0 15 10 10 0 0 1 0-15z" fill="#FF5F00" />
        </svg>
      </div>
      <div className="flex h-9 items-center justify-center rounded border border-slate-200 bg-white px-2.5" title="Google Pay">
        <span className="text-[11px] font-semibold tracking-tight">
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
          <span className="ml-0.5 text-slate-700">Pay</span>
        </span>
      </div>
      <div className="flex h-9 items-center justify-center rounded border border-slate-200 bg-white px-2.5" title="Apple Pay">
        <span className="flex items-center gap-0.5 text-[11px] font-semibold text-slate-900">
          <svg viewBox="0 0 17 20" className="h-3.5 w-auto" fill="currentColor" aria-hidden="true">
            <path d="M13.9 10.5c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.4.7 1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3-.1 0-2.1-.8-2.2-3.4zM11.5 3.8c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1.1 1.6-1 2.6 1 .1 1.9-.5 2.6-1.2z" />
          </svg>
          Pay
        </span>
      </div>
    </div>
  );
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ eroare?: string }>;
}) {
  const sp = await searchParams;
  const error = sp.eroare ? ERRORS[sp.eroare] : null;

  const jar = await cookies();
  const cart = parseCart(jar.get(CART_COOKIE)?.value);

  const [user, rows] = await Promise.all([
    currentUser(),
    cart.length
      ? db.product.findMany({
          where: { id: { in: cart.map((i) => i.id) }, ...visible },
          select: { id: true, name: true, sku: true, basePrice: true, currency: true },
        })
      : Promise.resolve([]),
  ]);

  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines = cart.flatMap((i) => {
    const p = byId.get(i.id);
    return p ? [{ ...p, q: i.q, unit: Number(p.basePrice) }] : [];
  });

  if (lines.length === 0) redirect('/cos');

  const totals = new Map<string, number>();
  for (const l of lines) totals.set(l.currency, (totals.get(l.currency) ?? 0) + l.unit * l.q);
  const pieces = lines.reduce((a, l) => a + l.q, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400"
        >
          <Link href="/" className="hover:text-slate-700">
            Home
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link href="/cos" className="hover:text-slate-700">
            Cart
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-slate-700">Checkout</span>
        </nav>

        <div className="mb-8 border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Checkout
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Complete your details and choose how you want to pay.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        <form action={submitCheckout} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="min-w-0 space-y-6">
            <section className="border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Contact details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <input
                    name="contactName"
                    required
                    maxLength={100}
                    autoComplete="name"
                    defaultValue={user?.fullName ?? ''}
                    className={inputCls}
                  />
                </Field>
                <Field label="Phone" required>
                  <input
                    name="contactPhone"
                    type="tel"
                    required
                    maxLength={20}
                    autoComplete="tel"
                    inputMode="tel"
                    defaultValue={user?.phone ?? ''}
                    className={inputCls}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Email" required>
                    <input
                      name="contactEmail"
                      type="email"
                      required
                      maxLength={120}
                      autoComplete="email"
                      inputMode="email"
                      defaultValue={user?.email ?? ''}
                      className={inputCls}
                    />
                  </Field>
                </div>
              </div>
            </section>

            <section className="border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Company details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company name">
                  <input
                    name="companyName"
                    maxLength={120}
                    autoComplete="organization"
                    defaultValue={user?.organization?.name ?? ''}
                    className={inputCls}
                  />
                </Field>
                <Field label="Tax ID (CUI / CIF)">
                  <input name="companyCui" maxLength={20} placeholder="RO12345678" className={inputCls} />
                </Field>
                <Field label="Trade register no.">
                  <input name="companyReg" maxLength={30} placeholder="J40/1234/2020" className={inputCls} />
                </Field>
              </div>
            </section>

            <section className="border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Billing address
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Street, number, building" required>
                    <input
                      name="billingStreet"
                      required
                      maxLength={200}
                      autoComplete="street-address"
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Field label="City" required>
                  <input name="billingCity" required maxLength={80} autoComplete="address-level2" className={inputCls} />
                </Field>
                <Field label="County / State" required>
                  <input name="billingCounty" required maxLength={80} autoComplete="address-level1" className={inputCls} />
                </Field>
                <Field label="Postal code">
                  <input name="billingPostal" maxLength={20} autoComplete="postal-code" className={inputCls} />
                </Field>
                <Field label="Country">
                  <select name="billingCountry" defaultValue="România" className={inputCls}>
                    {EUROPEAN_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.name}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </section>

            <section className="border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Shipping address
              </h2>
              <label className="mb-4 flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="sameAsBilling"
                  defaultChecked
                  className="h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Same as billing address
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Street, number, building">
                    <input name="shippingStreet" maxLength={200} className={inputCls} />
                  </Field>
                </div>
                <Field label="City">
                  <input name="shippingCity" maxLength={80} className={inputCls} />
                </Field>
                <Field label="County / State">
                  <input name="shippingCounty" maxLength={80} className={inputCls} />
                </Field>
                <Field label="Postal code">
                  <input name="shippingPostal" maxLength={20} className={inputCls} />
                </Field>
                <Field label="Country">
                  <select name="shippingCountry" defaultValue="România" className={inputCls}>
                    {EUROPEAN_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.name}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </section>

            <section className="border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Notes
              </h2>
              <Field label="Message (optional)">
                <textarea
                  name="notes"
                  rows={3}
                  maxLength={2000}
                  className={inputCls}
                  placeholder="Additional details..."
                />
              </Field>
            </section>
          </div>

          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <div className="border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-5">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Order summary
                </h2>
                <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto text-sm">
                  {lines.map((l) => (
                    <li key={l.id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate text-slate-600">
                        {l.q}× {l.name}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-900">
                        {money(l.unit * l.q)} {l.currency}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Items</dt>
                    <dd className="font-medium tabular-nums">{pieces}</dd>
                  </div>

                  {[...totals.entries()].map(([cur, sum]) => {
                    const ship = shippingFor(sum, cur);
                    return (
                      <div key={cur} className="space-y-2">
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Subtotal</dt>
                          <dd className="tabular-nums text-slate-900">
                            {money(sum)} {cur}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Shipping</dt>
                          <dd className="tabular-nums text-slate-900">
                            {ship > 0 ? `${money(ship)} ${cur}` : 'Free'}
                          </dd>
                        </div>
                        <div className="flex justify-between border-t border-slate-100 pt-3">
                          <dt className="font-semibold text-slate-900">Total</dt>
                          <dd className="text-lg font-semibold tabular-nums text-slate-900">
                            {money(sum + ship)}{' '}
                            <span className="text-xs font-medium text-slate-500">{cur}</span>
                          </dd>
                        </div>
                      </div>
                    );
                  })}
                </dl>
                {COD_FEE > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Cash on delivery fee: {money(COD_FEE)} RON.
                  </p>
                )}
              </div>

              <div className="space-y-4 px-5 py-5">
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Payment method
                  </legend>

                  {PAYMENT_OPTIONS.map((o) => {
                    const disabled = o.online && !CARD_ENABLED;
                    return (
                      <label
                        key={o.value}
                        className={`flex items-start gap-3 border px-3.5 py-3 text-sm transition ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                            : 'cursor-pointer border-slate-300 has-[:checked]:border-slate-900 has-[:checked]:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={o.value}
                          required
                          disabled={disabled}
                          defaultChecked={o.value === 'COD'}
                          className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium text-slate-900">{o.title}</span>
                          <span className="block text-xs text-slate-500">
                            {disabled ? 'Coming soon.' : o.desc}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                <label className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    name="consent"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <span>
                    I have read the{' '}
                    <Link
                      href="/politica-confidentialitate"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-slate-900 underline underline-offset-2"
                    >
                      Privacy Policy
                    </Link>{' '}
                    and understand how my data is used to process this order.
                  </span>
                </label>

                <PayButton />

                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Payment methods
                  </p>
                  <PaymentIcons />
                </div>

                <Link
                  href="/cos"
                  className="block text-center text-sm font-medium text-slate-500 transition hover:text-slate-800"
                >
                  ← Back to cart
                </Link>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}