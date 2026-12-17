'use server';

import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { normalize, validateDevice, type DeviceInput, type Errors } from '@/lib/device-validation';

export type CreateResult =
  | { ok: true; id: string; serialNumber: string; claimCode: string; expiresAt: string }
  | { ok: false; error: string; errors?: Errors };

const KEYS: (keyof DeviceInput)[] = [
  'serialNumber', 'publicName', 'firmwareVersion', 'vivaTerminalId', 'organizationId',
  'tankCapacityL', 'milkPricePerLiter', 'city', 'address', 'latitude', 'longitude',
];

export async function createDevice(raw: unknown): Promise<CreateResult> {
  // 1) Acces: acțiunile de server sunt endpoint-uri publice
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return { ok: false, error: 'Sesiune expirată. Autentifică-te din nou.' };
  const admin = await db.user.findUnique({ where: { email: session.user.email }, select: { role: true } });
  if (!admin || admin.role !== 'SUPER_ADMIN') return { ok: false, error: 'Acces interzis.' };

  // 2) Intrare: nu avem încredere în forma datelor primite
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Date invalide.' };
  const src = raw as Record<string, unknown>;
  const input = { isPublicOnMap: src.isPublicOnMap === true } as DeviceInput;
  for (const k of KEYS) {
    const v = src[k];
    (input as Record<string, unknown>)[k] = typeof v === 'string' ? v.slice(0, 300) : '';
  }

  const errors = validateDevice(input);
  if (Object.keys(errors).length > 0) return { ok: false, error: 'Verifică câmpurile marcate.', errors };

  const n = normalize(input);

  // 3) Ferma trebuie să existe
  if (n.organizationId) {
    const org = await db.organization.findUnique({ where: { id: n.organizationId }, select: { id: true } });
    if (!org) return { ok: false, error: 'Ferma aleasă nu există.', errors: { organizationId: 'Alege o fermă validă.' } };
  }

  // 4) Cheia API inițială (se va înlocui la provisionare) + Codul de activare (claimCode)
  const apiKey = `vmlk_${crypto.randomBytes(24).toString('hex')}`;
  const apiKeyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

  const claimCode = `CLM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const claimCodeHash = crypto.createHash('sha256').update(claimCode).digest('hex');
  const claimExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // expiră în 7 zile

  try {
    const device = await db.device.create({
      data: {
        serialNumber: n.serialNumber,
        apiKeyHash,
        claimCodeHash,
        claimExpiresAt,
        firmwareVersion: n.firmwareVersion,
        publicName: n.publicName,
        organizationId: n.organizationId,
        city: n.city,
        address: n.address,
        tankCapacityL: n.tankCapacityL as number,
        milkPricePerLiter: n.milkPricePerLiter,
        latitude: n.latitude,
        longitude: n.longitude,
        isPublicOnMap: n.isPublicOnMap,
        vivaTerminalId: n.vivaTerminalId,
        status: 'OFFLINE',
      },
      select: { id: true },
    });

    revalidatePath('/admin');
    revalidatePath('/admin/automate');
    revalidatePath('/retea');
    return {
      ok: true,
      id: device.id,
      serialNumber: n.serialNumber,
      claimCode,
      expiresAt: claimExpiresAt.toISOString(),
    };
  } catch (e) {
    const err = e as { code?: string; meta?: { target?: string[] | string } } | null;
    if (err?.code === 'P2002') {
      const target = String(err.meta?.target ?? '');
      if (target.includes('vivaTerminalId')) {
        return { ok: false, error: 'Terminalul Viva e deja folosit.', errors: { vivaTerminalId: 'Acest terminal este alocat altui automat.' } };
      }
      return { ok: false, error: 'Seria există deja.', errors: { serialNumber: 'Există deja un automat cu această serie.' } };
    }
    return { ok: false, error: 'Nu am putut crea automatul. Încearcă din nou.' };
  }
}
