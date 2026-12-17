'use client';

import { useMemo, useState } from 'react';

type Product = {
  id: string;
  name: string;
  sku: string;
  price: number;
  currency: string;
  category: string;
};

type Item = { id: string; q: number };

const MAX_QTY = 9999;
const press = 'transition duration-150 ease-out active:scale-[0.97] active:brightness-95';

export default function QuoteItemsPicker({
  products,
  initial,
}: {
  products: Product[];
  initial: Item[];
}) {
  const [items, setItems] = useState<Item[]>(initial);
  const [selected, setSelected] = useState('');
  const [qty, setQty] = useState('1');

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const groups = useMemo(() => {
    const m = new Map<string, Product[]>();
    for (const p of products) {
      const list = m.get(p.category) ?? [];
      list.push(p);
      m.set(p.category, list);
    }
    return [...m.entries()];
  }, [products]);

  const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.trunc(n) || 1));

  function add() {
    if (!selected) return;
    const q = clamp(Number(qty));
    setItems((prev) => {
      const found = prev.find((i) => i.id === selected);
      return found
        ? prev.map((i) => (i.id === selected ? { ...i, q: clamp(i.q + q) } : i))
        : [...prev, { id: selected, q }];
    });
    setSelected('');
    setQty('1');
  }

  function setItemQty(id: string, value: string) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, q: clamp(Number(value)) } : i)));
  }

  function remove(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-slate-900/15 bg-white px-3.5 text-sm text-slate-950 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10';

  return (
    <div className="space-y-4">
      {/* Valori trimise cu formularul */}
      {items.map((i) => (
        <span key={i.id} hidden>
          <input type="hidden" name="itemId" value={i.id} />
          <input type="hidden" name="itemQty" value={i.q} />
        </span>
      ))}

      {/* Adaugă produs */}
      <div className="grid gap-3 rounded-xl border border-dashed border-slate-900/20 bg-slate-50/60 p-3 sm:grid-cols-[minmax(0,1fr)_6rem_auto] sm:p-4">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          aria-label="Alege produsul"
          className={inputCls}
        >
          <option value="">Alege un produs...</option>
          {groups.map(([cat, list]) => (
            <optgroup key={cat} label={cat}>
              {list.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <input
          type="number"
          min={1}
          max={MAX_QTY}
          inputMode="numeric"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault(); // nu trimite formularul
              add();
            }
          }}
          aria-label="Cantitate"
          className={`${inputCls} text-center`}
        />

        <button
          type="button"
          onClick={add}
          disabled={!selected}
          className={`h-11 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 ${press}`}
        >
          + Adaugă
        </button>
      </div>

      {/* Lista produselor adăugate */}
      {items.length === 0 ? (
        <p className="rounded-xl border border-slate-900/10 px-4 py-6 text-center text-sm text-slate-500">
          Niciun produs adăugat. Poți trimite solicitarea și fără produse, descriind nevoia în detalii.
        </p>
      ) : (
        <ul className="divide-y divide-slate-900/10 rounded-xl border border-slate-900/10">
          {items.map((i) => {
            const p = byId.get(i.id);
            if (!p) return null;
            return (
              <li key={i.id} className="flex flex-wrap items-center gap-3 p-3.5 sm:flex-nowrap">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-950">{p.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    <span className="font-mono">{p.sku}</span> · de la {p.price.toLocaleString('ro-RO')} {p.currency}
                  </p>
                </div>
                <input
                  type="number"
                  min={1}
                  max={MAX_QTY}
                  inputMode="numeric"
                  value={i.q}
                  onChange={(e) => setItemQty(i.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  aria-label={`Cantitate ${p.name}`}
                  className="h-10 w-20 rounded-lg border border-slate-900/15 bg-white px-2 text-center text-sm font-semibold text-slate-950 focus:border-slate-950 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => remove(i.id)}
                  className={`px-2 py-2 text-xs font-medium text-slate-500 hover:text-red-600 ${press}`}
                >
                  Șterge
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}