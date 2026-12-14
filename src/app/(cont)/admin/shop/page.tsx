import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ProductCategory } from '@prisma/client';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { PageHeader, btn } from '@/components/dashboard/ui';

const slugify = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default async function AdminProdusePage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  async function createProduct(formData: FormData) {
    'use server';
    const name = (formData.get('name') as string)?.trim();
    const sku = (formData.get('sku') as string)?.trim();
    const category = formData.get('category') as ProductCategory;
    const basePrice = Number(formData.get('basePrice'));
    const currency = (formData.get('currency') as string) || 'RON';
    const description = (formData.get('description') as string)?.trim() || null;
    const imageUrl = (formData.get('imageUrl') as string)?.trim();
    const rawSpecs = (formData.get('specs') as string)?.trim();

    if (!name || !sku || !category || isNaN(basePrice)) return;

    // Parsăm specificațiile introduse ca "Cheie: Valoare" pe fiecare rând
    const specs: Record<string, string> = {};
    if (rawSpecs) {
      rawSpecs.split('\n').forEach((line) => {
        const [k, ...v] = line.split(':');
        if (k && v.length) specs[k.trim().toLowerCase().replace(/\s+/g, '_')] = v.join(':').trim();
      });
    }

    await db.product.create({
      data: {
        name,
        slug: `${slugify(name)}-${Date.now().toString().slice(-4)}`,
        sku,
        category,
        basePrice,
        currency,
        description,
        images: imageUrl ? [imageUrl] : [],
        specs: Object.keys(specs).length > 0 ? specs : undefined,
        isActive: true,
      },
    });

    revalidatePath('/admin/produse');
    revalidatePath('/produse');
  }

  async function deleteProduct(formData: FormData) {
    'use server';
    const id = formData.get('id') as string;
    if (!id) return;
    await db.product.delete({ where: { id } });
    revalidatePath('/admin/produse');
    revalidatePath('/produse');
  }

  const products = await db.product.findMany({ orderBy: { createdAt: 'desc' } });
  const categories = Object.values(ProductCategory);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-200/60">
      <main className="max-w-5xl mx-auto p-3 sm:p-6 space-y-5">
        <PageHeader back={{ href: '/admin', label: 'Admin' }} title={`Administrare Produse (${products.length})`} subtitle="Adaugă sau șterge utilaje din catalog" />

        {/* Formular Adăugare Produs (Glass) */}
        <form action={createProduct} className="rounded-3xl border border-white/80 bg-white/75 backdrop-blur-xl p-4 sm:p-6 shadow-sm space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Adaugă produs nou</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input name="name" required placeholder="Nume produs (ex: Tanc răcire lapte 500L)" className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-800" />
            <input name="sku" required placeholder="Cod SKU (ex: TRL-500)" className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 font-mono text-slate-800" />
            <select name="category" required className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-800">
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex gap-1.5">
              <input name="basePrice" type="number" step="0.01" required placeholder="Preț de bază" className="w-full rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-800" />
              <select name="currency" defaultValue="RON" className="rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-2 font-semibold text-slate-700">
                <option value="RON">RON</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <input name="imageUrl" type="url" placeholder="URL imagine (https://...)" className="sm:col-span-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-800" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <textarea name="description" rows={2} placeholder="Descriere scurtă a echipamentului..." className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-800" />
            <textarea name="specs" rows={2} placeholder={"Specificații (câte una pe rând):\nCapacitate litri: 500\nPutere W: 1200"} className="rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 font-mono text-[11px] text-slate-800" />
          </div>

          <div className="flex justify-end">
            <button type="submit" className={`${btn.primary} !py-2 !px-5 !text-xs`}>+ Adaugă în catalog</button>
          </div>
        </form>

        {/* Lista produse existente */}
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/70 backdrop-blur-md p-3 text-xs shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt={p.name} className="h-11 w-11 rounded-xl object-cover border border-slate-200/60 shrink-0" />
                ) : (
                  <div className="h-11 w-11 rounded-xl bg-slate-200/60 flex items-center justify-center text-[10px] text-slate-400 shrink-0">Fără foto</div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-500 bg-slate-900/5 px-1.5 py-0.5 rounded">{p.sku}</span>
                    <p className="font-bold text-sm text-slate-900 truncate">{p.name}</p>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {p.category.replace(/_/g, ' ')} · <b className="text-slate-800">{Number(p.basePrice).toLocaleString('ro-RO')} {p.currency}</b>
                  </p>
                </div>
              </div>

              <form action={deleteProduct}>
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-1.5 font-semibold text-red-600 hover:bg-red-500/20">
                  Șterge
                </button>
              </form>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
