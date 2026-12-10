/**
 * src/modules/dashboard/actions.ts
 * Acțiuni pe server (formulare și butoane din panouri). Fiecare acțiune verifică din nou
 * cine e utilizatorul și dacă are voie, indiferent ce trimite browserul.
 */
'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAppUser, requireSuperAdmin } from '@/lib/session';
import { generateDeviceKey } from '@/lib/device-keys';

export type FormState = { ok: boolean; error?: string; message?: string; apiKey?: string; serial?: string };

function refresh() {
  revalidatePath('/cont', 'layout');
  revalidatePath('/admin', 'layout');
}

/** Întoarce automatul doar dacă utilizatorul are acces la el. */
async function accessibleDevice(deviceId: string) {
  const user = await requireAppUser();
  const device = await db.device.findUnique({ where: { id: deviceId }, select: { id: true, organizationId: true } });
  if (!device) throw new Error('Automatul nu există.');
  if (user.role !== 'SUPER_ADMIN' && device.organizationId !== user.organizationId) {
    throw new Error('Nu ai acces la acest automat.');
  }
  return { user, device };
}

const text = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max);

/* ---------- Fermier / angajat / admin ---------- */

export async function markCleaned(deviceId: string) {
  await accessibleDevice(deviceId);
  await db.device.update({ where: { id: deviceId }, data: { lastCleaningAt: new Date() } });
  await db.device.updateMany({ where: { id: deviceId, status: 'MAINTENANCE' }, data: { status: 'ONLINE' } });
  refresh();
}

export async function resolveAlert(alertId: string) {
  const user = await requireAppUser();
  const alert = await db.deviceAlert.findUnique({
    where: { id: alertId },
    select: { id: true, device: { select: { organizationId: true } } },
  });
  if (!alert) throw new Error('Alerta nu există.');
  if (user.role !== 'SUPER_ADMIN' && alert.device.organizationId !== user.organizationId) {
    throw new Error('Nu ai acces la această alertă.');
  }
  await db.deviceAlert.update({ where: { id: alertId }, data: { isResolved: true, resolvedAt: new Date() } });
  refresh();
}

/** Setările unui automat: doar proprietarul fermei și administratorul. */
export async function updateDeviceSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const deviceId = text(formData.get('deviceId'), 60);
  const { user } = await accessibleDevice(deviceId);
  if (user.role === 'ORG_OPERATOR') return { ok: false, error: 'Doar proprietarul poate modifica setările.' };

  const publicName = text(formData.get('publicName'), 80);
  if (publicName.length < 2) return { ok: false, error: 'Numele automatului este obligatoriu.' };

  const priceRaw = text(formData.get('milkPricePerLiter'), 12).replace(',', '.');
  let price: number | null = null;
  if (priceRaw !== '') {
    price = Number(priceRaw);
    if (!Number.isFinite(price) || price < 0 || price > 1000) return { ok: false, error: 'Prețul pe litru nu este valid.' };
  }

  await db.device.update({
    where: { id: deviceId },
    data: {
      publicName,
      city: text(formData.get('city'), 60) || null,
      address: text(formData.get('address'), 120) || null,
      milkPricePerLiter: price,
      isPublicOnMap: formData.get('isPublicOnMap') === 'on',
    },
  });
  refresh();
  return { ok: true, message: 'Setările au fost salvate.' };
}

/** Pasul de configurare al fermierului nou. */
export async function createOrganization(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAppUser();
  if (user.role !== 'ORG_OWNER') return { ok: false, error: 'Doar un cont de fermier poate crea o fermă.' };
  if (user.organizationId) redirect('/cont');

  const name = text(formData.get('name'), 120);
  if (name.length < 2) return { ok: false, error: 'Numele fermei este obligatoriu.' };
  const cui = text(formData.get('cui'), 20).toUpperCase().replace(/\s+/g, '') || null;
  const address = text(formData.get('address'), 160) || null;

  try {
    const org = await db.organization.create({
      data: { name, cui, address, billingEmail: user.email, onboardingStep: 1 },
    });
    await db.user.update({ where: { id: user.id }, data: { organizationId: org.id } });
  } catch (e: unknown) {
    if ((e as { code?: string })?.code === 'P2002') return { ok: false, error: 'Există deja o firmă cu acest CUI.' };
    throw e;
  }
  redirect('/cont');
}

/* ---------- Doar SUPER_ADMIN ---------- */

export async function createDevice(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSuperAdmin();

  const serialNumber = text(formData.get('serialNumber'), 40).toUpperCase().replace(/\s+/g, '-');
  const publicName = text(formData.get('publicName'), 80);
  if (serialNumber.length < 3) return { ok: false, error: 'Numărul de serie este obligatoriu.' };
  if (publicName.length < 2) return { ok: false, error: 'Numele automatului este obligatoriu.' };

  const organizationId = text(formData.get('organizationId'), 60) || null;
  if (organizationId) {
    const org = await db.organization.findUnique({ where: { id: organizationId }, select: { id: true } });
    if (!org) return { ok: false, error: 'Ferma aleasă nu există.' };
  }

  const priceRaw = text(formData.get('milkPricePerLiter'), 12).replace(',', '.');
  const price = priceRaw === '' ? null : Number(priceRaw);
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1000)) return { ok: false, error: 'Prețul pe litru nu este valid.' };

  const { key, hash } = generateDeviceKey();
  try {
    await db.device.create({
      data: {
        serialNumber,
        apiKeyHash: hash,
        publicName,
        city: text(formData.get('city'), 60) || null,
        milkPricePerLiter: price,
        organizationId,
      },
    });
  } catch (e: unknown) {
    if ((e as { code?: string })?.code === 'P2002') return { ok: false, error: 'Există deja un automat cu acest număr de serie.' };
    throw e;
  }
  refresh();
  return { ok: true, message: 'Automatul a fost creat.', apiKey: key, serial: serialNumber };
}

export async function assignDevice(deviceId: string, formData: FormData) {
  await requireSuperAdmin();
  const organizationId = text(formData.get('organizationId'), 60) || null;
  await db.device.update({ where: { id: deviceId }, data: { organizationId } });
  refresh();
}

export async function rotateDeviceKey(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSuperAdmin();
  const deviceId = text(formData.get('deviceId'), 60);
  const device = await db.device.findUnique({ where: { id: deviceId }, select: { serialNumber: true } });
  if (!device) return { ok: false, error: 'Automatul nu există.' };
  const { key, hash } = generateDeviceKey();
  await db.device.update({ where: { id: deviceId }, data: { apiKeyHash: hash } });
  return { ok: true, message: 'Cheia veche nu mai funcționează.', apiKey: key, serial: device.serialNumber };
}

export async function approveUser(userId: string) {
  const admin = await requireSuperAdmin();
  const target = await db.user.findUnique({ where: { id: userId }, select: { approvalStatus: true, requestedRole: true } });
  if (!target || target.approvalStatus !== 'PENDING') return;
  await db.user.update({
    where: { id: userId },
    data: { approvalStatus: 'APPROVED', role: target.requestedRole ?? 'SUPER_ADMIN', approvedById: admin.id, approvedAt: new Date() },
  });
  refresh();
}

export async function rejectUser(userId: string) {
  const admin = await requireSuperAdmin();
  await db.user.updateMany({
    where: { id: userId, approvalStatus: 'PENDING' },
    data: { approvalStatus: 'REJECTED', approvedById: admin.id, approvedAt: new Date() },
  });
  refresh();
}