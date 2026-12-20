/**
 * src/lib/proforma.ts
 * Funcții comune pentru luna de raportare și numărul proformei.
 */
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export const currentMonth = () => new Date().toISOString().slice(0, 7);

/** "2026-12" -> limitele lunii (UTC), luna anterioară/următoare și eticheta în română. */
export function parseMonth(v?: string) {
  const key = v && MONTH_RE.test(v) ? v : currentMonth();
  const [y, m] = key.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return {
    key,
    start,
    end,
    prev: new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7),
    next: end.toISOString().slice(0, 7),
    label: start.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  };
}

/** Număr determinist: o singură proformă pe firmă și lună. Ex: PRF-2026-12-A1B2C3 */
export const proformaNumber = (month: string, orgId: string) =>
  `PRF-${month}-${orgId.replace(/-/g, '').slice(0, 6).toUpperCase()}`;