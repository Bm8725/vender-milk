/**
 * src/lib/period.ts
 * Perioade de raportare (fus orar România), defalcare pe zi / săptămână / lună și numărul proformei.
 * Înlocuiește vechiul src/lib/proforma.ts.
 */
export const TZ = 'Europe/Bucharest';

export const PRESETS = [
  { key: '7', label: '7 zile' },
  { key: '30', label: '30 zile' },
  { key: '90', label: '90 zile' },
  { key: 'luna', label: 'Luna aceasta' },
  { key: 'luna-trecuta', label: 'Luna trecută' },
  { key: 'an', label: 'Anul acesta' },
  { key: 'tot', label: 'Tot' },
] as const;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Ziua calendaristică (YYYY-MM-DD) a unui moment, în fusul României. */
export const ymd = (d: Date) => dayFmt.format(d);

const utc = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (day: string, n: number) =>
  new Date(utc(day) + n * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86_400_000) + 1;
export const fmtDay = (day: string) => {
  const [y, m, d] = day.split('-');
  return `${d}.${m}.${y}`;
};

const firstOfMonth = (day: string) => day.slice(0, 8) + '01';
const shiftMonth = (day: string, n: number) => {
  const [y, m] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10);
};
const lastOfMonth = (day: string) => addDays(shiftMonth(day, 1), -1);

function isValidDay(s?: string): s is string {
  if (!s || !DAY_RE.test(s)) return false;
  const t = Date.parse(s + 'T00:00:00Z');
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

function offsetMs(at: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(at).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Începutul zilei (00:00, ora României) ca moment UTC. */
export function zonedStart(day: string) {
  const guess = utc(day);
  let t = guess - offsetMs(new Date(guess));
  t = guess - offsetMs(new Date(t));
  return new Date(t);
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const monthLabel = (monthKey: string) =>
  capitalize(
    new Date(monthKey + '-01T00:00:00Z').toLocaleDateString('ro-RO', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  );

function labelOf(from: string | null, to: string, monthKey: string | null) {
  if (monthKey) return monthLabel(monthKey);
  if (!from) return 'Toată perioada';
  return from === to ? fmtDay(from) : `${fmtDay(from)} – ${fmtDay(to)}`;
}

export type Period = {
  key: string;
  fromDay: string | null;
  toDay: string;
  from: Date | null; // inclusiv
  to: Date; // exclusiv
  label: string;
  monthKey: string | null; // setat când perioada e o lună calendaristică întreagă
  qs: string; // pentru linkuri în pagina de vânzări
  pqs: string; // interval explicit, stabil în timp (proforme)
  prev: { fromDay: string; toDay: string; from: Date; to: Date; label: string } | null;
};

export function parsePeriod(p: { perioada?: string; de?: string; pana?: string }): Period {
  const today = ymd(new Date());
  let key = '30';
  let fromDay: string | null = addDays(today, -29);
  let toDay = today;

  if (isValidDay(p.de) && isValidDay(p.pana) && p.de <= p.pana) {
    key = 'custom';
    fromDay = p.de;
    toDay = p.pana;
    if (daysBetween(fromDay, toDay) > 3660) fromDay = addDays(toDay, -3659);
  } else {
    key = PRESETS.some((x) => x.key === p.perioada) ? (p.perioada as string) : '30';
    switch (key) {
      case '7':
        fromDay = addDays(today, -6);
        break;
      case '30':
        fromDay = addDays(today, -29);
        break;
      case '90':
        fromDay = addDays(today, -89);
        break;
      case 'luna':
        fromDay = firstOfMonth(today);
        break;
      case 'luna-trecuta':
        fromDay = shiftMonth(today, -1);
        toDay = lastOfMonth(fromDay);
        break;
      case 'an':
        fromDay = today.slice(0, 4) + '-01-01';
        break;
      case 'tot':
        fromDay = null;
        break;
    }
  }

  let prev: Period['prev'] = null;
  if (fromDay) {
    const n = daysBetween(fromDay, toDay);
    let pf: string;
    let pt: string;
    if (key === 'luna' || key === 'luna-trecuta') {
      pf = shiftMonth(fromDay, -1);
      pt = addDays(pf, n - 1);
      const end = lastOfMonth(pf);
      if (pt > end || key === 'luna-trecuta') pt = end;
    } else if (key === 'an') {
      pf = `${Number(fromDay.slice(0, 4)) - 1}-01-01`;
      pt = addDays(pf, n - 1);
    } else {
      pt = addDays(fromDay, -1);
      pf = addDays(pt, -(n - 1));
    }
    const pm = pf.slice(8) === '01' && pt === lastOfMonth(pf) ? pf.slice(0, 7) : null;
    prev = {
      fromDay: pf,
      toDay: pt,
      from: zonedStart(pf),
      to: zonedStart(addDays(pt, 1)),
      label: labelOf(pf, pt, pm),
    };
  }

  const monthKey =
    fromDay && fromDay.slice(8) === '01' && toDay === lastOfMonth(fromDay) ? fromDay.slice(0, 7) : null;

  return {
    key,
    fromDay,
    toDay,
    from: fromDay ? zonedStart(fromDay) : null,
    to: zonedStart(addDays(toDay, 1)),
    label: labelOf(fromDay, toDay, monthKey),
    monthKey,
    qs: key === 'custom' ? `de=${fromDay}&pana=${toDay}` : `perioada=${key}`,
    pqs: fromDay ? `de=${fromDay}&pana=${toDay}` : 'perioada=tot',
    prev,
  };
}

/* ---------- defalcare ---------- */

export type Gran = 'zi' | 'saptamana' | 'luna';

export function pickGran(requested: string | undefined, spanDays: number | null): Gran {
  if (requested === 'zi' || requested === 'saptamana' || requested === 'luna') return requested;
  if (spanDays == null) return 'luna';
  return spanDays <= 31 ? 'zi' : spanDays <= 180 ? 'saptamana' : 'luna';
}

export function bucketKey(day: string, g: Gran) {
  if (g === 'zi') return day;
  if (g === 'luna') return day.slice(0, 7);
  const dow = new Date(day + 'T00:00:00Z').getUTCDay(); // 0 = duminică
  return addDays(day, -((dow + 6) % 7)); // luni
}

export function bucketKeys(fromDay: string, toDay: string, g: Gran) {
  const out: string[] = [];
  let last = '';
  let d = fromDay;
  for (let i = 0; i < 4000 && d <= toDay; i++) {
    const k = bucketKey(d, g);
    if (k !== last) {
      out.push(k);
      last = k;
    }
    d = addDays(d, 1);
  }
  return out;
}

export function bucketLabel(key: string, g: Gran) {
  if (g === 'zi') return fmtDay(key);
  if (g === 'luna') return monthLabel(key);
  return `${fmtDay(key).slice(0, 5)} – ${fmtDay(addDays(key, 6))}`;
}

/** Număr determinist: o singură proformă pe firmă și perioadă. */
export function proformaNumber(p: Period, orgId: string) {
  const code = orgId.replace(/-/g, '').slice(0, 6).toUpperCase();
  if (p.monthKey) return `PRF-${p.monthKey}-${code}`;
  const from = p.fromDay ? p.fromDay.replace(/-/g, '') : 'START';
  return `PRF-${from}-${p.toDay.replace(/-/g, '')}-${code}`;
}