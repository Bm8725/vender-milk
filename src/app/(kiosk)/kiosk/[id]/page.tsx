'use client';

/**
 * src/components/marketing/KioskPromo.tsx
 * Clip animat în buclă: ecranul kiosk (date reale ale aparatelor) intercalat cu prezentări
 * ale soluțiilor vendormilk.online. Canvas fix 1280x720, scalat la containerul părinte.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { TankGauge } from '@/components/dashboard/charts';
import KioskQR from '@/components/kiosk/KioskQR';

export type St = 'ONLINE' | 'ALERT' | 'MAINTENANCE' | 'OUT_OF_STOCK' | 'OFFLINE';

export type PromoDevice = {
  id: string;
  name: string;
  city?: string | null;
  address?: string | null;
  price: number | null;
  status: St;
  levelL: number | null;
  capacityL: number;
  tempC: number | null;
  door?: boolean;
  serial?: string | null;
};

const STATUS: Record<St, { label: string; ring: string; text: string }> = {
  ONLINE: { label: 'Disponibil', ring: 'ring-emerald-200', text: 'text-emerald-700' },
  OFFLINE: { label: 'Indisponibil', ring: 'ring-slate-200', text: 'text-slate-600' },
  MAINTENANCE: { label: 'Igienizare', ring: 'ring-blue-200', text: 'text-blue-700' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', ring: 'ring-amber-200', text: 'text-amber-700' },
  ALERT: { label: 'Alertă', ring: 'ring-red-200', text: 'text-red-700' },
};

/** Folosit doar dacă nu primești `devices`. Nume, adrese, prețuri: din /retea. Nivelurile și temperaturile sunt orientative. */
export const DEMO_DEVICES: PromoDevice[] = [
  { id: 'demo-0', name: 'Piața Centrală Târgoviște', city: 'Târgoviște', address: 'Priseaca cartier, nr. 6, Crângului', price: 5, status: 'ONLINE', levelL: 142, capacityL: 200, tempC: 3.8 },
  { id: 'demo-1', name: 'Piața Obor din București', city: 'București', price: 8, status: 'ALERT', levelL: 96, capacityL: 200, tempC: 7.2, door: true },
  { id: 'demo-2', name: 'Piața Obor din București', city: 'București', price: 8, status: 'MAINTENANCE', levelL: 96, capacityL: 200, tempC: 4.1 },
  { id: 'demo-3', name: 'Piața Obor București 2', city: 'București', address: 'Strada Obor', price: 8, status: 'OUT_OF_STOCK', levelL: 0, capacityL: 200, tempC: 4.0 },
  { id: 'demo-4', name: 'Piața Centrală Zimnicea', city: 'Zimnicea', address: 'Priseaca cartier, nr. 6, Crângului', price: 4, status: 'OFFLINE', levelL: 62, capacityL: 200, tempC: null },
  { id: 'demo-5', name: 'Vendor Milk SRL Rom', city: 'Târgoviște', address: 'Revoluției nr. 13', price: 7, status: 'ONLINE', levelL: 128, capacityL: 200, tempC: 3.9 },
];

type Slide = { tag: string; title: string; text?: string; pts: string[]; ordered?: boolean };

// Conținut preluat de pe vendormilk.online
const SLIDES: Slide[] = [
  { tag: 'Plată', title: 'Plată simplă, direct la automat', text: 'Clienții plătesc cu cardul, în numerar sau cu vouchere. Vânzările apar în contul tău, pe fiecare aparat.', pts: ['Card', 'Numerar', 'Vouchere'] },
  { tag: 'Monitorizare în timp real', title: 'Vezi tot ce se întâmplă, fără să fii acolo', text: 'Fiecare automat trimite continuu date către portalul tău, de pe telefon sau calculator.', pts: ['Temperatura, măsurată continuu', 'Nivelul din tanc', 'Alerte când ceva nu e în regulă'] },
  { tag: 'Igienizare și trasabilitate', title: 'Fii pregătit oricând vine un control', text: 'Igienizarea și temperatura sunt păstrate într-un singur loc, nu pe hârtii risipite.', pts: ['Evidența ultimei igienizări', 'Istoricul temperaturii', 'Alerte când valorile ies din parametri'] },
  { tag: 'Rețeaua Vender-MLK', title: 'Găsește lapte proaspăt lângă tine', text: 'Harta automatelor din rețea, cu prețul pe litru și starea lor în timp real.', pts: ['Locații și disponibilitate', 'Preț pe litru', 'Navigare GPS până la automat'] },
  { tag: 'Contul tău', title: 'Toate automatele fermei, într-un singur loc', text: 'Îți configurezi ferma și îți inviți angajații. Fiecare vede doar ce are nevoie.', pts: ['Proprietar: aparate, vânzări, facturi', 'Angajat: doar partea tehnică', 'Portal pentru fermieri'] },
  { tag: 'De la cerere la prima vânzare', title: 'Trei pași până la prima vânzare', pts: ['Ne spui ce ai nevoie', 'Instalăm și conectăm', 'Vinzi și urmărești'], ordered: true },
];

const CAPTIONS: Record<St, { tag: string; title: string; text: string }> = {
  ONLINE: { tag: 'Ecran kiosk', title: 'Disponibil, cu stocul la zi', text: 'Nivelul rezervorului, prețul pe litru și starea automatului se actualizează singure.' },
  ALERT: { tag: 'Alertă', title: 'Problema apare pe ecran și în portal', text: 'Temperatură peste prag, ușă deschisă sau stoc scăzut: afli imediat.' },
  MAINTENANCE: { tag: 'Igienizare', title: 'Igienizarea, evidențiată în sistem', text: 'Automatul nu vinde până la finalizare, iar clienții văd starea pe ecran.' },
  OUT_OF_STOCK: { tag: 'Stoc', title: 'Stoc epuizat, afișat imediat', text: 'Clienții sunt anunțați, iar fermierul primește alertă să reumple.' },
  OFFLINE: { tag: 'Conectivitate', title: 'Automatele offline sunt detectate singure', text: 'Fără semnal timp de 15 minute, automatul este marcat indisponibil.' },
};
const PAY_CAPTION = { tag: 'Plată', title: 'Scanează codul QR sau plătește cu cardul', text: 'Plata se confirmă instant, laptele se toarnă, iar stocul scade în timp real.' };

type Scene = { ms: number; kind: 'intro' | 'slide' | 'kiosk' | 'outro'; slide?: Slide; dev?: PromoDevice; pay?: boolean };

function buildScenes(devices: PromoDevice[]): Scene[] {
  const payIdx = devices.findIndex((d) => d.status === 'ONLINE');
  const out: Scene[] = [{ ms: 3500, kind: 'intro' }];
  const n = Math.max(SLIDES.length, devices.length);
  for (let k = 0; k < n; k++) {
    if (SLIDES[k]) out.push({ ms: 5200, kind: 'slide', slide: SLIDES[k] });
    if (devices[k]) out.push({ ms: k === payIdx ? 9000 : 6000, kind: 'kiosk', dev: devices[k], pay: k === payIdx });
  }
  out.push({ ms: 5500, kind: 'outro' });
  return out;
}

function KioskScreen({ d, level, scanning, paid }: { d: PromoDevice; level: number; scanning: boolean; paid: boolean }) {
  const st = STATUS[d.status];
  const pct = d.capacityL > 0 ? Math.round((level / d.capacityL) * 100) : 0;
  const isHot = d.tempC != null && d.tempC > 6;
  const isLow = pct < 20;
  const isOnline = d.status === 'ONLINE';
  const dim = d.status === 'OFFLINE' ? 'opacity-45 grayscale' : '';
  const place = [d.city, d.address].filter(Boolean).join(' · ');

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-slate-50 to-white text-slate-900 shadow-2xl">
      <header className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-8 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">VendorMilk</p>
          <h1 className="text-2xl font-bold tracking-tight">{d.name}</h1>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-500">
            {place}
            {d.serial && <span className="font-mono text-xs">{d.serial}</span>}
            {d.door && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">Ușă deschisă</span>}
          </p>
        </div>
        <div className={`rounded-full bg-white px-4 py-2 text-sm font-semibold ring-2 transition-colors duration-500 ${st.ring} ${st.text}`}>{st.label}</div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <div className="flex items-center justify-center gap-14">
          <div className={`relative transition-all duration-500 ${dim}`}>
            <div className="absolute -inset-6 rounded-full bg-blue-100/40 blur-2xl" />
            <TankGauge level={level} capacity={d.capacityL} className="relative h-48 w-36 drop-shadow-xl" />
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1 text-sm font-semibold text-slate-700 shadow-md ring-1 ring-slate-200">
              {pct}% · {Math.round(level)} L
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className={`text-center transition-all duration-500 ${dim}`}>
              <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Preț pe litru</p>
              <div className="mt-1 flex items-baseline justify-center gap-1">
                {d.price != null ? (
                  <>
                    <span className="text-6xl font-black tracking-tight">{d.price.toFixed(2).replace('.', ',')}</span>
                    <span className="text-2xl font-semibold text-slate-400">lei</span>
                  </>
                ) : (
                  <span className="text-5xl font-bold text-slate-300">—</span>
                )}
              </div>
            </div>
            {/* QR mereu vizibil, în orice stare */}
            <div className="relative overflow-hidden rounded-3xl bg-white p-3 shadow-lg ring-1 ring-slate-200/80">
              <KioskQR deviceId={d.id} publicName={d.name} />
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
            <p className={`mt-1 text-3xl font-bold ${isHot ? 'text-red-600' : 'text-slate-900'}`}>{d.tempC != null ? `${d.tempC.toFixed(1)}°` : '—'}</p>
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

      {/* confirmare plată: bandă jos, QR-ul rămâne vizibil */}
      <div className={`absolute inset-x-0 bottom-0 flex h-12 items-center justify-center gap-3 bg-emerald-500 text-lg text-white transition-opacity duration-300 ${paid ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <span className="font-bold">✓ Plată confirmată</span>
        <span>Se toarnă laptele…</span>
      </div>
    </div>
  );
}

export default function KioskPromo({ devices, className = '' }: { devices?: PromoDevice[]; className?: string }) {
  const list = devices && devices.length > 0 ? devices : DEMO_DEVICES;
  const scenes = useMemo(() => buildScenes(list), [list]);

  const [i, setI] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [paid, setPaid] = useState(false);
  const [poured, setPoured] = useState(0);
  const [fit, setFit] = useState({ s: 1, x: 0, y: 0 });
  const [isFs, setIsFs] = useState(false);
  const [portrait, setPortrait] = useState(false); // telefon: layout vertical 9:16
  const wrap = useRef<HTMLDivElement>(null);

  const idx = i % scenes.length;
  const scene = scenes[idx];
  // kiosk-ul rămâne mereu pe ecran: aparatul scenei, sau cel care urmează (ori ultimul)
  const dev: PromoDevice =
    scene.dev ??
    scenes.slice(idx + 1).find((x) => x.dev)?.dev ??
    [...scenes.slice(0, idx)].reverse().find((x) => x.dev)?.dev ??
    list[0];
  const isKiosk = scene.kind === 'kiosk';
  const cap = isKiosk ? (scene.pay ? PAY_CAPTION : CAPTIONS[dev.status]) : null;

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrap.current?.requestFullscreen();
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      const p = w < 640;
      setPortrait(p);
      const cw = p ? 720 : 1280;
      const ch = p ? 1280 : 720;
      const s = Math.min(w / cw, h / ch);
      setFit({ s, x: (w - cw * s) / 2, y: (h - ch * s) / 2 });
    });
    ro.observe(el);
    const onFs = () => setIsFs(document.fullscreenElement === el);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      ro.disconnect();
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // buclă
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % scenes.length), scene.ms);
    return () => clearTimeout(t);
  }, [idx, scene.ms, scenes.length]);

  // secvența de plată: scanare, confirmare, nivelul scade
  useEffect(() => {
    setScanning(false);
    setPaid(false);
    setPoured(0);
    if (!scene.pay) return;
    setScanning(true);
    const t1 = setTimeout(() => { setScanning(false); setPaid(true); }, 2200);
    const t2 = setTimeout(() => setPoured(Math.min(18, dev?.levelL ?? 0)), 3200);
    const t3 = setTimeout(() => setPaid(false), 5200);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [idx, scene.pay, dev?.levelL]);

  const level = Math.max(0, (dev?.levelL ?? 0) - poured);
  const CW = portrait ? 720 : 1280;
  const CH = portrait ? 1280 : 720;
  // coloana de conținut (stânga pe desktop, sus pe telefon)
  const left = portrait ? 'absolute left-12 right-12 top-12' : 'absolute left-16 top-1/2 w-[470px] -translate-y-1/2';
  const anim = { animation: 'vm-in .6s ease both' };

  return (
    <div
      ref={wrap}
      className={`relative ${portrait ? 'aspect-[9/16]' : 'aspect-video'} w-full overflow-hidden rounded-2xl bg-[#0b1f38] shadow-2xl [&:fullscreen]:aspect-auto [&:fullscreen]:h-screen [&:fullscreen]:rounded-none ${className}`}
    >
      <style>{`
        @keyframes vm-scan { to { top: calc(100% - 4.5rem); } }
        @keyframes vm-bar { from { width: 0 } to { width: 100% } }
        @keyframes vm-in { from { opacity: 0; transform: translateX(-24px) } to { opacity: 1; transform: none } }
      `}</style>

      <div
        className="absolute left-0 top-0 bg-gradient-to-br from-[#0b1f38] to-[#123a63] text-white"
        style={{ width: CW, height: CH, transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})`, transformOrigin: 'top left' }}
      >
        {/* Conținut lateral: intro, prezentări, descrieri, final */}
        {scene.kind === 'intro' && (
          <div key={idx} className={left} style={anim}>
            <h1 className={`font-extrabold tracking-tight ${portrait ? 'text-6xl' : 'text-7xl'}`}>VendorMilk</h1>
            <p className="mt-5 text-2xl leading-relaxed text-slate-300">Platformă integrată pentru automate de lapte</p>
          </div>
        )}

        {scene.kind === 'slide' && scene.slide && (
          <div key={idx} className={left} style={anim}>
            <p className="text-lg font-medium text-sky-300">{scene.slide.tag}</p>
            <h2 className={`mt-3 font-extrabold leading-[1.12] ${portrait ? 'text-3xl' : 'text-4xl'}`}>{scene.slide.title}</h2>
            {scene.slide.text && <p className={`mt-4 leading-relaxed text-slate-300 ${portrait ? 'text-base' : 'text-lg'}`}>{scene.slide.text}</p>}
            <ul className="mt-5 flex flex-col gap-3">
              {scene.slide.pts.map((pt, n) => (
                <li key={pt} className={`flex items-center gap-4 rounded-r-xl border-l-4 border-sky-400 bg-white/5 px-5 ${portrait ? 'py-2 text-lg' : 'py-3 text-xl'}`}>
                  <span className="w-6 text-sky-300">{scene.slide?.ordered ? n + 1 : '✓'}</span>
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isKiosk && cap && (
          <div key={`c-${idx}`} className={left} style={anim}>
            <p className="text-lg font-medium text-sky-300">{cap.tag}</p>
            <h2 className={`mt-3 font-extrabold leading-tight ${portrait ? 'text-3xl' : 'text-4xl'}`}>{cap.title}</h2>
            <p className={`mt-4 leading-relaxed text-slate-300 ${portrait ? 'text-base' : 'text-xl'}`}>{cap.text}</p>
          </div>
        )}

        {scene.kind === 'outro' && (
          <div key={idx} className={left} style={anim}>
            <h1 className={`font-extrabold leading-tight ${portrait ? 'text-4xl' : 'text-5xl'}`}>Tu produci, noi ne ocupăm de tehnologie</h1>
            <p className="mt-4 text-xl text-slate-300">Cere o ofertă pentru automatul tău de lapte</p>
            <span className="mt-6 inline-block rounded-2xl bg-blue-600 px-8 py-3 text-3xl font-bold">vendormilk.online</span>
            <p className="mt-3 text-xl text-slate-300">+40 765 332 178</p>
          </div>
        )}

        {/* Kiosk: mereu vizibil, cu QR, adresă, preț și stare */}
        <div className={`absolute ${portrait ? 'inset-x-8 bottom-8 h-[700px]' : 'bottom-8 right-16 top-8 w-[660px]'}`}>
          <KioskScreen d={dev} level={level} scanning={scanning} paid={paid} />
        </div>

        <div key={`bar-${idx}`} className="absolute bottom-0 left-0 h-1 bg-sky-400" style={{ animation: `vm-bar ${scene.ms}ms linear forwards` }} />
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