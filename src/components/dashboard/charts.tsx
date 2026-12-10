/**
 * src/components/dashboard/charts.tsx
 * Grafice SVG simple, fără bibliotecă. Se desenează pe server.
 */
import { fmtHour, fmtDayShort, fmtNum, fmtInt } from '@/lib/format';

/* ---------- Linie (temperatură, nivel) ---------- */
export function LineChart({
  points, unit = '', color = '#2563eb', threshold, thresholdLabel, yMin, yMax, height = 190, label,
}: {
  points: { t: number; v: number }[];
  unit?: string;
  color?: string;
  threshold?: number;
  thresholdLabel?: string;
  yMin?: number;
  yMax?: number;
  height?: number;
  label: string;
}) {
  if (points.length < 2) {
    return <div className="flex h-40 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">Nu există încă date pentru această perioadă.</div>;
  }
  const W = 640, H = height, L = 44, R = 12, T = 12, B = 26;
  const vs = points.map((p) => p.v);
  let lo = yMin ?? Math.min(...vs, threshold ?? Infinity);
  let hi = yMax ?? Math.max(...vs, threshold ?? -Infinity);
  if (hi - lo < 1) { hi += 0.5; lo -= 0.5; }
  const pad = (hi - lo) * 0.12;
  lo = yMin ?? lo - pad;
  hi = yMax ?? hi + pad;
  const t0 = points[0].t, t1 = points[points.length - 1].t;
  const x = (t: number) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(t1).toFixed(1)} ${H - B} L${x(t0).toFixed(1)} ${H - B} Z`;
  const ticks = [0, 1, 2, 3].map((i) => lo + ((hi - lo) * i) / 3);
  const gid = `g${label.replace(/\W/g, '')}`;
  const last = points[points.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((tv, i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(tv)} y2={y(tv)} stroke="#e2e8f0" strokeDasharray="3 4" />
          <text x={L - 8} y={y(tv) + 4} textAnchor="end" fontSize="11" fill="#64748b">{fmtNum(tv, hi - lo < 10 ? 1 : 0)}</text>
        </g>
      ))}
      {threshold !== undefined && threshold > lo && threshold < hi && (
        <g>
          <line x1={L} x2={W - R} y1={y(threshold)} y2={y(threshold)} stroke="#ef4444" strokeDasharray="5 4" strokeWidth="1.3" />
          {thresholdLabel && <text x={W - R} y={y(threshold) - 5} textAnchor="end" fontSize="10.5" fill="#ef4444">{thresholdLabel}</text>}
        </g>
      )}
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(last.t)} cy={y(last.v)} r="4" fill="#fff" stroke={color} strokeWidth="2.4" />
      {[t0, (t0 + t1) / 2, t1].map((t, i) => (
        <text key={i} x={x(t)} y={H - 7} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize="11" fill="#64748b">{fmtHour(t)}</text>
      ))}
      <title>{`${label}: ultima valoare ${fmtNum(last.v)} ${unit}`}</title>
    </svg>
  );
}

/* ---------- Bare (vânzări pe zile) ---------- */
export function BarChart({
  data, color = '#2563eb', height = 200, valueSuffix = '', label,
}: { data: { key: string; value: number }[]; color?: string; height?: number; valueSuffix?: string; label: string }) {
  const W = 640, H = height, L = 8, R = 8, T = 18, B = 26;
  const max = Math.max(1, ...data.map((d) => d.value));
  const slot = (W - L - R) / Math.max(1, data.length);
  const bw = Math.min(34, slot * 0.62);
  const every = data.length > 16 ? 3 : data.length > 9 ? 2 : 1;
  const top = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#e2e8f0" />
      {data.map((d, i) => {
        const h = d.value > 0 ? Math.max(3, (d.value / max) * (H - T - B)) : 0;
        const cx = L + slot * i + slot / 2;
        return (
          <g key={d.key}>
            <rect x={cx - bw / 2} y={H - B - h} width={bw} height={h} rx="4" fill={color} opacity={i === top ? 1 : 0.78}>
              <title>{`${fmtDayShort(d.key)}: ${fmtInt(d.value)}${valueSuffix}`}</title>
            </rect>
            {i === top && d.value > 0 && <text x={cx} y={H - B - h - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">{fmtInt(d.value)}{valueSuffix}</text>}
            {i % every === 0 && <text x={cx} y={H - 8} textAnchor="middle" fontSize="10.5" fill="#64748b">{fmtDayShort(d.key)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Tanc (nivel) ---------- */
export function TankGauge({ level, capacity, className = 'h-20 w-14' }: { level: number | null; capacity: number; className?: string }) {
  const pct = level == null || capacity <= 0 ? 0 : Math.max(0, Math.min(1, level / capacity));
  const fill = pct < 0.15 ? '#ef4444' : pct < 0.35 ? '#f59e0b' : '#2563eb';
  const top = 8 + (1 - pct) * 62;
  return (
    <svg viewBox="0 0 56 80" className={className} role="img" aria-label={level == null ? 'Nivel necunoscut' : `Nivel ${Math.round(pct * 100)}%`}>
      <defs><clipPath id="tankClip"><rect x="5" y="8" width="46" height="62" rx="12" /></clipPath></defs>
      <rect x="5" y="8" width="46" height="62" rx="12" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2" />
      <g clipPath="url(#tankClip)">
        <rect x="5" y={top} width="46" height={72 - top} fill={fill} opacity=".9" />
        <rect x="5" y={top} width="46" height="3" fill="#fff" opacity=".35" />
      </g>
      <rect x="20" y="2" width="16" height="7" rx="3" fill="#cbd5e1" />
      <rect x="14" y="70" width="6" height="8" rx="2" fill="#cbd5e1" /><rect x="36" y="70" width="6" height="8" rx="2" fill="#cbd5e1" />
    </svg>
  );
}