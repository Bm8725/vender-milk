/**
 * src/components/site/HeroMachine.tsx
 * Ilustrație cu automatul + carduri „live” (date de exemplu), pentru secțiunea de sus.
 */
import { Icon } from './icons';

export default function HeroMachine() {
  return (
    <div className="relative mx-auto w-full max-w-sm" role="img" aria-label="Ilustrație: automat de lapte cu panou de monitorizare în timp real">
      {/* Automatul */}
      <svg viewBox="0 0 320 420" className="w-full drop-shadow-2xl" aria-hidden="true">
        <rect x="40" y="10" width="240" height="400" rx="26" fill="#0f172a" />
        <rect x="52" y="22" width="216" height="210" rx="18" fill="#1e293b" />
        {/* geam + tanc */}
        <rect x="64" y="34" width="192" height="186" rx="14" fill="#e0f2fe" />
        <rect x="88" y="58" width="144" height="140" rx="14" fill="#f8fafc" stroke="#93c5fd" strokeWidth="2" />
        <path d="M88 112c18-8 36 8 54 0s36-8 54 0 24 4 36 0v72a14 14 0 0 1-14 14H102a14 14 0 0 1-14-14v-72z" fill="#ffffff" />
        <path d="M88 112c18-8 36 8 54 0s36-8 54 0 24 4 36 0" fill="none" stroke="#bfdbfe" strokeWidth="2" />
        <circle cx="116" cy="150" r="5" fill="#dbeafe" />
        <circle cx="180" cy="170" r="7" fill="#dbeafe" />
        <circle cx="206" cy="140" r="4" fill="#dbeafe" />
        {/* zona de dozare */}
        <rect x="64" y="246" width="136" height="118" rx="14" fill="#0b1220" />
        <rect x="122" y="252" width="20" height="16" rx="4" fill="#64748b" />
        <rect x="116" y="318" width="32" height="40" rx="7" fill="#ffffff" />
        <rect x="124" y="304" width="16" height="16" rx="3" fill="#e2e8f0" />
        <rect x="122" y="298" width="20" height="8" rx="3" fill="#2563eb" />
        {/* cititor de card */}
        <rect x="214" y="246" width="54" height="118" rx="12" fill="#1e293b" />
        <rect x="222" y="256" width="38" height="26" rx="5" fill="#22c55e" opacity="0.9" />
        <path d="M232 300a12 12 0 0 1 18 0M228 307a18 18 0 0 1 26 0M236 293a6 6 0 0 1 10 0" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="224" y="326" width="34" height="8" rx="3" fill="#475569" />
        <rect x="224" y="340" width="34" height="8" rx="3" fill="#475569" />
        {/* firmă */}
        <rect x="64" y="372" width="192" height="26" rx="9" fill="#2563eb" />
        <text x="160" y="390" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff" fontFamily="system-ui, sans-serif" letterSpacing="1.5">
          LAPTE PROASPĂT
        </text>
      </svg>

      {/* Card live */}
      <div className="absolute -left-3 bottom-24 w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:-left-12">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-slate-900">Dozator Piața Centrală</p>
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            ONLINE
          </span>
        </div>
        <dl className="mt-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">Temperatură</dt>
            <dd className="font-semibold text-slate-900">3,8 °C</dd>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Nivel</dt>
              <dd className="font-semibold text-slate-900">142 / 200 L</dd>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[71%] rounded-full bg-blue-600" />
            </div>
          </div>
        </dl>
        <p className="mt-3 text-[10px] text-slate-400">Date de exemplu</p>
      </div>

      {/* Card igienizare */}
      <div className="absolute -right-2 top-10 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg sm:-right-8">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon name="check" className="h-4 w-4" />
        </span>
        <div className="leading-tight">
          <p className="text-xs font-semibold text-slate-900">Igienizat azi</p>
          <p className="text-[10px] text-slate-500">06:40</p>
        </div>
      </div>
    </div>
  );
}