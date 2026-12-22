/***
 * src/app/(cont)/admin/shop/page.tsx
 *
 * O singură pagină, trei secțiuni (prin ?tab=):
 *   /admin/shop                  -> Produse
 *   /admin/shop?tab=categorii    -> Categorii (cu subcategorii)
 *   /admin/shop?tab=companii     -> Companii vânzătoare
 *
 * ?nou=1 deschide formularul de adăugare din secțiunea curentă.
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { PageHeader, btn, inputCls } from '@/components/dashboard/ui';
import { SubmitButton } from '@/components/dashboard/submit-button';

/* ---------- Constante ---------- */

const BASE = '/admin/shop';
const CURRENCIES = ['RON', 'EUR'];
const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Animație la apăsare pentru linkuri și butoane obișnuite
const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

// Set de pornire pentru catalogul de automatizări (creat dintr-un click, doar dacă nu există categorii)
const STARTER: [string, string[]][] = [
  ['Controllere și PLC', ['PLC compacte', 'PLC modulare', 'Module I/O']],
  ['Senzori și traductoare', ['Temperatură', 'Presiune', 'Nivel', 'Proximitate']],
  ['Actuatoare și electrovalve', []],
  ['Variatoare și convertizoare de frecvență', []],
  ['Interfețe om-mașină (HMI)', []],
  ['Surse de alimentare', []],
  ['Tablouri electrice și accesorii', []],
  ['Cabluri și conectică', []],
  ['Automate de vânzare', []],
  ['Tancuri și răcire', []],
  ['Consumabile', []],
  ['Piese de schimb', []],
];

const FLASH_OK: Record<string, string> = {
  creat: 'Produsul a fost publicat.',
  salvat: 'Modificările au fost salvate.',
  sters: 'Produsul a fost șters.',
  'categorie-creata': 'Categoria a fost adăugată.',
  'categorie-salvata': 'Categoria a fost actualizată.',
  'categorie-stearsa': 'Categoria a fost ștearsă.',
  'categorii-pornire': 'Categoriile recomandate au fost adăugate.',
  'companie-creata': 'Compania a fost adăugată.',
  'companie-salvata': 'Compania a fost actualizată.',
  'companie-stearsa': 'Compania a fost ștearsă.',
};

const FLASH_ERR: Record<string, string> = {
  date: 'Datele introduse nu sunt valide. Verifică numele, SKU-ul, categoria și prețul.',
  sku: 'Există deja un produs cu acest SKU.',
  stergere: 'Produsul nu poate fi șters pentru că apare în comenzi sau oferte. Ascunde-l din catalog în loc.',
  'categorie-date': 'Completează numele categoriei.',
  'categorie-parinte': 'Categoria părinte trebuie să fie o categorie principală, iar o categorie cu subcategorii nu poate deveni subcategorie.',
  'categorie-folosita': 'Categoria are produse sau subcategorii. Mută-le înainte să o ștergi.',
  'companie-date': 'Completează numele companiei.',
  'companie-produse': 'Compania are produse asociate. Mută sau șterge produsele înainte să o ștergi.',
};

/* ---------- Utilitare ---------- */

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const rand = () => Math.random().toString(36).slice(2, 6);

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

function parseSpecs(raw: string) {
  const specs: Record<string, string> = {};
  raw.split('\n').forEach((line) => {
    const [k, ...v] = line.split(':');
    if (k && v.length) specs[k.trim().toLowerCase().replace(/\s+/g, '_')] = v.join(':').trim();
  });
  return specs;
}

function specsToText(specs: unknown) {
  if (!specs || typeof specs !== 'object') return '';
  return Object.entries(specs as Record<string, unknown>)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${String(v)}`)
    .join('\n');
}

function parseUrls(raw: string) {
  return raw
    .split(',')
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u));
}

function normUrl(raw: string) {
  if (!raw) return null;
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withProto).toString();
  } catch {
    return null;
  }
}

// Pozele încărcate se salvează ca data URL în baza de date (max 2 MB / poză)
async function readImages(fd: FormData) {
  const out: string[] = [];
  for (const file of fd.getAll('images') as File[]) {
    if (!file || typeof file === 'string' || file.size === 0 || !file.type.startsWith('image/')) continue;
    if (file.size > MAX_IMAGE_BYTES) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    out.push(`data:${file.type};base64,${buffer.toString('base64')}`);
  }
  return out;
}

const errCode = (e: unknown) => (e as { code?: string } | null)?.code;

const money = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function requireSuperAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) redirect('/login');
  const user = await db.user.findUnique({ where: { email: session.user.email } });
  if (!user || user.role !== 'SUPER_ADMIN') redirect('/cont');
  return user;
}

function revalidateAll() {
  revalidatePath(BASE);
  revalidatePath('/produse');
}

/* ---------- Acțiuni: produse ---------- */

async function createProduct(formData: FormData) {
  'use server';
  await requireSuperAdmin();

  const name = str(formData, 'name');
  const sku = str(formData, 'sku');
  const categoryId = str(formData, 'categoryId');
  const basePrice = Number(str(formData, 'basePrice'));
  const currency = CURRENCIES.includes(str(formData, 'currency')) ? str(formData, 'currency') : 'RON';
  const vendorId = str(formData, 'vendorId') || null;
  const brand = str(formData, 'brand') || null;
  const description = str(formData, 'description') || null;
  const specs = parseSpecs(str(formData, 'specs'));

  if (!name || !sku || !categoryId || !Number.isFinite(basePrice) || basePrice < 0) {
    redirect(`${BASE}?eroare=date`);
  }

  const images = [...(await readImages(formData)), ...parseUrls(str(formData, 'imageUrls'))].slice(0, MAX_IMAGES);

  let failed: string | null = null;
  try {
    await db.product.create({
      data: {
        name,
        slug: `${slugify(name)}-${rand()}`,
        sku,
        categoryId,
        basePrice,
        currency,
        vendorId,
        brand,
        description,
        images,
        specs: Object.keys(specs).length > 0 ? specs : undefined,
        isActive: true,
      },
    });
  } catch (e) {
    failed = errCode(e) === 'P2002' ? 'sku' : 'date';
  }
  if (failed) redirect(`${BASE}?eroare=${failed}`);

  revalidateAll();
  redirect(`${BASE}?ok=creat`);
}

async function updateProduct(formData: FormData) {
  'use server';
  await requireSuperAdmin();

  const id = str(formData, 'id');
  const name = str(formData, 'name');
  const sku = str(formData, 'sku');
  const categoryId = str(formData, 'categoryId');
  const basePrice = Number(str(formData, 'basePrice'));
  const currency = CURRENCIES.includes(str(formData, 'currency')) ? str(formData, 'currency') : 'RON';
  const vendorId = str(formData, 'vendorId') || null;
  const brand = str(formData, 'brand') || null;
  const description = str(formData, 'description') || null;
  const specs = parseSpecs(str(formData, 'specs'));
  const removeAll = formData.get('removeImages') === 'on';

  if (!id || !name || !sku || !categoryId || !Number.isFinite(basePrice) || basePrice < 0) {
    redirect(`${BASE}?eroare=date`);
  }

  const existing = await db.product.findUnique({ where: { id }, select: { images: true } });
  if (!existing) redirect(BASE);

  const images = [
    ...(removeAll ? [] : existing.images),
    ...(await readImages(formData)),
    ...parseUrls(str(formData, 'imageUrls')),
  ].slice(0, MAX_IMAGES);

  let failed: string | null = null;
  try {
    await db.product.update({
      where: { id },
      data: {
        name,
        sku,
        categoryId,
        basePrice,
        currency,
        vendorId,
        brand,
        description,
        images,
        specs: Object.keys(specs).length > 0 ? specs : Prisma.JsonNull,
      },
    });
  } catch (e) {
    failed = errCode(e) === 'P2002' ? 'sku' : 'date';
  }
  if (failed) redirect(`${BASE}?eroare=${failed}`);

  revalidateAll();
  redirect(`${BASE}?ok=salvat`);
}

async function toggleActive(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;
  await db.product.update({ where: { id }, data: { isActive: formData.get('active') === 'true' } });
  revalidateAll();
}

async function deleteProduct(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;

  let failed = false;
  try {
    await db.product.delete({ where: { id } });
  } catch {
    failed = true; // de obicei: produsul e folosit în comenzi/oferte
  }
  if (failed) redirect(`${BASE}?eroare=stergere`);

  revalidateAll();
  redirect(`${BASE}?ok=sters`);
}

/* ---------- Acțiuni: categorii ---------- */

async function createCategory(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const name = str(formData, 'name');
  const parentId = str(formData, 'parentId') || null;
  if (!name) redirect(`${BASE}?tab=categorii&eroare=categorie-date`);

  if (parentId) {
    const parent = await db.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
    if (!parent || parent.parentId) redirect(`${BASE}?tab=categorii&eroare=categorie-parinte`);
  }

  await db.category.create({ data: { name, slug: `${slugify(name)}-${rand()}`, parentId } });
  revalidateAll();
  redirect(`${BASE}?tab=categorii&ok=categorie-creata`);
}

async function updateCategory(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  const name = str(formData, 'name');
  const parentId = str(formData, 'parentId') || null;
  const sortOrder = Math.trunc(Number(str(formData, 'sortOrder'))) || 0;
  if (!id || !name) redirect(`${BASE}?tab=categorii&eroare=categorie-date`);

  if (parentId) {
    const [parent, kids] = await Promise.all([
      db.category.findUnique({ where: { id: parentId }, select: { parentId: true } }),
      db.category.count({ where: { parentId: id } }),
    ]);
    // Doar două niveluri: părintele trebuie să fie principal, iar o categorie cu copii nu devine copil
    if (parentId === id || !parent || parent.parentId || kids > 0) redirect(`${BASE}?tab=categorii&eroare=categorie-parinte`);
  }

  await db.category.update({ where: { id }, data: { name, parentId, sortOrder } });
  revalidateAll();
  redirect(`${BASE}?tab=categorii&ok=categorie-salvata`);
}

async function toggleCategory(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;
  await db.category.update({ where: { id }, data: { isActive: formData.get('active') === 'true' } });
  revalidateAll();
}

async function deleteCategory(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;

  const [products, kids] = await Promise.all([
    db.product.count({ where: { categoryId: id } }),
    db.category.count({ where: { parentId: id } }),
  ]);
  if (products > 0 || kids > 0) redirect(`${BASE}?tab=categorii&eroare=categorie-folosita`);

  await db.category.delete({ where: { id } });
  revalidateAll();
  redirect(`${BASE}?tab=categorii&ok=categorie-stearsa`);
}

async function seedStarterCategories() {
  'use server';
  await requireSuperAdmin();
  if ((await db.category.count()) > 0) redirect(`${BASE}?tab=categorii`);

  let order = 0;
  for (const [name, children] of STARTER) {
    const parent = await db.category.create({ data: { name, slug: `${slugify(name)}-${rand()}`, sortOrder: order++ } });
    if (children.length > 0) {
      await db.category.createMany({
        data: children.map((c, i) => ({ name: c, slug: `${slugify(c)}-${rand()}`, parentId: parent.id, sortOrder: i })),
      });
    }
  }
  revalidateAll();
  redirect(`${BASE}?tab=categorii&ok=categorii-pornire`);
}

/* ---------- Acțiuni: companii vânzătoare ---------- */

async function createVendor(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const name = str(formData, 'name');
  if (!name) redirect(`${BASE}?tab=companii&eroare=companie-date`);

  await db.vendor.create({
    data: {
      name,
      slug: `${slugify(name)}-${rand()}`,
      cui: str(formData, 'cui') || null,
      email: str(formData, 'email') || null,
      phone: str(formData, 'phone') || null,
      website: normUrl(str(formData, 'website')),
    },
  });
  revalidateAll();
  redirect(`${BASE}?tab=companii&ok=companie-creata`);
}

async function updateVendor(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  const name = str(formData, 'name');
  if (!id || !name) redirect(`${BASE}?tab=companii&eroare=companie-date`);

  await db.vendor.update({
    where: { id },
    data: {
      name,
      cui: str(formData, 'cui') || null,
      email: str(formData, 'email') || null,
      phone: str(formData, 'phone') || null,
      website: normUrl(str(formData, 'website')),
    },
  });
  revalidateAll();
  redirect(`${BASE}?tab=companii&ok=companie-salvata`);
}

async function toggleVendor(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;
  await db.vendor.update({ where: { id }, data: { isActive: formData.get('active') === 'true' } });
  revalidateAll();
}

async function deleteVendor(formData: FormData) {
  'use server';
  await requireSuperAdmin();
  const id = str(formData, 'id');
  if (!id) return;

  const used = await db.product.count({ where: { vendorId: id } });
  if (used > 0) redirect(`${BASE}?tab=companii&eroare=companie-produse`);

  await db.vendor.delete({ where: { id } });
  revalidateAll();
  redirect(`${BASE}?tab=companii&ok=companie-stearsa`);
}

/* ---------- Componente locale ---------- */

function Field({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function Chip({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ActiveChip({ active, on, off }: { active: boolean; on: string; off: string }) {
  return active ? (
    <Chip className="border-emerald-200 bg-emerald-50 text-emerald-700">{on}</Chip>
  ) : (
    <Chip className="border-slate-200 bg-slate-100 text-slate-600">{off}</Chip>
  );
}

function NewPanel({
  title,
  hint,
  open,
  children,
}: {
  title: string;
  hint: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details id="nou" open={open} className="group scroll-mt-4 rounded-2xl border border-slate-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{hint}</p>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white group-open:bg-slate-100 group-open:text-slate-700 group-active:scale-95 ${press}`}
        >
          <span className="group-open:hidden">+ Adaugă</span>
          <span className="hidden group-open:inline">Închide</span>
        </span>
      </summary>
      <div className="border-t border-slate-100 p-5">{children}</div>
    </details>
  );
}

type VendorOpt = { id: string; name: string; isActive: boolean };
type CatOpt = { id: string; label: string; isActive: boolean };

type ProductFormValues = {
  id?: string;
  name?: string;
  sku?: string;
  categoryId?: string | null;
  basePrice?: number;
  currency?: string;
  vendorId?: string | null;
  brand?: string | null;
  description?: string | null;
  specs?: unknown;
  imageCount?: number;
};

function ProductFields({ p, vendors, cats }: { p?: ProductFormValues; vendors: VendorOpt[]; cats: CatOpt[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Nume produs" className="sm:col-span-2">
        <input name="name" required defaultValue={p?.name} placeholder="ex: PLC compact 24 I/O, 24 V DC" className={inputCls} />
      </Field>
      <Field label="Cod SKU">
        <input name="sku" required defaultValue={p?.sku} placeholder="ex: PLC-24IO" className={`${inputCls} font-mono`} />
      </Field>

      <Field label="Categorie">
        <select name="categoryId" required defaultValue={p?.categoryId ?? ''} className={inputCls}>
          <option value="" disabled>
            Alege categoria
          </option>
          {cats
            .filter((c) => c.isActive || c.id === p?.categoryId)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
                {c.isActive ? '' : ' (inactivă)'}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Brand / producător">
        <input name="brand" defaultValue={p?.brand ?? ''} placeholder="ex: Siemens, Schneider, Vendormilk" className={inputCls} />
      </Field>
      <Field label="Companie vânzătoare">
        <select name="vendorId" defaultValue={p?.vendorId ?? ''} className={inputCls}>
          <option value="">Vendormilk (implicit)</option>
          {vendors
            .filter((v) => v.isActive || v.id === p?.vendorId)
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
                {v.isActive ? '' : ' (inactivă)'}
              </option>
            ))}
        </select>
      </Field>

      <Field label="Preț de bază">
        <div className="flex gap-2">
          <input
            name="basePrice"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={p?.basePrice}
            placeholder="0.00"
            className={inputCls}
          />
          <select name="currency" defaultValue={p?.currency ?? 'RON'} className={`${inputCls} !w-24 shrink-0`}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </Field>
      <Field label="Descriere" className="sm:col-span-2">
        <textarea name="description" rows={3} defaultValue={p?.description ?? ''} placeholder="Descriere scurtă a produsului" className={inputCls} />
      </Field>

      <Field label="Specificații tehnice (una pe rând, „nume: valoare”)" className="sm:col-span-2 lg:col-span-3">
        <textarea
          name="specs"
          rows={4}
          defaultValue={specsToText(p?.specs)}
          placeholder={'Tensiune alimentare: 24 V DC\nIntrări digitale: 14\nIeșiri digitale: 10\nGrad de protecție: IP20'}
          className={`${inputCls} font-mono text-xs`}
        />
      </Field>

      <Field label={`Poze (max 2 MB fiecare, cel mult ${MAX_IMAGES} în total)`} className="sm:col-span-2">
        <input
          type="file"
          name="images"
          accept="image/*"
          multiple
          className="block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white file:transition file:duration-150 hover:file:bg-blue-700 active:file:scale-95"
        />
      </Field>
      <Field label="Sau URL-uri poze (separate prin virgulă)">
        <input name="imageUrls" type="text" placeholder="https://..." className={inputCls} />
      </Field>

      {p?.id && (p.imageCount ?? 0) > 0 && (
        <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2 lg:col-span-3">
          <input type="checkbox" name="removeImages" className="h-4 w-4 rounded border-slate-300" />
          Elimină pozele existente ({p.imageCount}) înainte să le adaug pe cele noi
        </label>
      )}
    </div>
  );
}

function VendorFields({ v }: { v?: { name: string; cui: string | null; email: string | null; phone: string | null; website: string | null } }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Nume companie" className="sm:col-span-2 lg:col-span-1">
        <input name="name" required defaultValue={v?.name} placeholder="ex: Automatizări Industriale SRL" className={inputCls} />
      </Field>
      <Field label="CUI">
        <input name="cui" defaultValue={v?.cui ?? ''} placeholder="RO12345678" className={`${inputCls} font-mono`} />
      </Field>
      <Field label="Website">
        <input name="website" defaultValue={v?.website ?? ''} placeholder="exemplu.ro" className={inputCls} />
      </Field>
      <Field label="Email de contact">
        <input name="email" type="email" defaultValue={v?.email ?? ''} placeholder="vanzari@exemplu.ro" className={inputCls} />
      </Field>
      <Field label="Telefon">
        <input name="phone" defaultValue={v?.phone ?? ''} placeholder="07xx xxx xxx" className={inputCls} />
      </Field>
    </div>
  );
}

function ConfirmDelete({
  action,
  id,
  label,
  warning,
  disabled,
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  label: string;
  warning: string;
  disabled?: boolean;
}) {
  if (disabled) return <p className="text-xs text-slate-500">{warning}</p>;
  return (
    <details className="relative">
      <summary
        className={`inline-flex cursor-pointer list-none items-center rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 active:bg-red-200 [&::-webkit-details-marker]:hidden ${press}`}
      >
        {label}
      </summary>
      <form
        action={action}
        className="mt-2 space-y-2 rounded-xl border border-red-200 bg-white p-3 shadow-lg sm:absolute sm:bottom-full sm:left-0 sm:z-10 sm:mb-2 sm:w-72"
      >
        <p className="text-sm text-slate-700">{warning}</p>
        <input type="hidden" name="id" value={id} />
        <SubmitButton
          pendingText="Se șterge..."
          className="w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Confirmă ștergerea
        </SubmitButton>
      </form>
    </details>
  );
}

type CatRow = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
};

function CategoryRow({ c, level, tops, childCount }: { c: CatRow; level: 0 | 1; tops: CatRow[]; childCount: number }) {
  const blocked = c._count.products > 0 || childCount > 0;
  return (
    <li>
      <details className="group">
        <summary
          className={`flex cursor-pointer list-none items-center gap-3 py-3 pr-4 transition-colors hover:bg-slate-50 active:bg-slate-100 [&::-webkit-details-marker]:hidden ${level ? 'pl-10 sm:pl-12' : 'pl-4'} ${c.isActive ? '' : 'opacity-60'}`}
        >
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm text-slate-900 ${level ? 'font-medium' : 'font-semibold'}`}>
              {level ? <span className="mr-1.5 text-slate-300">└</span> : null}
              {c.name}
            </p>
          </div>
          <span className="hidden shrink-0 text-sm text-slate-600 sm:block">
            {c._count.products} {c._count.products === 1 ? 'produs' : 'produse'}
          </span>
          <ActiveChip active={c.isActive} on="Activă" off="Inactivă" />
          <Chevron />
        </summary>

        <div className="space-y-5 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
          <form action={updateCategory} className="space-y-5">
            <input type="hidden" name="id" value={c.id} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Nume categorie">
                <input name="name" required defaultValue={c.name} className={inputCls} />
              </Field>
              <Field label="Categorie părinte">
                <select name="parentId" defaultValue={c.parentId ?? ''} disabled={childCount > 0} className={inputCls}>
                  <option value="">— Categorie principală —</option>
                  {tops
                    .filter((t) => t.id !== c.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
                {childCount > 0 && <p className="mt-1 text-xs text-slate-500">Are subcategorii, deci rămâne principală.</p>}
              </Field>
              <Field label="Ordine de afișare">
                <input name="sortOrder" type="number" defaultValue={c.sortOrder} className={inputCls} />
              </Field>
            </div>
            <div className="flex justify-end">
              <SubmitButton pendingText="Se salvează..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                Salvează modificările
              </SubmitButton>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
            <form action={toggleCategory}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="active" value={String(!c.isActive)} />
              <SubmitButton pendingText="Se actualizează..." className={btn.secondary}>
                {c.isActive ? 'Dezactivează' : 'Activează'}
              </SubmitButton>
            </form>
            <ConfirmDelete
              action={deleteCategory}
              id={c.id}
              label="Șterge categoria"
              warning={
                blocked
                  ? 'Categoria are produse sau subcategorii și nu poate fi ștearsă. O poți dezactiva.'
                  : 'Categoria se șterge definitiv.'
              }
              disabled={blocked}
            />
          </div>
        </div>
      </details>
    </li>
  );
}

/* ---------- Pagina ---------- */

type SP = { tab?: string; q?: string; cat?: string; vendor?: string; status?: string; ok?: string; eroare?: string; nou?: string };

export default async function AdminProdusePage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const tab = sp.tab === 'companii' ? 'companii' : sp.tab === 'categorii' ? 'categorii' : 'produse';
  const q = (sp.q ?? '').trim().slice(0, 80);
  const vendorFilter = sp.vendor ?? '';
  const status = sp.status === 'active' || sp.status === 'hidden' ? sp.status : '';
  const flashOk = sp.ok ? FLASH_OK[sp.ok] : null;
  const flashErr = sp.eroare ? FLASH_ERR[sp.eroare] : null;
  const nou = sp.nou === '1';

  // Categoriile sunt puține: le luăm pe toate, pentru selecturi, filtre și arborele din tab
  const [categoryRows, vendors, totalProducts, activeProducts] = await Promise.all([
    db.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: true } } },
    }),
    db.vendor.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, isActive: true } }),
    db.product.count(),
    db.product.count({ where: { isActive: true } }),
  ]);

  const catById = new Map(categoryRows.map((c) => [c.id, c]));
  const labelOf = (id: string | null | undefined) => {
    if (!id) return 'Necategorizat';
    const c = catById.get(id);
    if (!c) return 'Necategorizat';
    const parent = c.parentId ? catById.get(c.parentId) : null;
    return parent ? `${parent.name} › ${c.name}` : c.name;
  };
  const catOpts: CatOpt[] = categoryRows
    .map((c) => ({ id: c.id, label: labelOf(c.id), isActive: c.isActive }))
    .sort((a, b) => a.label.localeCompare(b.label, 'ro'));

  const catFilter = sp.cat && catById.has(sp.cat) ? sp.cat : '';
  // Filtrul pe o categorie principală include și subcategoriile ei
  const catFilterIds = catFilter
    ? [catFilter, ...categoryRows.filter((c) => c.parentId === catFilter).map((c) => c.id)]
    : [];

  const where: Prisma.ProductWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { sku: { contains: q, mode: 'insensitive' } },
            { brand: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(catFilter ? { categoryId: { in: catFilterIds } } : {}),
    ...(vendorFilter === 'none' ? { vendorId: null } : vendorFilter ? { vendorId: vendorFilter } : {}),
    ...(status === 'active' ? { isActive: true } : status === 'hidden' ? { isActive: false } : {}),
  };

  const [products, vendorRows] = await Promise.all([
    tab === 'produse'
      ? db.product.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: 200,
          include: { vendor: { select: { id: true, name: true } } },
        })
      : Promise.resolve([]),
    tab === 'companii'
      ? db.vendor.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } })
      : Promise.resolve([]),
  ]);

  const tops = categoryRows.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categoryRows.filter((c) => c.parentId === id);

  const kpis: [string, number][] = [
    ['Produse în catalog', totalProducts],
    ['Active', activeProducts],
    ['Categorii', categoryRows.length],
    ['Companii vânzătoare', vendors.length],
  ];

  const newLabel = tab === 'categorii' ? '+ Categorie nouă' : tab === 'companii' ? '+ Companie nouă' : '+ Produs nou';
  const newHref = tab === 'produse' ? `${BASE}?nou=1#nou` : `${BASE}?tab=${tab}&nou=1#nou`;

  const tabLink = (key: 'produse' | 'categorii' | 'companii', label: string) => (
    <Link
      href={key === 'produse' ? BASE : `${BASE}?tab=${key}`}
      aria-current={tab === key ? 'page' : undefined}
      className={
        `whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition duration-150 active:scale-95 ` +
        (tab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')
      }
    >
      {label}
    </Link>
  );

  const hasFilters = Boolean(q || catFilter || vendorFilter || status);

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          back={{ href: '/admin', label: 'Înapoi la administrare' }}
          title="Catalog produse"
          subtitle="Produse de automatizare și echipamente, organizate pe categorii, branduri și companii vânzătoare"
          actions={
            <Link href={newHref} className={`${btn.primary} inline-flex items-center justify-center ${press}`}>
              {newLabel}
            </Link>
          }
        />

        {flashOk && (
          <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {flashOk}
          </p>
        )}
        {flashErr && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {flashErr}
          </p>
        )}

        {/* Indicatori */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
          {kpis.map(([label, value], i) => (
            <div
              key={label}
              className={`px-5 py-4 ${i % 2 === 1 ? 'border-l border-slate-200 sm:border-l-0' : ''} ${i > 1 ? 'border-t border-slate-200 sm:border-t-0' : ''}`}
            >
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Secțiuni */}
        <nav aria-label="Secțiuni" className="max-w-full overflow-x-auto">
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            {tabLink('produse', 'Produse')}
            {tabLink('categorii', 'Categorii')}
            {tabLink('companii', 'Companii vânzătoare')}
          </div>
        </nav>

        {/* ================= PRODUSE ================= */}
        {tab === 'produse' && (
          <>
            {categoryRows.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                <p className="font-semibold">Adaugă mai întâi categoriile catalogului</p>
                <p className="mt-1">Fiecare produs trebuie să aparțină unei categorii.</p>
                <Link
                  href={`${BASE}?tab=categorii`}
                  className={`mt-3 inline-flex rounded-xl bg-amber-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-amber-700 ${press}`}
                >
                  Mergi la Categorii
                </Link>
              </div>
            ) : (
              <NewPanel title="Produs nou" hint="Adaugă un produs în catalog" open={totalProducts === 0 || nou}>
                <form action={createProduct} className="space-y-5">
                  <ProductFields vendors={vendors} cats={catOpts} />
                  <div className="flex justify-end">
                    <SubmitButton pendingText="Se publică..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                      Publică produsul
                    </SubmitButton>
                  </div>
                </form>
              </NewPanel>
            )}

            {/* Filtre */}
            <form method="get" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
              <input name="q" defaultValue={q} placeholder="Caută după nume, SKU sau brand" aria-label="Caută" className={inputCls} />
              <select name="cat" defaultValue={catFilter} aria-label="Categorie" className={inputCls}>
                <option value="">Toate categoriile</option>
                {catOpts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select name="vendor" defaultValue={vendorFilter} aria-label="Companie" className={inputCls}>
                <option value="">Toate companiile</option>
                <option value="none">Vendormilk (implicit)</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <select name="status" defaultValue={status} aria-label="Stare" className={inputCls}>
                <option value="">Toate stările</option>
                <option value="active">Active</option>
                <option value="hidden">Ascunse</option>
              </select>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
                {/* Formular GET (nu server action), deci doar animație la apăsare */}
                <button type="submit" className={`${btn.secondary} flex-1 justify-center ${press}`}>
                  Filtrează
                </button>
                {hasFilters && (
                  <Link
                    href={BASE}
                    className={`inline-flex items-center rounded-xl px-3 text-sm font-medium text-slate-600 hover:text-slate-900 ${press}`}
                  >
                    Resetează
                  </Link>
                )}
              </div>
            </form>

            {/* Listă */}
            <section aria-label="Produse" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="hidden grid-cols-[3rem_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_8rem_5.5rem_1rem] gap-4 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 md:grid">
                <span />
                <span>Produs</span>
                <span>Categorie</span>
                <span>Companie</span>
                <span className="text-right">Preț</span>
                <span>Stare</span>
                <span />
              </div>

              {products.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {hasFilters ? 'Niciun produs nu se potrivește filtrelor.' : 'Nu există produse în catalog încă.'}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <li key={p.id}>
                      <details className="group">
                        <summary
                          className={`flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100 md:grid md:grid-cols-[3rem_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_8rem_5.5rem_1rem] md:gap-4 [&::-webkit-details-marker]:hidden ${p.isActive ? '' : 'opacity-60'}`}
                        >
                          {p.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0]} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover" />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] text-slate-400">
                              Foto
                            </div>
                          )}

                          <div className="min-w-0 flex-1 md:flex-none">
                            <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                            <p className="truncate text-xs text-slate-500">
                              <span className="font-mono">{p.sku}</span>
                              {p.brand ? ` · ${p.brand}` : ''}
                              <span className="md:hidden">
                                {' · '}
                                {labelOf(p.categoryId)}
                              </span>
                            </p>
                          </div>

                          <span className="hidden truncate text-sm text-slate-600 md:block">{labelOf(p.categoryId)}</span>
                          <span className="hidden truncate text-sm text-slate-600 md:block">{p.vendor?.name ?? 'Vendormilk'}</span>

                          <span className="shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">
                            {money(Number(p.basePrice))} {p.currency}
                          </span>

                          <span className="hidden md:block">
                            <ActiveChip active={p.isActive} on="Activ" off="Ascuns" />
                          </span>
                          <Chevron />
                        </summary>

                        <div className="space-y-5 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                          <form action={updateProduct} className="space-y-5">
                            <input type="hidden" name="id" value={p.id} />
                            <ProductFields
                              vendors={vendors}
                              cats={catOpts}
                              p={{
                                id: p.id,
                                name: p.name,
                                sku: p.sku,
                                categoryId: p.categoryId,
                                basePrice: Number(p.basePrice),
                                currency: p.currency,
                                vendorId: p.vendorId,
                                brand: p.brand,
                                description: p.description,
                                specs: p.specs,
                                imageCount: p.images.length,
                              }}
                            />
                            <div className="flex justify-end">
                              <SubmitButton pendingText="Se salvează..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                                Salvează modificările
                              </SubmitButton>
                            </div>
                          </form>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                            <form action={toggleActive}>
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="active" value={String(!p.isActive)} />
                              <SubmitButton pendingText="Se actualizează..." className={btn.secondary}>
                                {p.isActive ? 'Ascunde din catalog' : 'Activează în catalog'}
                              </SubmitButton>
                            </form>
                            <ConfirmDelete
                              action={deleteProduct}
                              id={p.id}
                              label="Șterge produsul"
                              warning="Produsul se șterge definitiv. Dacă apare în comenzi sau oferte, nu poate fi șters, doar ascuns."
                            />
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {products.length === 200 && (
              <p className="text-xs text-slate-500">Se afișează primele 200 de produse. Folosește filtrele pentru a restrânge lista.</p>
            )}
          </>
        )}

        {/* ================= CATEGORII ================= */}
        {tab === 'categorii' && (
          <>
            {categoryRows.length === 0 && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <p className="text-sm font-semibold text-blue-900">Pornește rapid cu categorii pentru automatizări</p>
                <p className="mt-1 text-sm text-blue-800">
                  Adaugă un set recomandat (PLC, senzori, actuatoare, variatoare, HMI, surse, tablouri, cabluri și altele), pe care îl poți modifica după aceea.
                </p>
                <form action={seedStarterCategories} className="mt-3">
                  <SubmitButton pendingText="Se adaugă categoriile..." className={btn.primary}>
                    Adaugă categoriile recomandate
                  </SubmitButton>
                </form>
              </div>
            )}

            <NewPanel title="Categorie nouă" hint="Categorie principală sau subcategorie" open={categoryRows.length === 0 || nou}>
              <form action={createCategory} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nume categorie">
                    <input name="name" required placeholder="ex: Variatoare de frecvență" className={inputCls} />
                  </Field>
                  <Field label="Categorie părinte (opțional)">
                    <select name="parentId" defaultValue="" className={inputCls}>
                      <option value="">— Categorie principală —</option>
                      {tops.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="flex justify-end">
                  <SubmitButton pendingText="Se adaugă..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                    Adaugă categoria
                  </SubmitButton>
                </div>
              </form>
            </NewPanel>

            {categoryRows.length > 0 && (
              <section aria-label="Categorii" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <ul className="divide-y divide-slate-100">
                  {tops.map((t) => (
                    <li key={t.id}>
                      <ul className="divide-y divide-slate-100">
                        <CategoryRow c={t} level={0} tops={tops} childCount={childrenOf(t.id).length} />
                        {childrenOf(t.id).map((ch) => (
                          <CategoryRow key={ch.id} c={ch} level={1} tops={tops} childCount={0} />
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {/* ================= COMPANII ================= */}
        {tab === 'companii' && (
          <>
            <NewPanel title="Companie nouă" hint="Adaugă o companie care vinde produse în catalog" open={vendors.length === 0 || nou}>
              <form action={createVendor} className="space-y-5">
                <VendorFields />
                <div className="flex justify-end">
                  <SubmitButton pendingText="Se adaugă..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                    Adaugă compania
                  </SubmitButton>
                </div>
              </form>
            </NewPanel>

            <section aria-label="Companii" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {vendorRows.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  Nu ai adăugat nicio companie încă. Produsele fără companie sunt afișate ca vândute de Vendormilk.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {vendorRows.map((v) => (
                    <li key={v.id}>
                      <details className="group">
                        <summary
                          className={`flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100 [&::-webkit-details-marker]:hidden ${v.isActive ? '' : 'opacity-60'}`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">{v.name}</p>
                            <p className="truncate text-xs text-slate-500">
                              {[v.cui ? `CUI ${v.cui}` : null, v.email, v.phone].filter(Boolean).join(' · ') || 'Fără date de contact'}
                            </p>
                          </div>
                          <span className="hidden shrink-0 text-sm text-slate-600 sm:block">
                            {v._count.products} {v._count.products === 1 ? 'produs' : 'produse'}
                          </span>
                          <ActiveChip active={v.isActive} on="Activă" off="Inactivă" />
                          <Chevron />
                        </summary>

                        <div className="space-y-5 border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                          <form action={updateVendor} className="space-y-5">
                            <input type="hidden" name="id" value={v.id} />
                            <VendorFields v={v} />
                            <div className="flex justify-end">
                              <SubmitButton pendingText="Se salvează..." className={`${btn.primary} w-full justify-center sm:w-auto`}>
                                Salvează modificările
                              </SubmitButton>
                            </div>
                          </form>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                            <form action={toggleVendor}>
                              <input type="hidden" name="id" value={v.id} />
                              <input type="hidden" name="active" value={String(!v.isActive)} />
                              <SubmitButton pendingText="Se actualizează..." className={btn.secondary}>
                                {v.isActive ? 'Dezactivează' : 'Activează'}
                              </SubmitButton>
                            </form>
                            <ConfirmDelete
                              action={deleteVendor}
                              id={v.id}
                              label="Șterge compania"
                              warning={
                                v._count.products > 0
                                  ? `Compania are ${v._count.products} produse asociate și nu poate fi ștearsă. O poți dezactiva.`
                                  : 'Compania se șterge definitiv.'
                              }
                              disabled={v._count.products > 0}
                            />
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}