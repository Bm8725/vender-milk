/**
 * src/modules/dashboard/queries.ts
 * Citiri din baza de date pentru panouri. Fiecare funcție primește un `Scope`:
 * { organizationId } pentru fermă, { all: true } doar pentru SUPER_ADMIN.
 */
import { db } from '@/lib/db';
import { dateKey } from '@/lib/format';
import type {
  AdminStats, AlertSeverity, AlertView, DeviceStatus, DeviceView, OrganizationRow, OrgOverview,
  PendingUser, SalesSummary, Scope, TelemetryPoint,
} from './types';

/** După cât timp fără semnal un automat e considerat OFFLINE. */
const STALE_MS = 10 * 60 * 1000;

export function effectiveStatus(status: DeviceStatus, lastHeartbeat: Date | null): DeviceStatus {
  if (status === 'MAINTENANCE') return status;
  if (!lastHeartbeat || Date.now() - lastHeartbeat.getTime() > STALE_MS) return 'OFFLINE';
  return status;
}

export const deviceWhere = (scope: Scope) => ('all' in scope ? {} : { organizationId: scope.organizationId });

type DeviceRow = {
  id: string;
  serialNumber: string;
  publicName: string;
  city: string | null;
  address: string | null;
  status: DeviceStatus;
  currentTempC: number | null;
  currentLevelL: number | null;
  tankCapacityL: number;
  doorOpen: boolean;
  lastCleaningAt: Date | null;
  lastHeartbeatAt: Date | null;
  firmwareVersion: string;
  milkPricePerLiter: unknown;
  isPublicOnMap: boolean;
  organizationId: string | null;
  organization?: { name: string } | null;
};

function toDeviceView(d: DeviceRow): DeviceView {
  return {
    id: d.id,
    serialNumber: d.serialNumber,
    publicName: d.publicName,
    city: d.city,
    address: d.address,
    status: effectiveStatus(d.status, d.lastHeartbeatAt),
    currentTempC: d.currentTempC,
    currentLevelL: d.currentLevelL,
    tankCapacityL: d.tankCapacityL,
    doorOpen: d.doorOpen,
    lastCleaningAt: d.lastCleaningAt ? d.lastCleaningAt.toISOString() : null,
    lastHeartbeatAt: d.lastHeartbeatAt ? d.lastHeartbeatAt.toISOString() : null,
    firmwareVersion: d.firmwareVersion,
    milkPricePerLiter: d.milkPricePerLiter == null ? null : Number(d.milkPricePerLiter),
    isPublicOnMap: d.isPublicOnMap,
    organizationId: d.organizationId,
    organizationName: d.organization?.name ?? null,
  };
}

export async function getDevices(scope: Scope): Promise<DeviceView[]> {
  const rows = await db.device.findMany({
    where: deviceWhere(scope),
    include: { organization: { select: { name: true } } },
    orderBy: { publicName: 'asc' },
  });
  return rows.map(toDeviceView);
}

export async function getDevice(scope: Scope, id: string): Promise<DeviceView | null> {
  const row = await db.device.findFirst({
    where: { id, ...deviceWhere(scope) },
    include: { organization: { select: { name: true } } },
  });
  return row ? toDeviceView(row) : null;
}

type AlertRow = {
  id: string;
  severity: AlertSeverity;
  code: string;
  message: string;
  isResolved: boolean;
  createdAt: Date;
  resolvedAt: Date | null;
  deviceId: string;
  device?: { publicName: string } | null;
};

export async function getAlerts(
  scope: Scope,
  opts: { onlyOpen?: boolean; deviceId?: string; limit?: number } = {}
): Promise<AlertView[]> {
  const { onlyOpen = true, deviceId, limit = 30 } = opts;
  const rows = await db.deviceAlert.findMany({
    where: {
      ...(onlyOpen ? { isResolved: false } : {}),
      ...(deviceId ? { deviceId } : {}),
      device: deviceWhere(scope),
    },
    include: { device: { select: { publicName: true } } },
    orderBy: [{ isResolved: 'asc' }, { severity: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  });
  return rows.map((a: AlertRow) => ({
    id: a.id,
    severity: a.severity,
    code: a.code,
    message: a.message,
    isResolved: a.isResolved,
    createdAt: a.createdAt.toISOString(),
    resolvedAt: a.resolvedAt ? a.resolvedAt.toISOString() : null,
    deviceId: a.deviceId,
    deviceName: a.device?.publicName ?? '—',
  }));
}

function downsample(points: TelemetryPoint[], max: number): TelemetryPoint[] {
  if (points.length <= max) return points;
  const size = points.length / max;
  const out: TelemetryPoint[] = [];
  for (let i = 0; i < max; i++) {
    const slice = points.slice(Math.floor(i * size), Math.floor((i + 1) * size));
    if (slice.length === 0) continue;
    const avg = (k: 'temp' | 'level') => slice.reduce((s, p) => s + p[k], 0) / slice.length;
    out.push({ t: slice[Math.floor(slice.length / 2)].t, temp: avg('temp'), level: avg('level') });
  }
  return out;
}

/** Telemetria unui automat (verifică întâi accesul cu getDevice). */
export async function getTelemetry(deviceId: string, hours = 24): Promise<TelemetryPoint[]> {
  const since = new Date(Date.now() - hours * 3_600_000);
  const rows = await db.telemetryLog.findMany({
    where: { deviceId, recordedAt: { gte: since } },
    select: { tempC: true, levelL: true, recordedAt: true },
    orderBy: { recordedAt: 'asc' },
    take: 5000,
  });
  return downsample(
    rows.map((r: { tempC: number; levelL: number; recordedAt: Date }) => ({ t: r.recordedAt.getTime(), temp: r.tempC, level: r.levelL })),
    96
  );
}

type SaleRow = {
  deviceId: string;
  litersDispensed: number;
  amountPaid: unknown;
  paymentMethod: string;
  soldAt: Date;
  device?: { publicName: string } | null;
};

export async function getSales(scope: Scope, days: number, deviceId?: string): Promise<SalesSummary> {
  const since = new Date(Date.now() - days * 86_400_000);
  const rows = await db.saleLog.findMany({
    where: { soldAt: { gte: since }, ...(deviceId ? { deviceId } : {}), device: deviceWhere(scope) },
    select: {
      deviceId: true, litersDispensed: true, amountPaid: true, paymentMethod: true, soldAt: true,
      device: { select: { publicName: true } },
    },
    take: 50000,
  });

  const dayMap = new Map<string, { liters: number; revenue: number }>();
  for (let i = days - 1; i >= 0; i--) dayMap.set(dateKey(new Date(Date.now() - i * 86_400_000)), { liters: 0, revenue: 0 });

  const payMap = new Map<string, { liters: number; revenue: number; count: number }>();
  const devMap = new Map<string, { name: string; liters: number; revenue: number }>();
  let totalLiters = 0;
  let totalRevenue = 0;

  for (const r of rows as SaleRow[]) {
    const liters = r.litersDispensed;
    const revenue = Number(r.amountPaid);
    totalLiters += liters;
    totalRevenue += revenue;

    const d = dayMap.get(dateKey(r.soldAt));
    if (d) { d.liters += liters; d.revenue += revenue; }

    const p = payMap.get(r.paymentMethod) ?? { liters: 0, revenue: 0, count: 0 };
    p.liters += liters; p.revenue += revenue; p.count += 1;
    payMap.set(r.paymentMethod, p);

    const v = devMap.get(r.deviceId) ?? { name: r.device?.publicName ?? '—', liters: 0, revenue: 0 };
    v.liters += liters; v.revenue += revenue;
    devMap.set(r.deviceId, v);
  }

  return {
    days,
    totalLiters,
    totalRevenue,
    count: rows.length,
    byDay: Array.from(dayMap, ([date, v]) => ({ date, ...v })),
    byPayment: Array.from(payMap, ([method, v]) => ({ method, ...v })).sort((a, b) => b.revenue - a.revenue),
    byDevice: Array.from(devMap, ([id, v]) => ({ deviceId: id, ...v })).sort((a, b) => b.revenue - a.revenue),
  };
}

export async function getOrgOverview(scope: Scope, withMoney: boolean): Promise<OrgOverview> {
  const [devices, alerts, sales] = await Promise.all([
    getDevices(scope),
    getAlerts(scope, { limit: 8 }),
    withMoney ? getSales(scope, 14) : Promise.resolve(null),
  ]);
  return { devices, alerts, sales };
}

/* ---------------- Administrare ---------------- */

export async function getAdminStats(): Promise<AdminStats> {
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [organizations, devices, openAlerts, criticalAlerts, pendingApprovals, newRfqs, sales] = await Promise.all([
    db.organization.count(),
    db.device.findMany({ select: { status: true, lastHeartbeatAt: true } }),
    db.deviceAlert.count({ where: { isResolved: false } }),
    db.deviceAlert.count({ where: { isResolved: false, severity: 'CRITICAL' } }),
    db.user.count({ where: { approvalStatus: 'PENDING' } }),
    db.rfq.count({ where: { status: 'NEW' } }),
    db.saleLog.aggregate({
      where: { soldAt: { gte: since30 } },
      _sum: { litersDispensed: true, amountPaid: true },
      _count: { _all: true },
    }),
  ]);

  const byStatus: Record<DeviceStatus, number> = { ONLINE: 0, OFFLINE: 0, MAINTENANCE: 0, OUT_OF_STOCK: 0, ALERT: 0 };
  for (const d of devices as { status: DeviceStatus; lastHeartbeatAt: Date | null }[]) {
    byStatus[effectiveStatus(d.status, d.lastHeartbeatAt)] += 1;
  }

  return {
    organizations,
    devices: { total: devices.length, byStatus },
    openAlerts,
    criticalAlerts,
    pendingApprovals,
    newRfqs,
    sales30: {
      liters: Number(sales._sum.litersDispensed ?? 0),
      revenue: Number(sales._sum.amountPaid ?? 0),
      count: Number(sales._count._all ?? 0),
    },
  };
}

type UserRow = { id: string; email: string; fullName: string | null; createdAt: Date; approvalStatus: 'APPROVED' | 'PENDING' | 'REJECTED' };

export async function getApprovalRequests(): Promise<{ pending: PendingUser[]; decided: PendingUser[] }> {
  const rows = await db.user.findMany({
    where: { OR: [{ approvalStatus: 'PENDING' }, { requestedRole: 'SUPER_ADMIN' }] },
    select: { id: true, email: true, fullName: true, createdAt: true, approvalStatus: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  const map = (u: UserRow): PendingUser => ({
    id: u.id, email: u.email, fullName: u.fullName, createdAt: u.createdAt.toISOString(), approvalStatus: u.approvalStatus,
  });
  const all = (rows as UserRow[]).map(map);
  return { pending: all.filter((u) => u.approvalStatus === 'PENDING'), decided: all.filter((u) => u.approvalStatus !== 'PENDING') };
}

type OrgRow = {
  id: string;
  name: string;
  cui: string | null;
  billingEmail: string | null;
  createdAt: Date;
  _count?: { devices: number; users: number };
  users?: { email: string; fullName: string | null }[];
};

export async function getOrganizations(): Promise<OrganizationRow[]> {
  const rows = await db.organization.findMany({
    include: {
      _count: { select: { devices: true, users: true } },
      users: { where: { role: 'ORG_OWNER' }, select: { email: true, fullName: true }, take: 3 },
    },
    orderBy: { createdAt: 'desc' },
  });
  return (rows as OrgRow[]).map((o) => ({
    id: o.id,
    name: o.name,
    cui: o.cui,
    billingEmail: o.billingEmail,
    createdAt: o.createdAt.toISOString(),
    deviceCount: o._count?.devices ?? 0,
    userCount: o._count?.users ?? 0,
    owners: o.users ?? [],
  }));
}

export async function getOrganizationOptions(): Promise<{ id: string; name: string }[]> {
  return db.organization.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } });
}

/** Numărătorile din meniul lateral. */
export async function getNavCounts(scope: Scope | null) {
  if (scope === null) {
    const [pendingApprovals, openAlerts] = await Promise.all([
      db.user.count({ where: { approvalStatus: 'PENDING' } }),
      db.deviceAlert.count({ where: { isResolved: false } }),
    ]);
    return { pendingApprovals, openAlerts };
  }
  const openAlerts = await db.deviceAlert.count({ where: { isResolved: false, device: deviceWhere(scope) } });
  return { pendingApprovals: 0, openAlerts };
}