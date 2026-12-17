'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashClaim, newClaimCode } from '@/lib/device-auth';

const CLAIM_DAYS = 30;

async function requireAdmin() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return false;
  const u = await db.user.findUnique({ where: { email: session.user.email }, select: { role: true } });
  return u?.role === 'SUPER_ADMIN';
}

function refresh(id: string) {
  revalidatePath(`/cont/automate/${id}`);
  revalidatePath(`/admin/automate/${id}`);
  revalidatePath('/admin/automate');
  revalidatePath('/retea');
}

export type ClaimResult =
  | { ok: true; claimCode: string; expiresAt: string }
  | { ok: false; error: string };

/** Cod nou de activare. Cheia veche rămâne valabilă până când placa face provisionarea din nou. */
export async function regenerateClaimCode(deviceId: string): Promise<ClaimResult> {
  if (!(await requireAdmin())) return { ok: false, error: 'Acces interzis.' };
  if (typeof deviceId !== 'string' || !deviceId) return { ok: false, error: 'Automat invalid.' };

  const claimCode = newClaimCode();
  const expiresAt = new Date(Date.now() + CLAIM_DAYS * 86_400_000);
  try {
    await db.device.update({
      where: { id: deviceId },
      data: { claimCodeHash: hashClaim(claimCode), claimExpiresAt: expiresAt, provisionedAt: null },
    });
  } catch {
    return { ok: false, error: 'Nu am putut genera codul.' };
  }
  refresh(deviceId);
  return { ok: true, claimCode, expiresAt: expiresAt.toISOString() };
}

export type SimpleResult = { ok: true } | { ok: false; error: string };

/** Poziția raportată de modul devine poziția automatului (cea de pe harta publică). */
export async function applyReportedPosition(deviceId: string): Promise<SimpleResult> {
  if (!(await requireAdmin())) return { ok: false, error: 'Acces interzis.' };
  const d = await db.device.findUnique({
    where: { id: deviceId },
    select: { gnssLat: true, gnssLng: true },
  });
  if (!d || d.gnssLat == null || d.gnssLng == null) return { ok: false, error: 'Modulul nu a raportat încă o poziție.' };

  await db.device.update({
    where: { id: deviceId },
    data: { latitude: d.gnssLat, longitude: d.gnssLng, locationSource: 'GNSS' },
  });
  refresh(deviceId);
  return { ok: true };
}