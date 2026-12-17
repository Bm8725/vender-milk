// Validare comună (client + server). Nu are 'use server' / 'use client', e doar logică.

export type DeviceInput = {
  serialNumber: string;
  publicName: string;
  firmwareVersion: string;
  vivaTerminalId: string;
  organizationId: string;
  tankCapacityL: string;
  milkPricePerLiter: string;
  city: string;
  address: string;
  latitude: string;
  longitude: string;
  isPublicOnMap: boolean;
};

export type Errors = Partial<Record<keyof DeviceInput, string>>;

export const STEP_FIELDS: (keyof DeviceInput)[][] = [
  ['serialNumber', 'publicName', 'firmwareVersion', 'vivaTerminalId'],
  ['organizationId', 'tankCapacityL', 'milkPricePerLiter'],
  ['city', 'address', 'latitude', 'longitude'],
  [],
];

const SERIAL_RE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;
const FW_RE = /^\d{1,3}\.\d{1,3}\.\d{1,3}([-+.][A-Za-z0-9.]{1,16})?$/;
const VIVA_RE = /^[A-Za-z0-9_-]{3,40}$/;

/** "5,50" -> 5.5 ; "" -> null ; text invalid -> NaN */
export function toNum(raw: string): number | null {
  const s = (raw ?? '').trim().replace(',', '.');
  if (s === '') return null;
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN;
}

export function normalize(i: DeviceInput) {
  return {
    serialNumber: i.serialNumber.trim().toUpperCase(),
    publicName: i.publicName.trim(),
    firmwareVersion: i.firmwareVersion.trim() || '1.13.0',
    vivaTerminalId: i.vivaTerminalId.trim() || null,
    organizationId: i.organizationId.trim() || null,
    tankCapacityL: toNum(i.tankCapacityL),
    milkPricePerLiter: toNum(i.milkPricePerLiter),
    city: i.city.trim() || null,
    address: i.address.trim() || null,
    latitude: toNum(i.latitude),
    longitude: toNum(i.longitude),
    isPublicOnMap: Boolean(i.isPublicOnMap),
  };
}

export function validateDevice(input: DeviceInput): Errors {
  const e: Errors = {};
  const n = normalize(input);

  if (!n.serialNumber) e.serialNumber = 'Completează seria automatului.';
  else if (!SERIAL_RE.test(n.serialNumber)) e.serialNumber = 'Doar litere mari, cifre și cratimă (4–32 caractere).';

  if (n.publicName.length < 3) e.publicName = 'Numele trebuie să aibă cel puțin 3 caractere.';
  else if (n.publicName.length > 80) e.publicName = 'Maximum 80 de caractere.';

  if (!FW_RE.test(n.firmwareVersion)) e.firmwareVersion = 'Format invalid. Exemplu: 1.13.0';

  if (n.vivaTerminalId && !VIVA_RE.test(n.vivaTerminalId)) e.vivaTerminalId = 'Doar litere, cifre, „-” și „_” (3–40 caractere).';

  const cap = n.tankCapacityL;
  if (cap === null) e.tankCapacityL = 'Completează capacitatea tancului.';
  else if (!Number.isFinite(cap) || cap < 10 || cap > 10000) e.tankCapacityL = 'Între 10 și 10.000 de litri.';

  const price = n.milkPricePerLiter;
  if (price !== null && (!Number.isFinite(price) || price <= 0 || price > 100)) e.milkPricePerLiter = 'Între 0,01 și 100 RON.';

  if (n.city && n.city.length > 80) e.city = 'Maximum 80 de caractere.';
  if (n.address && n.address.length > 200) e.address = 'Maximum 200 de caractere.';

  const { latitude: lat, longitude: lng } = n;
  if (lat !== null && (!Number.isFinite(lat) || Math.abs(lat) > 90)) e.latitude = 'Între -90 și 90.';
  if (lng !== null && (!Number.isFinite(lng) || Math.abs(lng) > 180)) e.longitude = 'Între -180 și 180.';
  if ((lat === null) !== (lng === null)) {
    if (lat === null) e.latitude = 'Completează și latitudinea.';
    else e.longitude = 'Completează și longitudinea.';
  }

  return e;
}