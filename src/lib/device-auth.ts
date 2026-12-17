import crypto from 'crypto';

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

// Fără caractere ușor de confundat (0/O, 1/I/L)
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function newClaimCode() {
  const part = () => Array.from({ length: 4 }, () => ALPHA[crypto.randomInt(ALPHA.length)]).join('');
  return `ACT-${part()}-${part()}`;
}

export const normClaim = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const hashClaim = (s: string) => sha256(normClaim(s));

export const newApiKey = () => `vmlk_${crypto.randomBytes(24).toString('hex')}`;
export const API_KEY_RE = /^vmlk_[a-f0-9]{48}$/;

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

// Limită simplă în memorie. Pe serverless e per instanță, deci e doar o protecție de bază.
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length <= max;
}