/**
 * src/lib/device-keys.ts
 * Cheile API ale automatelor. În baza de date se salvează doar hash-ul (SHA-256);
 * cheia în clar se arată o singură dată, la creare.
 */
import { createHash, randomBytes } from 'node:crypto';

export function hashDeviceKey(key: string) {
  return createHash('sha256').update(key).digest('hex');
}

export function generateDeviceKey() {
  const key = `vmlk_${randomBytes(24).toString('hex')}`;
  return { key, hash: hashDeviceKey(key) };
}