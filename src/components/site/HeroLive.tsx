/**
 * src/components/site/HeroLive.tsx
 * Card „live” din hero: temperatura, nivelul și vânzările se schimbă singure (date de exemplu).
 */
'use client';

import { useEffect, useState } from 'react';
import { DIcon as Icon } from './icons';


const EVENTS = [
  { text: 'Vânzare 2 L', sub: 'Plată cu cardul', liters: 2 },
  { text: 'Vânzare 1 L', sub: 'Numerar', liters: 1 },
  { text: 'Vânzare 3 L', sub: 'Plată cu cardul', liters: 3 },
  { text: 'Vânzare 1 L', sub: 'Voucher', liters: 1 },
];
const TEMPS = [3.8, 3.7, 3.9, 3.8, 4.0, 3.9, 3.8, 3.7];
const TANK = 200;

export default function HeroLive() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setTick((t) => (t + 1) % 400), 2600);
    return () => clearInterval(id);
  }, []);

  let sold = 0;
  for (let i = 0; i < tick; i++) sold += EVENTS[i % EVENTS.length].liters;
  const level = 142 - (sold % 40);
  const temp = TEMPS[tick % TEMPS.length].toFixed(1).replace('.', ',');
  const ev = tick === 0 ? null : EVENTS[(tick - 1) % EVENTS.length];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold text-slate-900">Dozator Piața Centrală</p>
        <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
          <span className="relative flex h-2 w-2">
            <span className="vm-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          ONLINE
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 p-2.5">
          <dt className="flex items-center gap-1 text-slate-500"><Icon name="thermo" className="h-3.5 w-3.5" />Temperatură</dt>
          <dd key={temp + tick} className="vm-pop mt-1 text-lg font-bold text-slate-900">{temp} °C</dd>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5">
          <dt className="text-slate-500">Nivel</dt>
          <dd className="mt-1 text-lg font-bold text-slate-900">{level} L</dd>
        </div>
      </dl>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-blue-600 transition-[width] duration-1000" style={{ width: `${(level / TANK) * 100}%` }} />
      </div>

      <div key={tick} className="vm-pop mt-3 flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white px-3 py-2">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${ev ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
          <Icon name={ev ? 'card' : 'check'} className="h-4 w-4" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-semibold text-slate-900">{ev ? ev.text : 'Igienizat azi'}</p>
          <p className="truncate text-[10px] text-slate-500">{ev ? ev.sub : '06:40'}</p>
        </div>
      </div>

      <p className="mt-2.5 text-[10px] text-slate-400">Date de exemplu</p>
    </div>
  );
}