import crypto from 'crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import SiteAnimations from '@/components/site/animations';
import QuoteItemsPicker from '@/components/site/QuoteItemsPicker';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cere ofertă | vendormilk.online',
  description: 'Solicită o ofertă personalizată pentru automate de lapte, tancuri de răcire sau consumabile.',
};

const CART_COOKIE = 'vm_cart';
const MAX_QTY = 9999;
const MAX_ITEMS = 50;
const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

const visible: Prisma.ProductWhereInput = {
  isActive: true,
  OR: [{ vendorId: null }, { vendor: { isActive: true } }],
};

const ERRORS: Record<string, string> = {
  date: 'Completează numele, un email valid, telefonul și acceptă politica de confidențialitate.',
  server: 'Nu am putut înregistra solicitarea. Încearcă din nou.',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

async function submitRfq(formData: FormData) {
  'use server';

  const contactName = str(formData, 'contactName').slice(0, 100);
  const contactEmail = str(formData, 'contactEmail').slice(0, 120);
  const contactPhone = str(formData, 'contactPhone').slice(0, 30);
  const companyName = str(formData, 'companyName').slice(0, 120) || null;
  const acquisitionType = str(formData, 'acquisitionType').slice(0, 40) || 'Cumpărare';
  const city = str(formData, 'city').slice(0, 120);
  const extraNotes = str(formData, 'notes').slice(0, 2000);
  const gdprAccepted = formData.get('gdpr') === 'on';

  if (!contactName || !EMAIL_RE.test(contactEmail) || !contactPhone || !gdprAccepted) {
    redirect('/cerere-oferta?eroare=date');
  }

  // Produsele ofertate: se validează în baza de date, nu după ce vine din formular
  const ids = formData.getAll('itemId').filter((v): v is string => typeof v === 'string');
  const qtys = formData.getAll('itemQty').filter((v): v is string => typeof v === 'string');

  const wanted = new Map<string, number>();
  ids.forEach((id, idx) => {
    const q = Math.min(MAX_QTY, Math.max(1, Math.trunc(Number(qtys[idx])) || 1));
    if (id && wanted.size < MAX_ITEMS) wanted.set(id, (wanted.get(id) ?? 0) + q);
  });

  const valid = wanted.size
    ? await db.product.findMany({
        where: { id: { in: [...wanted.keys()] }, ...visible },
        select: { id: true },
      })
    : [];
  const selectedItems = valid.map((p) => ({
    productId: p.id,
    quantity: Math.min(MAX_QTY, wanted.get(p.id) ?? 1),
  }));

  let organizationId: string | null = null;
  try {
    const { data: session } = await auth.getSession();
    if (session?.user?.email) {
      const u = await db.user.findUnique({
        where: { email: session.user.email },
        select: { organizationId: true },
      });
      organizationId = u?.organizationId ?? null;
    }
  } catch {
    /* utilizator neautentificat */
  }

  const notes = [
    `Modalitate: ${acquisitionType}`,
    city && `Localitate: ${city}`,
    extraNotes,
    'Acord GDPR: Da',
  ]
    .filter(Boolean)
    .join(' | ');

  let referenceCode: string | null = null;
  for (let attempt = 0; attempt < 5 && !referenceCode; attempt++) {
    const code = `RFQ-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    try {
      await db.rfq.create({
        data: {
          referenceCode: code,
          status: 'NEW',
          organizationId,
          contactName,
          contactEmail,
          contactPhone,
          companyName,
          notes,
          ...(selectedItems.length > 0 ? { items: { create: selectedItems } } : {}),
        },
      });
      referenceCode = code;
    } catch (e) {
      if ((e as { code?: string } | null)?.code !== 'P2002') break;
    }
  }
  if (!referenceCode) redirect('/cerere-oferta?eroare=server');

  redirect(`/cerere-oferta?trimis=1&cod=${encodeURIComponent(referenceCode)}`);
}

export default async function CerereOfertaPage({
  searchParams,
}: {
  searchParams: Promise<{ trimis?: string; cod?: string; eroare?: string }>;
}) {
  const params = await searchParams;
  const error = params.eroare ? ERRORS[params.eroare] : null;
  const sent = params.trimis === '1' && Boolean(params.cod);

  let dbUser: Awaited<ReturnType<typeof loadUser>> = null;
  let pickerProducts: {
    id: string;
    name: string;
    sku: string;
    price: number;
    currency: string;
    category: string;
  }[] = [];
  let initial: CartItem[] = [];

  if (!sent) {
    const jar = await cookies();
    const cart = parseCart(jar.get(CART_COOKIE)?.value);

    const [user, products] = await Promise.all([
      loadUser(),
      db.product.findMany({
        where: visible,
        orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          sku: true,
          basePrice: true,
          currency: true,
          category: { select: { name: true } },
        },
      }),
    ]);
    dbUser = user;
    pickerProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      price: Number(p.basePrice),
      currency: p.currency,
      category: p.category?.name ?? 'Altele',
    }));

    // Dacă vine din coș, produsele din coș sunt deja adăugate
    const known = new Set(pickerProducts.map((p) => p.id));
    initial = cart.filter((i) => known.has(i.id));
  }

  const inputCls =
    'w-full rounded-xl border border-slate-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10';
  const labelCls = 'mb-1.5 block text-xs font-semibold tracking-tight text-slate-800';

  return (
    <>
      <SiteAnimations />
      <section className="min-h-screen bg-slate-50/70 pb-20 pt-10 sm:pt-16">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:space-y-8 sm:px-6 lg:px-8">
          <div className="border-b border-slate-900/10 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Consultanță &amp; Ofertare B2B
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-slate-950 sm:text-5xl">
              Solicită o ofertă personalizată
            </h1>
            <p className="mt-3 max-w-2xl text-base text-slate-600">
              Spune-ne ce echipamente ai nevoie (cumpărare sau închiriere), iar echipa vendormilk.online îți
              pregătește o propunere completă.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {error}
            </div>
          )}

          {sent ? (
            <div className="space-y-5 rounded-2xl border border-slate-900/15 bg-white p-6 shadow-xs sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Solicitare înregistrată
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Cod referință</p>
                <h2 className="mt-1 break-all font-mono text-2xl font-bold text-slate-950 sm:text-3xl">
                  {params.cod}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Am înregistrat solicitarea ta și te vom contacta în cel mai scurt timp cu oferta detaliată.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 border-t border-slate-900/10 pt-5">
                <Link
                  href="/"
                  className={`rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 ${press}`}
                >
                  Prima pagină
                </Link>
                <Link
                  href="/retea"
                  className={`rounded-xl border border-slate-900/15 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 ${press}`}
                >
                  Rețea automate →
                </Link>
              </div>
            </div>
          ) : (
            <form
              action={submitRfq}
              className="divide-y divide-slate-900/10 rounded-2xl border border-slate-900/10 bg-white shadow-xs"
            >
              <div className="space-y-4 p-5 sm:p-8">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">01. Date de contact</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Nume și prenume *</label>
                    <input name="contactName" required maxLength={100} defaultValue={dbUser?.fullName ?? ''} placeholder="Ex: Andrei Popescu" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Telefon *</label>
                    <input name="contactPhone" type="tel" inputMode="tel" required maxLength={30} defaultValue={dbUser?.phone ?? ''} placeholder="0765 000 000" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Email *</label>
                    <input name="contactEmail" type="email" inputMode="email" required maxLength={120} defaultValue={dbUser?.email ?? ''} placeholder="contact@ferma.ro" className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Nume Fermă / Firmă</label>
                    <input name="companyName" maxLength={120} defaultValue={dbUser?.organization?.name ?? ''} placeholder="Ferma Lactate Bio SRL" className={inputCls} />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5 sm:p-8">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">02. Detalii proiect</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Modalitate preferată</label>
                    <select name="acquisitionType" className={inputCls}>
                      <option value="Cumpărare">Cumpărare echipament</option>
                      <option value="Închiriere">Închiriere lunară</option>
                      <option value="Ambele variante">Vreau ambele variante în ofertă</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Oraș / Județ</label>
                    <input name="city" maxLength={120} placeholder="Ex: Târgoviște, Dâmbovița" className={inputCls} />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Detalii suplimentare (capacitate tanc, POS, interior/exterior)</label>
                  <textarea name="notes" rows={3} maxLength={2000} placeholder="Ex: Dorim 2 automate de exterior de 200L cu plată contactless..." className={inputCls} />
                </div>
              </div>

              <div className="space-y-4 p-5 sm:p-8">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-950">03. Produse în ofertă</h2>
                  <p className="mt-1 text-xs text-slate-500">Opțional. Alege produsele din catalog și cantitatea dorită.</p>
                </div>
                <QuoteItemsPicker products={pickerProducts} initial={initial} />
              </div>

              <div className="flex flex-col gap-4 bg-slate-50/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600">
                  <input type="checkbox" name="gdpr" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-slate-950 focus:ring-slate-950" />
                  <span>
                    Sunt de acord cu prelucrarea datelor conform{' '}
                    <Link href="/politica-confidentialitate" target="_blank" className="font-semibold text-slate-950 underline underline-offset-2">
                      Politicii de confidențialitate
                    </Link>
                    . *
                  </span>
                </label>
                <button
                  type="submit"
                  className={`h-12 shrink-0 rounded-xl bg-slate-950 px-6 text-sm font-semibold text-white hover:bg-slate-800 ${press}`}
                >
                  Trimite solicitarea
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

async function loadUser() {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.email) return null;
    return await db.user.findUnique({
      where: { email: session.user.email },
      include: { organization: true },
    });
  } catch {
    return null;
  }
}