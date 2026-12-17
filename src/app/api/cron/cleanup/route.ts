import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const DAY = 86_400_000;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const now = Date.now();
  const [telemetry, alerts, claims] = await Promise.all([
    // Telemetrie detaliată: 30 de zile
    db.telemetryLog.deleteMany({ where: { recordedAt: { lt: new Date(now - 30 * DAY) } } }),
    // Alerte rezolvate: 180 de zile
    db.deviceAlert.deleteMany({ where: { isResolved: true, resolvedAt: { lt: new Date(now - 180 * DAY) } } }),
    // Coduri de activare expirate
    db.device.updateMany({
      where: { claimExpiresAt: { lt: new Date(now) }, claimCodeHash: { not: null } },
      data: { claimCodeHash: null, claimExpiresAt: null },
    }),
  ]);

  return NextResponse.json({ telemetry: telemetry.count, alerts: alerts.count, expiredClaims: claims.count });
}