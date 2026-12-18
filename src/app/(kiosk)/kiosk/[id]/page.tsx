'use client';

/**
 * src/components/marketing/KioskPromo.tsx
 * Clip animat (buclă) care prezintă kiosk-ul VendorMilk, în aceleași clase Tailwind ca pagina de kiosk.
 * Canvas fix 1280x720, scalat automat la lățimea containerului.
 */

import { useEffect, useRef, useState } from 'react';
import { TankGauge } from '@/components/dashboard/charts';
import KioskQR from '@/components/kiosk/KioskQR';

type St = 'ONLINE' | 'ALERT' | 'MAINTENANCE' | 'OUT_OF_STOCK' | 'OFFLINE';

const STATUS: Record<St, { label: string; ring: string; text: string }> = {
  ONLINE: { label: 'Disponibil', ring: 'ring-emerald-200', text: 'text-emerald-700' },
  OFFLINE: { label: 'Indisponibil', ring: 'ring-slate-200', text: 'text-slate-600' },
  MAINTENANCE: { label: 'Igienizare', ring: 'ring-blue-200', text: 'text-blue-700' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', ring: 'ring-amber-200', text: 'text-amber-700' },
  ALERT: { label: 'Alertă', ring: 'ring-red-200', text: 'text-red-700' },
};

type Dev = {
  name: string;
  city: string;
  price: number;
  status: St;
  level: number;
  temp: number | null;
  door?: boolean;
};

const CAPACITY = 200;

// Nume, adrese, prețuri și stări Disponibil / Stoc epuizat / Indisponibil: din /retea.
// Alertă și Igienizare sunt stări demonstrative. Nivelurile și temperaturile sunt orientative.
const DEVICES: Dev[] = [
  { name: 'Piața Centrală Târgoviște', city: 'Târgoviște · Priseaca cartier, nr. 6, Crângului', price: 5, status: 'ONLINE', level: 142, temp: 3.8 },
  { name: 'Vendor Milk SRL Rom', city: 'Târgoviște · Revoluției nr. 13', price: 7, status: 'ONLINE', level: 128, temp: 3.9 },
  { name: 'Piața Obor din București', city: 'București', price: 8, status: 'ALERT', level: 96, temp: 7.2, door: true },
  { name: 'Piața Obor din București', city: 'București', price: 8, status: 'MAINTENANCE', level: 96, temp: 4.1 },
  { name: 'Piața Obor București 2', city: 'București · Strada Obor', price: 8, status: 'OUT_OF_STOCK', level: 0, temp: 4.0 },
  { name: 'Piața Centrală Zimnicea', city: 'Zimnicea · Priseaca cartier, nr. 6, Crângului', price: 4, status: 'OFFLINE', level: 62, temp: null },
];

type Scene = {
  ms: number;
  kind: 'intro' | 'kiosk' | 'features' | 'outro';
  dev?: number;
  pay?: boolean;
  tag?: string;
  title?: string;
  text?: string;
};

const SCENES: Scene[] = [
  { ms: 2300, kind: 'intro' },
  { ms: 3000, kind: 'kiosk', dev: 0, tag: 'Ecran kiosk', title: 'Disponibilitate și stoc, în timp real', text: 'Nivelul rezervorului, prețul pe litru și starea automatului, actualizate automat la câteva secunde.' },
  { ms: 4400, kind: 'kiosk', dev: 1, pay: true, tag: 'Plată', title: 'Scanează codul QR sau plătește cu cardul', text: 'Plata este confirmată instant, iar laptele se toarnă imediat. Stocul scade în timp real.' },
  { ms: 3000, kind: 'kiosk', dev: 2, tag: 'Monitorizare', title: 'Alerte înainte să devină probleme', text: 'Temperatură peste prag, ușă deschisă sau stoc scăzut sunt semnalate imediat.' },
  { ms: 2600, kind: 'kiosk', dev: 3, tag: 'Igienizare', title: 'Igienizarea, evidențiată în sistem', text: 'Automatul nu vinde până la finalizare, iar clienții văd starea pe ecran și în rețea.' },
  { ms: 2600, kind: 'kiosk', dev: 4, tag: 'Stoc', title: 'Stoc epuizat, afișat imediat', text: 'Când rezervorul se golește, kiosk-ul anunță clienții, iar fermierul primește alertă.' },
  { ms: 2800, kind: 'kiosk', dev: 5, tag: 'Conectivitate', title: 'Automatele offline sunt detectate singure', text: 'Dacă un automat nu mai trimite date timp de 15 minute, este marcat indisponibil.' },
  { ms: 3200, kind: 'features', dev: 0, tag: 'Platformă integrată', title: 'Totul într-un singur sistem' },
  { ms: 2800, kind: 'outro' },
];

const FEATURES = ['Nivel și stoc live', 'Plată QR și card', 'Alerte temperatură', 'Detecție offline', 'Mod service', 'Reîmprospătare automată'];

function KioskScreen({ d, deviceId, level, scanning, paid }: { d: Dev; deviceId: string; level: number; scanning: boolean; paid: boolean }) {
  const st = STATUS[d.status];
  const pct = Math.round((level / CAPACITY) * 100);
  const isHot = d.temp != null && d.temp > 6;
  const isLow = pct < 20;
  const isOnline = d.status === 'ONLINE';
  const dim = d.status === 'OFFLINE' ? 'opacity-45 grayscale' : '';
  const qrDim = isOnline || d.status === 'ALERT' ? '' : 'opacity-20';

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-slate-50 to-white text-slate-900 shadow-2xl">
      <header className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-8 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">VendorMilk</p>
          <h1 className="text-2xl font-bold tracking-tight">{d.name}</h1>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-500">
            {d.city}
            {d.door && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">Ușă deschisă</span>
            )}
          </p>
        </div>
        <div className={`rounded-full bg-white px-4 py-2 text-sm font-semibold ring-2 transition-colors duration-500 ${st.ring} ${st.text}`}>
          {st.label}
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <div className={`flex items-center justify-center gap-14 transition-all duration-500 ${dim}`}>
          <div className="relative">
            <div className="absolute -inset-6 rounded-full bg-blue-100/40 blur-2xl" />
            <TankGauge level={level} capacity={CAPACITY} className="relative h-48 w-36 drop-shadow-xl" />
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1 text-sm font-semibold text-slate-700 shadow-md ring-1 ring-slate-200">
              {pct}% · {Math.round(level)} L
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Preț pe litru</p>
              <div className="mt-1 flex items-baseline justify-center gap-1">
                <span className="text-6xl font-black tracking-tight">{d.price.toFixed(2).replace('.', ',')}</span>
                <span className="text-2xl font-semibold text-slate-400">lei</span>
              </div>
            </div>
            <div className={`relative overflow-hidden rounded-3xl bg-white p-3 shadow-lg ring-1 ring-slate-200/80 transition-opacity duration-500 ${qrDim}`}>
              <KioskQR deviceId={deviceId} publicName={d.name} />
              {scanning && (
                <span
                  className="absolute inset-x-3 top-3 h-1 bg-emerald-500 shadow-[0_0_10px_#10b981]"
                  style={{ animation: 'vm-scan 1s ease-in-out 2 alternate' }}
                />
              )}
            </div>
          </div>
        </div>

        <div className="grid w-full max-w-sm grid-cols-2 gap-4">
          <div className={`rounded-2xl bg-white p-4 text-center shadow-sm ring-1 transition-all duration-500 ${isHot ? 'ring-red-200' : 'ring-slate-200'}`}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Temperatură</p>
            <p className={`mt-1 text-3xl font-bold ${isHot ? 'text-red-600' : 'text-slate-900'}`}>
              {d.temp != null ? `${d.temp.toFixed(1)}°` : '—'}
            </p>
          </div>
          <div className={`rounded-2xl bg-white p-4 text-center shadow-sm ring-1 transition-all duration-500 ${isLow ? 'ring-amber-200' : 'ring-slate-200'}`}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Nivel lapte</p>
            <p className={`mt-1 text-3xl font-bold ${isLow ? 'text-amber-600' : 'text-slate-900'}`}>{pct}%</p>
          </div>
        </div>

      </main>

      <footer className="border-t border-slate-200 bg-white/80 px-6 py-3 text-center text-sm text-slate-500">
        {isOnline
          ? 'Scanează codul QR sau folosește cardul pentru a cumpăra lapte proaspăt'
          : d.status === 'OUT_OF_STOCK'
            ? 'Stoc epuizat – reveniți mai târziu'
            : 'Automatul nu este disponibil momentan'}
      </footer>

      <div
        className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 transition-opacity duration-300 ${paid ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-4xl text-white">✓</div>
        <p className="text-2xl font-bold">Plată confirmată</p>
        <p className="text-slate-500">Se toarnă laptele…</p>
      </div>
    </div>
  );
}

export default function KioskPromo({ className = '' }: { className?: string }) {
  const [i, setI] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [paid, setPaid] = useState(false);
  const [poured, setPoured] = useState(0);
  const [fit, setFit] = useState({ s: 1, x: 0, y: 0 });
  const [isFs, setIsFs] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrap.current?.requestFullscreen();
    } catch {
      /* ignore */
    }
  }

  const scene = SCENES[i];
  const dev = DEVICES[scene.dev ?? 0];
  const showKiosk = scene.kind === 'kiosk' || scene.kind === 'features';

  // scalare canvas 1280x720 la lățimea containerului
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      const s = Math.min(w / 1280, h / 720);
      setFit({ s, x: (w - 1280 * s) / 2, y: (h - 720 * s) / 2 });
    });
    ro.observe(el);
    const onFs = () => setIsFs(document.fullscreenElement === el);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      ro.disconnect();
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // buclă: următoarea scenă după durata curentă
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % SCENES.length), scene.ms);
    return () => clearTimeout(t);
  }, [i, scene.ms]);

  // secvența de plată (scanare, confirmare, nivelul scade)
  useEffect(() => {
    setScanning(false);
    setPaid(false);
    setPoured(0);
    if (!scene.pay) return;
    setScanning(true);
    const t1 = setTimeout(() => { setScanning(false); setPaid(true); }, 2100);
    const t2 = setTimeout(() => setPoured(18), 2900);
    const t3 = setTimeout(() => setPaid(false), 3900);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [i, scene.pay]);

  return (
    <div
      ref={wrap}
      className={`relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0b1f38] shadow-2xl [&:fullscreen]:aspect-auto [&:fullscreen]:h-screen [&:fullscreen]:rounded-none ${className}`}
    >
      <style>{`
        @keyframes vm-scan { to { top: calc(100% - 4.5rem); } }
        @keyframes vm-bar { from { width: 0 } to { width: 100% } }
        @keyframes vm-in { from { opacity: 0; transform: translateX(-24px) } to { opacity: 1; transform: none } }
      `}</style>

      <div
        className="absolute left-0 top-0 bg-gradient-to-br from-[#0b1f38] to-[#123a63] text-white"
        style={{ width: 1280, height: 720, transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})`, transformOrigin: 'top left' }}
      >
        {/* Caption */}
        {showKiosk && (
          <div key={i} className="absolute left-16 top-1/2 w-[470px] -translate-y-1/2" style={{ animation: 'vm-in .6s ease both' }}>
            <p className="text-lg font-medium text-sky-300">{scene.tag}</p>
            <h2 className="mt-3 text-5xl font-extrabold leading-tight">{scene.title}</h2>
            {scene.text && <p className="mt-5 text-xl leading-relaxed text-slate-300">{scene.text}</p>}
            {scene.kind === 'features' && (
              <div className="mt-6 flex flex-wrap gap-3">
                {FEATURES.map((f) => (
                  <span key={f} className="rounded-full border border-sky-300/50 bg-white/5 px-5 py-2 text-lg">{f}</span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Kiosk */}
        <div
          className={`absolute bottom-8 right-16 top-8 w-[660px] transition-all duration-700 ${showKiosk ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
        >
          <KioskScreen d={dev} deviceId={`demo-${scene.dev ?? 0}`} level={Math.max(0, dev.level - poured)} scanning={scanning} paid={paid} />
        </div>

        {/* Intro / Outro */}
        <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#0b1f38] to-[#123a63] text-center transition-opacity duration-700 ${scene.kind === 'intro' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <h1 className="text-8xl font-extrabold tracking-tight">VendorMilk</h1>
          <p className="text-3xl text-slate-300">Platformă integrată pentru automate de lapte</p>
        </div>
        <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-[#0b1f38] to-[#123a63] text-center transition-opacity duration-700 ${scene.kind === 'outro' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <h1 className="text-7xl font-extrabold tracking-tight">Vinde lapte inteligent</h1>
          <p className="text-3xl text-slate-300">Automatizare completă, de la plată la monitorizare</p>
          <span className="mt-6 rounded-2xl bg-blue-600 px-10 py-4 text-4xl font-bold">vendormilk.online</span>
        </div>

        {/* Progres scenă */}
        <div key={`bar-${i}`} className="absolute bottom-0 left-0 h-1 bg-sky-400" style={{ animation: `vm-bar ${scene.ms}ms linear forwards` }} />
      </div>

      <button
        type="button"
        onClick={toggleFullscreen}
        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 active:scale-95"
        aria-label={isFs ? 'Ieși din fullscreen' : 'Intră în fullscreen'}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          {isFs ? (
            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
          ) : (
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          )}
        </svg>
      </button>
    </div>
  );
}