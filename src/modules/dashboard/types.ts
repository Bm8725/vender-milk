/**
 * src/modules/dashboard/types.ts
 * Tipuri pentru panourile de control. Datele ajung în componente ca obiecte simple
 * (date ca text ISO, sume ca numere), fără obiecte Prisma.
 */
export type DeviceStatus = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'OUT_OF_STOCK' | 'ALERT';
export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type UserRole = 'SUPER_ADMIN' | 'ORG_OWNER' | 'ORG_OPERATOR';

export type Scope = { organizationId: string } | { all: true };

export type DeviceView = {
  id: string;
  serialNumber: string;
  publicName: string;
  city: string | null;
  address: string | null;
  /** Starea „efectivă”: dacă automatul nu a dat semn de viață recent, e OFFLINE. */
  status: DeviceStatus;
  currentTempC: number | null;
  currentLevelL: number | null;
  tankCapacityL: number;
  doorOpen: boolean;
  lastCleaningAt: string | null;
  lastHeartbeatAt: string | null;
  firmwareVersion: string;
  milkPricePerLiter: number | null;
  isPublicOnMap: boolean;
  organizationId: string | null;
  organizationName: string | null;
};

export type AlertView = {
  id: string;
  severity: AlertSeverity;
  code: string;
  message: string;
  isResolved: boolean;
  createdAt: string;
  resolvedAt: string | null;
  deviceId: string;
  deviceName: string;
};

export type TelemetryPoint = { t: number; temp: number; level: number };

export type SalesSummary = {
  days: number;
  totalLiters: number;
  totalRevenue: number;
  count: number;
  byDay: { date: string; liters: number; revenue: number }[];
  byPayment: { method: string; liters: number; revenue: number; count: number }[];
  byDevice: { deviceId: string; name: string; liters: number; revenue: number }[];
};

export type OrgOverview = {
  devices: DeviceView[];
  alerts: AlertView[];
  sales: SalesSummary | null;
};

export type AdminStats = {
  organizations: number;
  devices: { total: number; byStatus: Record<DeviceStatus, number> };
  openAlerts: number;
  criticalAlerts: number;
  pendingApprovals: number;
  newRfqs: number;
  sales30: { liters: number; revenue: number; count: number };
};

export type PendingUser = {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
  approvalStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
};

export type OrganizationRow = {
  id: string;
  name: string;
  cui: string | null;
  billingEmail: string | null;
  createdAt: string;
  deviceCount: number;
  userCount: number;
  owners: { email: string; fullName: string | null }[];
};