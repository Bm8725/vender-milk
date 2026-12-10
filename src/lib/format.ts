/**
 * src/lib/format.ts
 * Formatare pentru numere, bani, litri și date (limba română, ora României).
 */
const TZ = 'Europe/Bucharest';

/** După câte ore fără igienizare apare avertismentul (se poate schimba). */
export const CLEANING_WARN_HOURS = 24;

const nf0 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });

export const fmtInt = (n: number) => nf0.format(n);

export const fmtNum = (n: number, digits = 1) =>
  new Intl.NumberFormat('ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

export const fmtMoney = (n: number) =>
  `${new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} lei`;

export const fmtLiters = (n: number) => `${fmtNum(n, n >= 100 ? 0 : 1)} L`;

export function hoursSince(iso: string | null, now = Date.now()): number | null {
  if (!iso) return null;
  return (now - Date.parse(iso)) / 3_600_000;
}

export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return 'niciodată';
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 45) return 'acum câteva secunde';
  const m = Math.round(s / 60);
  if (m < 60) return `acum ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `acum ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'acum 1 zi' : `acum ${d} zile`;
}

export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));

export const fmtHour = (ms: number) =>
  new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(ms));

/** Cheia unei zile (YYYY-MM-DD), după ora României. */
export const dateKey = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: TZ });

/** „12 dec.” dintr-o cheie YYYY-MM-DD. */
export const fmtDayShort = (key: string) =>
  new Intl.DateTimeFormat('ro-RO', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${key}T12:00:00Z`));