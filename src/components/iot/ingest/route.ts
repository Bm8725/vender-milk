/**
 * src/app/api/iot/ingest/route.ts
 * Primește datele de la automate (firmware vmlk 1.13.x).
 *
 *   POST /api/iot/ingest
 *   Authorization: Bearer <cheia API a automatului>
 *   Content-Type: application/json
 *   {
 *     "tempC": 3.8, "levelL": 142, "doorOpen": false,
 *     "voltage": 12.1, "rssi": -67, "firmware": "1.13.2", "cleaned": false,
 *     "sales": [ { "liters": 2, "amount": 11, "method": "CARD_POS" } ]
 *   }
 */
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashDeviceKey } from '@/lib/device-keys';

const TEMP_WARN = 6; // °C
const TEMP_CRITICAL = 8; // °C
const METHODS = ['CASH', 'CARD_POS', 'VOUCHER'];

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function POST(req: Request) {
  const header = req.headers.get('authorization') ?? '';
  const key = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!key) return NextResponse.json({ error: 'Lipsește cheia API.' }, { status: 401 });

  const device = await db.device.findUnique({ where: { apiKeyHash: hashDeviceKey(key) } });
  if (!device) return NextResponse.json({ error: 'Cheie API invalidă.' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalid.' }, { status: 400 });
  }

  const tempC = num(body.tempC);
  const levelL = num(body.levelL);
  if (tempC === null || levelL === null) {
    return NextResponse.json({ error: 'tempC și levelL sunt obligatorii (numere).' }, { status: 400 });
  }
  const doorOpen = body.doorOpen === true;
  const voltage = num(body.voltage);
  const rssi = num(body.rssi);
  const now = new Date();

  // 1) Jurnal de telemetrie
  await db.telemetryLog.create({
    data: { deviceId: device.id, tempC, levelL, voltage, rssi: rssi === null ? null : Math.round(rssi), rawPayload: body as object },
  });

  // 2) Vânzări raportate
  if (Array.isArray(body.sales) && body.sales.length > 0) {
    const sales = (body.sales as Record<string, unknown>[])
      .slice(0, 200)
      .map((s) => ({
        deviceId: device.id,
        litersDispensed: num(s.liters) ?? 0,
        amountPaid: num(s.amount) ?? 0,
        paymentMethod: METHODS.includes(String(s.method)) ? String(s.method) : 'CASH',
        soldAt: typeof s.at === 'string' && !Number.isNaN(Date.parse(s.at)) ? new Date(s.at) : now,
      }))
      .filter((s) => s.litersDispensed > 0);
    if (sales.length > 0) await db.saleLog.createMany({ data: sales });
  }

  // 3) Alerte: se creează când apare problema și se închid singure când dispare
  const wanted: { code: string; severity: 'INFO' | 'WARNING' | 'CRITICAL'; message: string }[] = [];
  if (tempC > TEMP_CRITICAL) wanted.push({ code: 'TEMP_HIGH', severity: 'CRITICAL', message: `Temperatura în tanc este ${tempC.toFixed(1)} °C.` });
  else if (tempC > TEMP_WARN) wanted.push({ code: 'TEMP_HIGH', severity: 'WARNING', message: `Temperatura în tanc a urcat la ${tempC.toFixed(1)} °C.` });
  if (doorOpen && device.doorOpen) wanted.push({ code: 'DOOR_OPEN_LONG', severity: 'WARNING', message: 'Ușa automatului este deschisă de mai mult timp.' });
  if (levelL <= device.tankCapacityL * 0.1) {
    wanted.push({ code: 'LOW_STOCK', severity: levelL <= device.tankCapacityL * 0.02 ? 'WARNING' : 'INFO', message: `Au mai rămas ${Math.round(levelL)} L în tanc.` });
  }

  const open = await db.deviceAlert.findMany({ where: { deviceId: device.id, isResolved: false } });
  for (const w of wanted) {
    const existing = open.find((o: { code: string }) => o.code === w.code);
    if (!existing) await db.deviceAlert.create({ data: { deviceId: device.id, ...w } });
  }
  const stillActive = new Set(wanted.map((w) => w.code));
  const toClose = open.filter((o: { code: string }) => !stillActive.has(o.code)).map((o: { id: string }) => o.id);
  if (toClose.length > 0) {
    await db.deviceAlert.updateMany({ where: { id: { in: toClose } }, data: { isResolved: true, resolvedAt: now } });
  }

  // 4) Starea curentă a automatului
  const critical = wanted.some((w) => w.severity === 'CRITICAL');
  const empty = levelL <= device.tankCapacityL * 0.02;
  const status = device.status === 'MAINTENANCE' ? 'MAINTENANCE' : critical ? 'ALERT' : empty ? 'OUT_OF_STOCK' : 'ONLINE';

  await db.device.update({
    where: { id: device.id },
    data: {
      currentTempC: tempC,
      currentLevelL: levelL,
      doorOpen,
      status,
      lastHeartbeatAt: now,
      ...(typeof body.firmware === 'string' && body.firmware ? { firmwareVersion: body.firmware.slice(0, 20) } : {}),
      ...(body.cleaned === true ? { lastCleaningAt: now } : {}),
    },
  });

  return NextResponse.json({ ok: true, serverTime: now.toISOString() });
}