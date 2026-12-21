/**
 * src/app/(cont)/cont/page.tsx
 * Panoul fermei – dark mode + profil (nume, email, avatar) + service/revizii + facturi aparate.
 */
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAppUser } from '@/lib/session';
import LogoutButton from './LogoutButton';
import Logo from '@/components/layout/Logo';
import DevicesMap from '@/components/dashboard/DevicesMap';
import AutoRefresh from '@/components/dashboard/AutoRefresh';
import { BarChart, TankGauge } from '@/components/dashboard/charts';
import { DIcon, type DIconName } from '@/components/dashboard/icons';
import ThemeToggle from '@/components/dashboard/ThemeToggle';
import NotificationSound from '@/components/dashboard/NotificationSound';
import ConfirmDelete from './ConfirmDelete';
import AvatarUpload from '@/components/dashboard/AvatarUpload';
const TZ = 'Europe/Bucharest';
const OFFLINE_AFTER_MIN = 15;
const CLEAN_WARN_H = 24;
const TEMP_WARN = 6;
const SERVICE_SOON_DAYS = 30;
const SERVICE_PREVIEW = 15;

/* ---------- Tipuri service ---------- */
const SERVICE_KINDS = ['SERVICE', 'REVISION', 'REPAIR', 'PART_REPLACEMENT', 'OTHER'] as const;
type ServiceKind = (typeof SERVICE_KINDS)[number];

const KIND_LABEL: Record<ServiceKind, string> = {
  SERVICE: 'Service',
  REVISION: 'Revizie',
  REPAIR: 'Reparație',
  PART_REPLACEMENT: 'Piesă înlocuită',
  OTHER: 'Altele',
};
const KIND_CLS: Record<ServiceKind, string> = {
  SERVICE: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-950 dark:text-blue-300',
  REVISION: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-950 dark:text-emerald-300',
  REPAIR: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-950 dark:text-red-300',
  PART_REPLACEMENT: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300',
  OTHER: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300',
};

/* ---------- Validări formulare ---------- */
function parseDay(v: FormDataEntryValue | null): Date | null {
  const s = String(v ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

/** Acceptă doar linkuri http(s). Gol = fără link. */
function parseUrl(v: FormDataEntryValue | null): { ok: true; url: string | null } | { ok: false } {
  const s = String(v ?? '').trim().slice(0, 500);
  if (!s) return { ok: true, url: null };
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false };
    return { ok: true, url: u.toString() };
  } catch {
    return { ok: false };
  }
}

function parseMoney(v: FormDataEntryValue | null): { ok: true; value: number | null } | { ok: false } {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!s) return { ok: true, value: null };
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return { ok: false };
  return { ok: true, value: Math.round(n * 100) / 100 };
}

const short = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? '').trim().slice(0, max) || null;

/* ---------- Acțiuni server ---------- */
async function currentMember() {
  const user = await requireAppUser();
  if (!user.organizationId) throw new Error('Contul nu este asociat unei ferme.');
  return { user, orgId: user.organizationId, isOwner: user.role === 'ORG_OWNER' };
}

async function updateProfile(fd: FormData) {
  'use server';
  const user = await requireAppUser();
  const fullName = String(fd.get('fullName') ?? '').trim().slice(0, 80);
  const avatarUrl = String(fd.get('avatarUrl') ?? '').trim().slice(0, 500) || null;
  if (fullName.length < 2) redirect('/cont?info=nume_lipsa');
  await db.user.update({ where: { id: user.id }, data: { fullName, avatarUrl } });
  revalidatePath('/cont');
  redirect('/cont?info=profil_salvat');
}

async function createFarm(fd: FormData) {
  'use server';
  const user = await requireAppUser();
  if (user.role !== 'ORG_OWNER' || user.organizationId) redirect('/cont');
  const name = String(fd.get('name') ?? '').trim().slice(0, 120);
  if (name.length < 2) redirect('/cont?info=nume_lipsa');
  const cui = String(fd.get('cui') ?? '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 20) || null;
  let created = false;
  try {
    const org = await db.organization.create({ data: { name, cui, billingEmail: user.email } });
    await db.user.update({ where: { id: user.id }, data: { organizationId: org.id } });
    created = true;
  } catch (e) {
    if ((e as { code?: string })?.code !== 'P2002') throw e;
  }
  revalidatePath('/cont');
  redirect(created ? '/cont' : '/cont?info=cui_duplicat');
}

async function markCleaned(deviceId: string) {
  'use server';
  const { orgId, user } = await currentMember();
  const device = await db.device.findFirst({ where: { id: deviceId, organizationId: orgId }, select: { id: true } });
  if (!device) throw new Error('Nu ai acces la acest automat.');
  const now = new Date();
  await db.device.update({ where: { id: deviceId }, data: { lastCleaningAt: now } });
  await db.device.updateMany({ where: { id: deviceId, status: 'MAINTENANCE' }, data: { status: 'ONLINE' } });

  // Consemnează și în istoric ca intervenție de tip Service
  await db.deviceServiceLog.create({
    data: {
      deviceId,
      kind: 'SERVICE',
      performedAt: now,
      description: 'Igienizare (marcată din panou)',
      performedBy: user.fullName || user.email,
      createdById: user.id,
    },
  });

  revalidatePath('/cont');
}

async function resolveAlert(alertId: string) {
  'use server';
  const { orgId } = await currentMember();
  const alert = await db.deviceAlert.findFirst({ where: { id: alertId, device: { organizationId: orgId } }, select: { id: true } });
  if (!alert) throw new Error('Nu ai acces la această alertă.');
  await db.deviceAlert.update({ where: { id: alertId }, data: { isResolved: true, resolvedAt: new Date() } });
  revalidatePath('/cont');
}

async function updateDevice(deviceId: string, fd: FormData) {
  'use server';
  const { orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate modifica setările.');
  const device = await db.device.findFirst({ where: { id: deviceId, organizationId: orgId }, select: { id: true } });
  if (!device) throw new Error('Nu ai acces la acest automat.');
  const publicName = String(fd.get('publicName') ?? '').trim().slice(0, 80);
  if (publicName.length < 2) redirect('/cont?info=nume_lipsa#automate');
  const priceRaw = String(fd.get('price') ?? '').trim().replace(',', '.');
  let price: number | null = null;
  if (priceRaw !== '') {
    price = Number(priceRaw);
    if (!Number.isFinite(price) || price < 0 || price > 1000) redirect('/cont?info=pret_invalid#automate');
  }
  await db.device.update({
    where: { id: deviceId },
    data: { publicName, city: String(fd.get('city') ?? '').trim().slice(0, 60) || null, milkPricePerLiter: price, isPublicOnMap: fd.get('isPublic') === 'on' },
  });
  revalidatePath('/cont');
  redirect('/cont?info=salvat#automate');
}

async function inviteOperator(fd: FormData) {
  'use server';
  const { orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate adăuga angajați.');
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) redirect('/cont?info=email_invalid#echipa');
  const existing = await db.user.findUnique({ where: { email }, select: { id: true, role: true, organizationId: true } });
  if (existing) {
    if (existing.organizationId === orgId) redirect('/cont?info=deja_in_echipa#echipa');
    const free = existing.role === 'ORG_OPERATOR' && !existing.organizationId;
    if (!free) redirect('/cont?info=email_ocupat#echipa');
    await db.user.update({ where: { id: existing.id }, data: { organizationId: orgId } });
  } else {
    await db.user.create({ data: { email, role: 'ORG_OPERATOR', organizationId: orgId } });
  }
  revalidatePath('/cont');
  redirect('/cont?info=invitat#echipa');
}

async function removeOperator(userId: string) {
  'use server';
  const { orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate scoate angajați.');
  const target = await db.user.findFirst({ where: { id: userId, organizationId: orgId, role: 'ORG_OPERATOR' }, select: { id: true } });
  if (!target) throw new Error('Angajatul nu există.');
  await db.user.update({ where: { id: userId }, data: { organizationId: null } });
  revalidatePath('/cont');
  redirect('/cont?info=scos#echipa');
}

/* --- Service și revizii: proprietarul și operatorii pot consemna; doar proprietarul poate șterge --- */
async function addServiceEntry(fd: FormData) {
  'use server';
  const { user, orgId } = await currentMember();

  const device = await db.device.findFirst({
    where: { id: String(fd.get('deviceId') ?? ''), organizationId: orgId },
    select: { id: true },
  });
  if (!device) redirect('/cont?info=aparat_invalid#service');

  const kindRaw = String(fd.get('kind') ?? '');
  const kind: ServiceKind = (SERVICE_KINDS as readonly string[]).includes(kindRaw) ? (kindRaw as ServiceKind) : 'SERVICE';

  const performedAt = parseDay(fd.get('performedAt'));
  if (!performedAt || performedAt.getTime() > Date.now() + 86_400_000) redirect('/cont?info=data_invalida#service');

  const nextRaw = String(fd.get('nextDueAt') ?? '').trim();
  const nextDueAt = nextRaw ? parseDay(nextRaw) : null;
  if (nextRaw && (!nextDueAt || nextDueAt <= performedAt || nextDueAt.getTime() > Date.now() + 3650 * 86_400_000)) {
    redirect('/cont?info=data_invalida#service');
  }

  const description = String(fd.get('description') ?? '').trim().slice(0, 1000);
  if (description.length < 3) redirect('/cont?info=descriere_lipsa#service');

  const cost = parseMoney(fd.get('cost'));
  if (!cost.ok) redirect('/cont?info=suma_invalida#service');
  const url = parseUrl(fd.get('invoiceUrl'));
  if (!url.ok) redirect('/cont?info=url_invalid#service');

  await db.deviceServiceLog.create({
    data: {
      deviceId: device.id,
      kind,
      performedAt,
      description,
      performedBy: short(fd, 'performedBy', 120),
      cost: cost.value,
      nextDueAt,
      invoiceNumber: short(fd, 'invoiceNumber', 40),
      invoiceUrl: url.url,
      createdById: user.id,
    },
  });
  revalidatePath('/cont');
  redirect('/cont?info=service_salvat#service');
}

async function deleteServiceEntry(entryId: string) {
  'use server';
  const { orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate șterge înregistrări.');
  const entry = await db.deviceServiceLog.findFirst({
    where: { id: entryId, device: { organizationId: orgId } },
    select: { id: true },
  });
  if (!entry) throw new Error('Înregistrarea nu există.');
  await db.deviceServiceLog.delete({ where: { id: entryId } });
  revalidatePath('/cont');
  redirect('/cont?info=service_sters#service');
}

/* --- Facturi aparate: doar proprietarul --- */
async function addDeviceInvoice(fd: FormData) {
  'use server';
  const { user, orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate adăuga facturi.');

  const device = await db.device.findFirst({
    where: { id: String(fd.get('deviceId') ?? ''), organizationId: orgId },
    select: { id: true },
  });
  if (!device) redirect('/cont?info=aparat_invalid#facturi');

  const number = String(fd.get('number') ?? '').trim().slice(0, 40);
  if (number.length < 1) redirect('/cont?info=nr_lipsa#facturi');

  const issuedAt = parseDay(fd.get('issuedAt'));
  if (!issuedAt || issuedAt.getTime() > Date.now() + 86_400_000) redirect('/cont?info=data_invalida#facturi');

  const amount = parseMoney(fd.get('amount'));
  if (!amount.ok || amount.value == null) redirect('/cont?info=suma_invalida#facturi');
  const url = parseUrl(fd.get('fileUrl'));
  if (!url.ok) redirect('/cont?info=url_invalid#facturi');

  await db.deviceInvoice.create({
    data: {
      deviceId: device.id,
      number,
      supplier: short(fd, 'supplier', 120),
      issuedAt,
      amount: amount.value,
      currency: 'RON',
      fileUrl: url.url,
      note: short(fd, 'note', 500),
      createdById: user.id,
    },
  });
  revalidatePath('/cont');
  redirect('/cont?info=factura_salvata#facturi');
}

async function deleteDeviceInvoice(invoiceId: string) {
  'use server';
  const { orgId, isOwner } = await currentMember();
  if (!isOwner) throw new Error('Doar proprietarul poate șterge facturi.');
  const inv = await db.deviceInvoice.findFirst({
    where: { id: invoiceId, device: { organizationId: orgId } },
    select: { id: true },
  });
  if (!inv) throw new Error('Factura nu există.');
  await db.deviceInvoice.delete({ where: { id: invoiceId } });
  revalidatePath('/cont');
  redirect('/cont?info=factura_stearsa#facturi');
}

/* ---------- Utilitare ---------- */
type Status = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'OUT_OF_STOCK' | 'ALERT';
type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

function effectiveStatus(stored: Status, seen: Date | null): Status {
  if (stored === 'MAINTENANCE') return stored;
  if (!seen) return stored;
  const fresh = Date.now() - seen.getTime() <= OFFLINE_AFTER_MIN * 60_000;
  if (!fresh) return 'OFFLINE';
  return stored === 'OFFLINE' ? 'ONLINE' : stored;
}

const num = (n: number, d = 1) => new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const int = (n: number) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(n);
const money = (n: number) => `${new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} lei`;
const dayKey = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: TZ });
const dateTime = (d: Date) => new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
const dayOnly = (d: Date) => new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' }).format(d);
const clock = (d: Date) => new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d);

/** Zile calendaristice până la o dată (negativ = depășită). */
const daysUntil = (d: Date) => Math.round((Date.parse(dayKey(d)) - Date.parse(dayKey(new Date()))) / 86_400_000);
type DueState = 'none' | 'overdue' | 'soon' | 'ok';
const dueState = (next: Date | null): DueState => {
  if (!next) return 'none';
  const n = daysUntil(next);
  return n < 0 ? 'overdue' : n <= SERVICE_SOON_DAYS ? 'soon' : 'ok';
};
const DUE_CLS: Record<DueState, string> = {
  none: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300',
  overdue: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-950 dark:text-red-300',
  soon: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300',
  ok: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-950 dark:text-emerald-300',
};
function dueLabel(next: Date | null): string {
  if (!next) return 'Neprogramată';
  const n = daysUntil(next);
  if (n < 0) return `Depășită cu ${-n} ${-n === 1 ? 'zi' : 'zile'}`;
  if (n === 0) return 'Azi';
  return `Peste ${n} ${n === 1 ? 'zi' : 'zile'}`;
}

function ago(d: Date | null, empty = 'niciodată'): string {
  if (!d) return empty;
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 45) return 'acum câteva secunde';
  const m = Math.round(s / 60);
  if (m < 60) return `acum ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `acum ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? 'acum 1 zi' : `acum ${days} zile`;
}
const hoursSince = (d: Date | null) => (d ? (Date.now() - d.getTime()) / 3_600_000 : null);

const STATUS: Record<Status, { label: string; dot: string; pill: string }> = {
  ONLINE: { label: 'Online', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-950 dark:text-emerald-300' },
  OFFLINE: { label: 'Offline', dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300' },
  MAINTENANCE: { label: 'Mentenanță', dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-950 dark:text-blue-300' },
  OUT_OF_STOCK: { label: 'Stoc epuizat', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300' },
  ALERT: { label: 'Alertă', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-950 dark:text-red-300' },
};

function StatusPill({ status }: { status: Status }) {
  const m = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${m.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <p className="text-[11px] text-slate-400 dark:text-slate-500">Încă nu există date de temperatură din ultimele 24 h.</p>;
  const W = 160, H = 34, pad = 3;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = Math.max(0.5, hi - lo);
  const x = (i: number) => pad + (i / (points.length - 1)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / span) * (H - pad * 2);
  const line = points.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-full text-blue-500" preserveAspectRatio="none" role="img" aria-label="Temperatura din ultimele 24 de ore">
        <path d={`${line} L${x(points.length - 1)} ${H} L${x(0)} ${H} Z`} fill="currentColor" opacity="0.1" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="mt-1 flex justify-between text-[11px] text-slate-400 dark:text-slate-500"><span>24 h · min {num(lo)} °C</span><span>max {num(hi)} °C</span></p>
    </div>
  );
}

function Kpi({ label, value, hint, icon, tone }: { label: string; value: string; hint?: string; icon: DIconName; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 sm:rounded-xl ${tone}`}>
          <DIcon name={icon} className="h-4 w-4 sm:h-[1.15rem] sm:w-[1.15rem]" />
        </span>
      </div>
      <p className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:mt-3 sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

function Panel({ id, title, hint, right, children }: { id?: string; title: string; hint?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 lg:scroll-mt-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
          </div>
          {right}
        </div>
        {children}
      </div>
    </section>
  );
}

const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500';
const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
const btnSmall = 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
const lblCls = 'block text-xs font-medium text-slate-600 dark:text-slate-300';
const linkCls = 'font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400';

const INFO: Record<string, { tone: 'ok' | 'err'; text: string }> = {
  invitat: { tone: 'ok', text: 'Operatorul a fost adăugat. Când își face cont cu acest email, intră automat în ferma ta.' },
  scos: { tone: 'ok', text: 'Operatorul a fost scos din echipă.' },
  salvat: { tone: 'ok', text: 'Setările automatului au fost salvate.' },
  profil_salvat: { tone: 'ok', text: 'Profilul a fost actualizat.' },
  service_salvat: { tone: 'ok', text: 'Intervenția a fost consemnată.' },
  service_sters: { tone: 'ok', text: 'Înregistrarea a fost ștearsă.' },
  factura_salvata: { tone: 'ok', text: 'Factura a fost adăugată.' },
  factura_stearsa: { tone: 'ok', text: 'Factura a fost ștearsă.' },
  email_invalid: { tone: 'err', text: 'Adresa de email nu este validă.' },
  email_ocupat: { tone: 'err', text: 'Acest email aparține deja altui cont și nu poate fi adăugat de aici.' },
  deja_in_echipa: { tone: 'err', text: 'Persoana este deja în echipa ta.' },
  nume_lipsa: { tone: 'err', text: 'Numele este obligatoriu.' },
  pret_invalid: { tone: 'err', text: 'Prețul pe litru nu este valid.' },
  cui_duplicat: { tone: 'err', text: 'Există deja o firmă cu acest CUI.' },
  aparat_invalid: { tone: 'err', text: 'Alege un automat din lista ta.' },
  data_invalida: { tone: 'err', text: 'Data nu este validă. Următoarea revizie trebuie să fie după data intervenției.' },
  descriere_lipsa: { tone: 'err', text: 'Descrie pe scurt intervenția (minim 3 caractere).' },
  suma_invalida: { tone: 'err', text: 'Suma nu este validă.' },
  url_invalid: { tone: 'err', text: 'Linkul trebuie să înceapă cu http:// sau https://.' },
  nr_lipsa: { tone: 'err', text: 'Numărul facturii este obligatoriu.' },
};

const DRAWER_CSS = `
#meniu-mobil { visibility: hidden; }
#meniu-mobil:target { visibility: visible; }
#meniu-mobil .vm-scrim { opacity: 0; transition: opacity .3s ease; }
#meniu-mobil:target .vm-scrim { opacity: 1; }
#meniu-mobil .vm-panel { transform: translateX(-100%); transition: transform .32s cubic-bezier(.32,.72,0,1); }
#meniu-mobil:target .vm-panel { transform: none; }
body:has(#meniu-mobil:target) { overflow: hidden; }
@media (min-width: 1024px) { #meniu-mobil { display: none; } }
@media (prefers-reduced-motion: reduce) { #meniu-mobil .vm-scrim, #meniu-mobil .vm-panel { transition: none; } }
`;

/* ---------- Tipuri ---------- */
type DeviceRow = {
  id: string; publicName: string; serialNumber: string; city: string | null; status: Status;
  temp: number | null; levelL: number | null; capacity: number; door: boolean;
  seen: Date | null; cleaning: Date | null; firmware: string; price: number | null; isPublic: boolean; spark: number[];
  lastService: Date | null; nextService: Date | null;
};
type AlertRow = { id: string; severity: Severity; message: string; device: string; createdAt: Date };
type Member = { id: string; email: string; fullName: string | null; role: 'ORG_OWNER' | 'ORG_OPERATOR' };
type SalesData = { revenue: number; liters: number; count: number; byDay: { date: string; revenue: number }[] };
type MapDevice = {
  id: string; publicName: string; serialNumber: string; city: string | null; status: Status;
  latitude: number | null; longitude: number | null; currentTempC: number | null; currentLevelL: number | null; tankCapacityL: number;
};
type ServiceEntry = {
  id: string; deviceId: string; device: string; kind: ServiceKind; performedAt: Date; description: string;
  performedBy: string | null; cost: number | null; nextDueAt: Date | null; invoiceNumber: string | null; invoiceUrl: string | null;
};
type DevInvoice = {
  id: string; deviceId: string; device: string; number: string; supplier: string | null;
  issuedAt: Date; amount: number; fileUrl: string | null; note: string | null;
};
type PlatInvoice = { id: string; number: string; amount: number; isPaid: boolean; dueDate: Date | null; pdfUrl: string | null; createdAt: Date };
type Filter = 'toate' | 'online' | 'probleme' | 'offline';

type ViewProps = {
  orgName: string; firstName: string; fullName: string; email: string; avatarUrl: string | null; isOwner: boolean;
  devices: DeviceRow[]; alerts: AlertRow[]; sales: SalesData | null; team: Member[] | null;
  mapDevices: MapDevice[]; info: string | null; filter: Filter;
  service: ServiceEntry[];
  servicePage: number;
  servicePages: number;
  serviceTotal: number;
  invoices: DevInvoice[] | null;
  facturaPage: number;
  invoicePages: number;
  invoiceTotalCount: number;
  platformInvoices: PlatInvoice[] | null;
};

/* ---------- View ---------- */
function View({ orgName, firstName, fullName, email, avatarUrl, isOwner, devices, alerts, sales, team, mapDevices, info, filter, service, servicePage, servicePages, serviceTotal, invoices, facturaPage, invoicePages, invoiceTotalCount, platformInvoices }: ViewProps) {
  const online = devices.filter((d) => d.status === 'ONLINE').length;
  const offline = devices.filter((d) => d.status === 'OFFLINE').length;
  const problems = devices.filter((d) => d.status === 'ALERT' || d.status === 'OUT_OF_STOCK').length;
  const withLevel = devices.filter((d) => d.levelL != null && d.capacity > 0);
  const avgLevel = withLevel.length ? Math.round(withLevel.reduce((s, d) => s + (d.levelL! / d.capacity) * 100, 0) / withLevel.length) : null;
  const cleaningDue = devices.filter((d) => { const h = hoursSince(d.cleaning); return h === null || h > CLEAN_WARN_H; }).length;
  const serviceDue = devices.filter((d) => { const s = dueState(d.nextService); return s === 'overdue' || s === 'soon'; }).length;
  const hasGps = mapDevices.some((d) => d.latitude != null && d.longitude != null);
  const msg = info ? INFO[info] : null;
  const now = new Date();
  const today = new Intl.DateTimeFormat('ro-RO', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const todayIso = dayKey(now);

  const shown = devices.filter((d) =>
    filter === 'online' ? d.status === 'ONLINE' : filter === 'offline' ? d.status === 'OFFLINE' : filter === 'probleme' ? d.status === 'ALERT' || d.status === 'OUT_OF_STOCK' || d.status === 'MAINTENANCE' : true
  );
  const chips: { key: Filter; label: string; count: number }[] = [
    { key: 'toate', label: 'Toate', count: devices.length },
    { key: 'online', label: 'Online', count: online },
    { key: 'probleme', label: 'Cu probleme', count: devices.filter((d) => d.status === 'ALERT' || d.status === 'OUT_OF_STOCK' || d.status === 'MAINTENANCE').length },
    { key: 'offline', label: 'Offline', count: offline },
  ];

  const nav: { href: string; label: string; icon: DIconName; badge?: number }[] = [
    { href: '#prezentare', label: 'Prezentare', icon: 'dashboard' },
    { href: '#automate', label: 'Automate', icon: 'machine', badge: devices.length },
    { href: '#alerte', label: 'Alerte', icon: 'bell', badge: alerts.length || undefined },
    { href: '#service', label: 'Service', icon: 'shield', badge: serviceDue || undefined },
    ...(isOwner ? [{ href: '#vanzari', label: 'Vânzări', icon: 'chart' as DIconName }] : []),
    ...(isOwner ? [{ href: '#facturi', label: 'Facturi', icon: 'chart' as DIconName }] : []),
    ...(hasGps ? [{ href: '#harta', label: 'Hartă', icon: 'pin' as DIconName }] : []),
    ...(isOwner ? [{ href: '#echipa', label: 'Echipă', icon: 'users' as DIconName, badge: team?.length }] : []),
  ];
  const sevDot: Record<Severity, string> = { CRITICAL: 'bg-red-500', WARNING: 'bg-amber-500', INFO: 'bg-blue-500' };

  const serviceShown = service;

  const sidebarBody = (
    <>
      <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800">
        <Link href="/" aria-label="Site public"><Logo /></Link>
        <p className="mt-3 truncate rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{orgName}</p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-5" aria-label="Secțiuni">
        {nav.map((n) => (
          <a key={n.href} href={n.href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:py-2.5">
            <DIcon name={n.icon} className="h-[1.15rem] w-[1.15rem] text-slate-400" />
            <span className="flex-1">{n.label}</span>
            {n.badge ? <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">{n.badge}</span> : null}
          </a>
        ))}
      </nav>
      <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <AvatarUpload currentUrl={avatarUrl} name={fullName || email} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{fullName || 'Fără nume'}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</p>
          </div>
          <ThemeToggle />
        </div>

        <details className="group">
          <summary className="cursor-pointer list-none text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 [&::-webkit-details-marker]:hidden">
            Editează profilul
          </summary>
          <form action={updateProfile} className="mt-2 space-y-2">
            <input name="fullName" defaultValue={fullName} placeholder="Nume complet" maxLength={80} required className={inputCls} />
            <input name="avatarUrl" defaultValue={avatarUrl ?? ''} placeholder="URL poză (opțional)" maxLength={500} className={inputCls} />
            <button type="submit" className={`${btnPrimary} w-full text-xs`}>Salvează</button>
          </form>
        </details>

        <div className="flex items-center gap-2">
          <Link href="/" className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Site public</Link>
          <LogoutButton />
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:pl-64">
      <NotificationSound alertCount={alerts.length} />
      <style dangerouslySetInnerHTML={{ __html: DRAWER_CSS }} />

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">{sidebarBody}</aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-5 lg:hidden">
        <a href="#meniu-mobil" aria-label="Deschide meniul" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition active:scale-90 dark:bg-slate-800 dark:text-slate-200">
          <DIcon name="menu" />
        </a>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-bold">{orgName}</p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{isOwner ? 'Proprietar' : 'Operator'}</p>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <a href="#alerte" aria-label={`Alerte active: ${alerts.length}`} className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition active:scale-90 dark:bg-slate-800 dark:text-slate-300">
            <DIcon name="bell" className="h-5 w-5" />
            {alerts.length > 0 && <span className="absolute right-1 top-1 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-4 text-white">{alerts.length > 99 ? '99+' : alerts.length}</span>}
          </a>
        </div>
      </header>

      <div id="meniu-mobil" role="dialog" aria-label="Meniu" className="fixed inset-0 z-50 lg:hidden">
        <a href="#inchis" aria-label="Închide meniul" className="vm-scrim absolute inset-0 bg-black/45 backdrop-blur-sm" />
        <aside className="vm-panel absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col bg-white shadow-2xl dark:bg-slate-900">
          <a href="#inchis" aria-label="Închide meniul" className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <DIcon name="x" className="h-4 w-4" />
          </a>
          {sidebarBody}
        </aside>
      </div>

      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {msg && (
          <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${msg.tone === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200'}`}>{msg.text}</p>
        )}

        <section id="prezentare" className="scroll-mt-20 lg:scroll-mt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 sm:text-[1.7rem]">Bună, {firstName}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400"><span className="capitalize">{today}</span> · {orgName}</p>
            </div>
            <div className="flex flex-col items-start gap-0.5 sm:items-end">
              <AutoRefresh seconds={15} />
              <span className="text-[11px] text-slate-400 dark:text-slate-500">Actualizat la {clock(now)}</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi label="Automate online" value={`${online} / ${devices.length}`} icon="machine" tone={online === devices.length ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400'} hint={devices.length - online > 0 ? `${offline} offline · ${problems} cu probleme` : 'Toate funcționează'} />
            <Kpi label="Alerte active" value={String(alerts.length)} icon="bell" tone={alerts.length ? 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'} hint={alerts.length ? 'Vezi secțiunea Alerte' : 'Nicio problemă'} />
            {isOwner && sales ? (
              <>
                <Kpi label="Venit, 14 zile" value={money(sales.revenue)} icon="chart" tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400" hint={`${int(sales.count)} vânzări`} />
                <Kpi label="Litri vânduți" value={`${int(sales.liters)} L`} icon="drop" tone="bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400" hint="Ultimele 14 zile" />
              </>
            ) : (
              <>
                <Kpi label="Nivel mediu" value={avgLevel != null ? `${avgLevel}%` : '—'} icon="drop" tone={avgLevel != null && avgLevel < 25 ? 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400' : 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400'} hint="În toate tancurile" />
                <Kpi label="Igienizări de făcut" value={String(cleaningDue)} icon="shield" tone={cleaningDue ? 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'} hint={`Mai vechi de ${CLEAN_WARN_H} h`} />
              </>
            )}
          </div>
        </section>

        <section id="automate" className="scroll-mt-20 lg:scroll-mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold dark:text-slate-100">Automatele tale</h2>
            {devices.length > 1 && (
              <nav className="flex gap-1.5 overflow-x-auto" aria-label="Filtrează automatele">
                {chips.map((c) => (
                  <Link key={c.key} href={c.key === 'toate' ? '/cont#automate' : `/cont?stare=${c.key}#automate`} aria-current={filter === c.key ? 'true' : undefined} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${filter === c.key ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}>
                    {c.label} <span className={filter === c.key ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'}>{c.count}</span>
                  </Link>
                ))}
              </nav>
            )}
          </div>

          {devices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Nu ai încă automate în cont</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">Automatele sunt alocate de echipa Vender-MLK și apar aici imediat, cu starea în timp real.</p>
              <Link href="/cerere-oferta" className={`${btnPrimary} mt-5`}>Cere o ofertă</Link>
            </div>
          ) : shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">Niciun automat în această categorie.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((d) => {
                const pct = d.levelL != null && d.capacity > 0 ? Math.round((d.levelL / d.capacity) * 100) : null;
                const cleanH = hoursSince(d.cleaning);
                const cleanLate = cleanH === null || cleanH > CLEAN_WARN_H;
                const hot = d.temp != null && d.temp > TEMP_WARN;
                const due = dueState(d.nextService);
                return (
                  <article key={d.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-[0.95rem] font-semibold text-slate-900 dark:text-slate-100">{d.publicName}</h3>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{d.serialNumber}{d.city ? ` · ${d.city}` : ''}</p>
                      </div>
                      <StatusPill status={d.status} />
                    </div>
                    <div className={`mt-4 flex items-center gap-4 ${d.status === 'OFFLINE' ? 'opacity-60' : ''}`}>
                      <TankGauge level={d.levelL} capacity={d.capacity} className="h-[4.5rem] w-12 shrink-0" />
                      <dl className="grid flex-1 grid-cols-2 gap-3">
                        <div>
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Temperatură</dt>
                          <dd className={`mt-0.5 text-xl font-bold tracking-tight ${hot ? 'text-red-600' : 'text-slate-900 dark:text-slate-100'}`}>{d.temp != null ? `${num(d.temp)} °C` : '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Nivel</dt>
                          <dd className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                            {pct != null ? `${pct}%` : '—'}
                            {d.levelL != null && <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">{Math.round(d.levelL)} L</span>}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className="mt-4"><Spark points={d.spark} /></div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">{d.seen ? `Semnal ${ago(d.seen)}` : 'Fără semnal înregistrat'}</span>
                      <span className={cleanLate ? 'font-medium text-amber-600' : 'text-slate-500 dark:text-slate-400'}>{d.cleaning ? `Igienizat ${ago(d.cleaning)}` : 'Fără igienizare'}</span>
                      {d.door && <span className="font-medium text-amber-600">Ușă deschisă</span>}
                      {due === 'overdue' && <a href="#service" className="font-medium text-red-600">Revizie depășită</a>}
                      {due === 'soon' && <a href="#service" className="font-medium text-amber-600">Revizie: {dueLabel(d.nextService).toLowerCase()}</a>}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <form action={markCleaned.bind(null, d.id)}><button type="submit" className={btnSmall}>Marchează igienizat</button></form>
                      <a
                        href={`/kiosk/${d.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={btnSmall}
                      >
                        Deschide kiosk
                      </a>
                    </div>
                    <details className="group mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 [&::-webkit-details-marker]:hidden">
                        {isOwner ? 'Detalii și setări' : 'Detalii'}
                        <DIcon name="back" className="h-3.5 w-3.5 -rotate-90 transition group-open:rotate-90" />
                      </summary>
                      <dl className="mt-3 space-y-2 text-xs">
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Capacitate tanc</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{int(d.capacity)} L</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Firmware</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.firmware}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Ultima igienizare</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.cleaning ? dateTime(d.cleaning) : '—'}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Ultimul semnal</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.seen ? dateTime(d.seen) : '—'}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Ultimul service</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.lastService ? dayOnly(d.lastService) : '—'}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Următoarea revizie</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.nextService ? dayOnly(d.nextService) : '—'}</dd></div>
                        {isOwner && <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Preț pe litru</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.price != null ? money(d.price) : '—'}</dd></div>}
                      </dl>
                      {isOwner && (
                        <form action={updateDevice.bind(null, d.id)} className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Nume afișat<input name="publicName" defaultValue={d.publicName} required maxLength={80} className={`${inputCls} mt-1`} /></label>
                          <div className="grid grid-cols-2 gap-3">
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Localitate<input name="city" defaultValue={d.city ?? ''} maxLength={60} className={`${inputCls} mt-1`} /></label>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Preț / litru (lei)<input name="price" defaultValue={d.price ?? ''} inputMode="decimal" placeholder="5,50" className={`${inputCls} mt-1`} /></label>
                          </div>
                          <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                            <input type="checkbox" name="isPublic" defaultChecked={d.isPublic} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 dark:border-slate-600" />
                            <span>Apare pe harta publică, cu prețul pe litru</span>
                          </label>
                          <button type="submit" className={btnPrimary}>Salvează</button>
                        </form>
                      )}
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <Panel id="alerte" title="Alerte active" right={<span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${alerts.length ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>{alerts.length}</span>}>
          {alerts.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">Nicio alertă. Totul funcționează normal.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${sevDot[a.severity]}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{a.message}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{a.device} · {ago(a.createdAt)}</p>
                  </div>
                  <form action={resolveAlert.bind(null, a.id)}><button type="submit" className={btnSmall}>Rezolvă</button></form>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* ---------- Service și revizii ---------- */}
        <Panel
          id="service"
          title="Service și revizii"
          hint="Consemnează intervențiile și programează următoarea revizie"
          right={
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${serviceDue ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
              {serviceDue ? `${serviceDue} de programat` : 'La zi'}
            </span>
          }
        >
          {devices.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">Adaugă un automat ca să poți consemna service și revizii.</p>
          ) : (
            <div className="space-y-6 p-5">
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {devices.map((d) => {
                  const due = dueState(d.nextService);
                  return (
                    <li key={d.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{d.publicName}</p>
                        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${DUE_CLS[due]}`}>{dueLabel(d.nextService)}</span>
                      </div>
                      <dl className="mt-3 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Ultima intervenție</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.lastService ? dayOnly(d.lastService) : 'Niciuna'}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Ultima igienizare</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.cleaning ? dayOnly(d.cleaning) : 'Niciuna'}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Următoarea revizie</dt><dd className="font-medium text-slate-800 dark:text-slate-200">{d.nextService ? dayOnly(d.nextService) : '—'}</dd></div>
                      </dl>
                    </li>
                  );
                })}
              </ul>

              <details className="group rounded-xl border border-slate-200 dark:border-slate-800">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/60 [&::-webkit-details-marker]:hidden">
                  <span>Adaugă intervenție</span>
                  <DIcon name="back" className="h-3.5 w-3.5 -rotate-90 transition group-open:rotate-90" />
                </summary>
                <form action={addServiceEntry} className="grid gap-3 border-t border-slate-100 p-4 dark:border-slate-800 sm:grid-cols-2">
                  <label className={lblCls}>Automat
                    <select name="deviceId" required defaultValue={devices[0].id} className={`${inputCls} mt-1`}>
                      {devices.map((d) => <option key={d.id} value={d.id}>{d.publicName}</option>)}
                    </select>
                  </label>
                  <label className={lblCls}>Tip
                    <select name="kind" defaultValue="SERVICE" className={`${inputCls} mt-1`}>
                      {SERVICE_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                    </select>
                  </label>
                  <label className={lblCls}>Data intervenției
                    <input type="date" name="performedAt" required max={todayIso} defaultValue={todayIso} className={`${inputCls} mt-1`} />
                  </label>
                  <label className={lblCls}>Următoarea revizie (opțional)
                    <input type="date" name="nextDueAt" min={todayIso} className={`${inputCls} mt-1`} />
                  </label>
                  <label className={`${lblCls} sm:col-span-2`}>Ce s-a făcut
                    <textarea name="description" required minLength={3} maxLength={1000} rows={3} placeholder="Ex: Înlocuit filtru, verificat compresor, curățat condensator" className={`${inputCls} mt-1`} />
                  </label>
                  <label className={lblCls}>Executat de (opțional)
                    <input name="performedBy" maxLength={120} placeholder="Tehnician sau firmă de service" className={`${inputCls} mt-1`} />
                  </label>
                  <label className={lblCls}>Cost, lei (opțional)
                    <input name="cost" inputMode="decimal" placeholder="350,00" className={`${inputCls} mt-1`} />
                  </label>
                  <label className={lblCls}>Nr. factură (opțional)
                    <input name="invoiceNumber" maxLength={40} className={`${inputCls} mt-1`} />
                  </label>
                  <label className={lblCls}>Link factură / deviz (opțional)
                    <input type="url" name="invoiceUrl" maxLength={500} placeholder="https://..." className={`${inputCls} mt-1`} />
                  </label>
                  <div className="sm:col-span-2"><button type="submit" className={btnPrimary}>Salvează intervenția</button></div>
                </form>
              </details>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Istoric</h3>
                {service.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">Nicio intervenție consemnată încă.</p>
                ) : (
                  <>
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {serviceShown.map((e) => (
                        <li key={e.id} className="flex items-start gap-3 py-3.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${KIND_CLS[e.kind]}`}>{KIND_LABEL[e.kind]}</span>
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{e.device}</span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">{dayOnly(e.performedAt)}</span>
                            </div>
                            <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">{e.description}</p>
                            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              {e.performedBy && <span>Executat de {e.performedBy}</span>}
                              {e.cost != null && <span>Cost {money(e.cost)}</span>}
                              {e.nextDueAt && <span>Următoarea revizie {dayOnly(e.nextDueAt)}</span>}
                              {(e.invoiceNumber || e.invoiceUrl) && (
                                <span>
                                  Factură {e.invoiceNumber ?? ''}{' '}
                                  {e.invoiceUrl && <a href={e.invoiceUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Deschide</a>}
                                </span>
                              )}
                            </p>
                          </div>
                          {isOwner && (
                            <ConfirmDelete
                              action={deleteServiceEntry.bind(null, e.id)}
                              label="Șterge"
                              message={`Ștergi intervenția din ${dayOnly(e.performedAt)} de pe ${e.device}?`}
                              className={`${btnSmall} text-red-600 dark:text-red-400`}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                    {servicePages > 1 && (
                      <div className="mt-4 flex items-center justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400">
                          Pagina {servicePage} din {servicePages} · {serviceTotal} intervenții
                        </span>
                        <div className="flex gap-2">
                          {servicePage > 1 && (
                            <Link href={`/cont?servicePage=${servicePage - 1}#service`} className={btnSmall}>Anterior</Link>
                          )}
                          {servicePage < servicePages && (
                            <Link href={`/cont?servicePage=${servicePage + 1}#service`} className={btnSmall}>Următor</Link>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </Panel>

        {isOwner && sales && (
          <Panel id="vanzari" title="Venit pe zile" hint="Ultimele 14 zile, în lei">
            <div className="p-5">
              {sales.count === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Nicio vânzare în ultimele 14 zile.</p>
              ) : (
                <BarChart label="Venit pe zile" valueSuffix=" lei" data={sales.byDay.map((d) => ({ key: d.date, value: Math.round(d.revenue) }))} />
              )}
            </div>
          </Panel>
        )}

        {/* ---------- Facturi ---------- */}
        {isOwner && invoices && (
          <Panel
            id="facturi"
            title="Facturi"
            hint="Facturile aparatelor tale și documentele primite de la Vender-MLK"
            right={invoiceTotalCount > 0 ? <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{invoiceTotalCount} facturi</span> : undefined}
          >
            <div className="space-y-6 p-5">
              {devices.length > 0 ? (
                <details className="group rounded-xl border border-slate-200 dark:border-slate-800">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/60 [&::-webkit-details-marker]:hidden">
                    <span>Adaugă factură</span>
                    <DIcon name="back" className="h-3.5 w-3.5 -rotate-90 transition group-open:rotate-90" />
                  </summary>
                  <form action={addDeviceInvoice} className="grid gap-3 border-t border-slate-100 p-4 dark:border-slate-800 sm:grid-cols-2">
                    <label className={lblCls}>Automat
                      <select name="deviceId" required defaultValue={devices[0].id} className={`${inputCls} mt-1`}>
                        {devices.map((d) => <option key={d.id} value={d.id}>{d.publicName}</option>)}
                      </select>
                    </label>
                    <label className={lblCls}>Număr factură
                      <input name="number" required maxLength={40} className={`${inputCls} mt-1`} />
                    </label>
                    <label className={lblCls}>Furnizor / emitent (opțional)
                      <input name="supplier" maxLength={120} className={`${inputCls} mt-1`} />
                    </label>
                    <label className={lblCls}>Data facturii
                      <input type="date" name="issuedAt" required max={todayIso} defaultValue={todayIso} className={`${inputCls} mt-1`} />
                    </label>
                    <label className={lblCls}>Valoare, lei
                      <input name="amount" required inputMode="decimal" placeholder="1.250,00" className={`${inputCls} mt-1`} />
                    </label>
                    <label className={lblCls}>Link către factură (opțional)
                      <input type="url" name="fileUrl" maxLength={500} placeholder="https://..." className={`${inputCls} mt-1`} />
                    </label>
                    <label className={`${lblCls} sm:col-span-2`}>Notă (opțional)
                      <input name="note" maxLength={500} className={`${inputCls} mt-1`} />
                    </label>
                    <div className="sm:col-span-2"><button type="submit" className={btnPrimary}>Salvează factura</button></div>
                  </form>
                </details>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Adaugă un automat ca să poți atașa facturi.</p>
              )}

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Facturi aparate</h3>
                {invoices.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">Nicio factură adăugată încă.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invoices.map((i) => (
                      <li key={i.id} className="flex items-start gap-3 py-3.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Factura {i.number} <span className="font-normal text-slate-500 dark:text-slate-400">· {i.device}</span>
                          </p>
                          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>{dayOnly(i.issuedAt)}</span>
                            {i.supplier && <span>{i.supplier}</span>}
                            {i.fileUrl && <a href={i.fileUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Deschide factura</a>}
                          </p>
                          {i.note && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{i.note}</p>}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{money(i.amount)}</span>
                          <ConfirmDelete
                            action={deleteDeviceInvoice.bind(null, i.id)}
                            label="Șterge"
                            message={`Ștergi factura ${i.number}?`}
                            className={`${btnSmall} text-red-600 dark:text-red-400`}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {invoicePages > 1 && (
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Pagina {facturaPage} din {invoicePages}
                    </span>
                    <div className="flex gap-2">
                      {facturaPage > 1 && (
                        <Link href={`/cont?facturaPage=${facturaPage - 1}#facturi`} className={btnSmall}>Anterior</Link>
                      )}
                      {facturaPage < invoicePages && (
                        <Link href={`/cont?facturaPage=${facturaPage + 1}#facturi`} className={btnSmall}>Următor</Link>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {platformInvoices && platformInvoices.length > 0 && (
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">De la Vender-MLK</h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {platformInvoices.map((p) => (
                      <li key={p.id} className="flex items-start justify-between gap-3 py-3.5">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{p.number}</p>
                          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>Emisă {dayOnly(p.createdAt)}</span>
                            {p.dueDate && <span>Scadență {dayOnly(p.dueDate)}</span>}
                            {p.pdfUrl && <a href={p.pdfUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Descarcă PDF</a>}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{money(p.amount)}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${p.isPaid ? DUE_CLS.ok : DUE_CLS.soon}`}>{p.isPaid ? 'Plătită' : 'De plătit'}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Panel>
        )}

        {hasGps && (
          <Panel id="harta" title="Locațiile automatelor tale" hint="Apasă pe un pin pentru temperatură și stoc">
            <div className="overflow-hidden rounded-b-2xl"><DevicesMap devices={mapDevices} /></div>
          </Panel>
        )}

        {isOwner && team && (
          <Panel id="echipa" title={`Echipa fermei (${team.length})`} hint="Operatorii văd starea tehnică, pot marca igienizări și consemna service-ul, fără acces la încasări și facturi">
            <div className="space-y-4 p-5">
              <form action={inviteOperator} className="flex flex-col gap-3 sm:flex-row">
                <input type="email" name="email" required placeholder="Email angajat, ex: ion@ferma.ro" className={inputCls} aria-label="Email angajat" />
                <button type="submit" className={`${btnPrimary} shrink-0`}>Adaugă operator</button>
              </form>
              <p className="text-xs text-slate-500 dark:text-slate-400">Persoana își face cont cu acest email și intră automat în ferma ta.</p>
              <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {team.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">{u.fullName ?? u.email}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">{u.role === 'ORG_OWNER' ? 'Proprietar' : 'Operator'}</span>
                      {u.role === 'ORG_OPERATOR' && (
                        <form action={removeOperator.bind(null, u.id)}><button type="submit" className={`${btnSmall} text-red-600 dark:text-red-400`}>Scoate</button></form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}

/* ---------- Data ---------- */
type SP = { info?: string; stare?: string; service?: string; servicePage?: string; facturaPage?: string };

async function ContData({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const info = sp.info ?? null;
  const showAllService = sp.service === 'toate';
  const filter: Filter = sp.stare === 'online' || sp.stare === 'offline' || sp.stare === 'probleme' ? sp.stare : 'toate';
  const servicePage = Math.max(1, parseInt(sp.servicePage ?? '1', 10) || 1);
  const facturaPage = Math.max(1, parseInt(sp.facturaPage ?? '1', 10) || 1);
  const PAGE_SIZE = 10;
  const user = await requireAppUser();
  if (user.role === 'SUPER_ADMIN') redirect('/admin');

  if (!user.organizationId) {
    const msg = info ? INFO[info] : null;
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {user.role === 'ORG_OWNER' ? (
            <form action={createFarm} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Configurează-ți ferma</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ultimul pas înainte să îți vezi automatele.</p>
              </div>
              {msg && <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200">{msg.text}</p>}
              <input name="name" required maxLength={120} placeholder="Nume fermă sau firmă *" className={inputCls} aria-label="Nume fermă" />
              <input name="cui" maxLength={20} placeholder="CUI (opțional), ex: RO12345678" className={inputCls} aria-label="CUI" />
              <button type="submit" className={`${btnPrimary} w-full`}>Salvează și continuă</button>
            </form>
          ) : (
            <div className="text-center">
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Contul nu este asociat unei ferme</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Cere proprietarului fermei să te adauge în echipă, cu aceeași adresă de email.</p>
            </div>
          )}
          <div className="flex justify-center"><LogoutButton /></div>
        </div>
      </div>
    );
  }

  const orgId = user.organizationId;
  const isOwner = user.role === 'ORG_OWNER';
  const since14 = new Date(Date.now() - 14 * 86_400_000);
  const since24h = new Date(Date.now() - 24 * 3_600_000);

  const [org, deviceRows, alertRows, telemetryRows, saleRows, members, serviceRows, invoiceRows, platformRows] = await Promise.all([
    db.organization.findUnique({ where: { id: orgId }, select: { name: true } }),
    db.device.findMany({ where: { organizationId: orgId }, orderBy: { publicName: 'asc' } }),
    db.deviceAlert.findMany({ where: { isResolved: false, device: { organizationId: orgId } }, include: { device: { select: { publicName: true } } }, orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }], take: 30 }),
    db.telemetryLog.findMany({ where: { recordedAt: { gte: since24h }, device: { organizationId: orgId } }, select: { deviceId: true, tempC: true, recordedAt: true }, orderBy: { recordedAt: 'desc' }, take: 6000 }),
    isOwner ? db.saleLog.findMany({ where: { soldAt: { gte: since14 }, device: { organizationId: orgId } }, select: { litersDispensed: true, amountPaid: true, soldAt: true }, take: 50000 }) : Promise.resolve(null),
    isOwner ? db.user.findMany({ where: { organizationId: orgId }, select: { id: true, email: true, fullName: true, role: true }, orderBy: { createdAt: 'asc' } }) : Promise.resolve(null),
    db.deviceServiceLog.findMany({
      where: { device: { organizationId: orgId } },
      orderBy: [{ performedAt: 'desc' }, { createdAt: 'desc' }],
      take: 200,
      include: { device: { select: { publicName: true } } },
    }),
    isOwner
      ? db.deviceInvoice.findMany({
          where: { device: { organizationId: orgId } },
          orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
          take: 200,
          include: { device: { select: { publicName: true } } },
        })
      : Promise.resolve(null),
    isOwner
      ? db.invoice.findMany({
          where: { organizationId: orgId },
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: { id: true, invoiceNumber: true, amount: true, isPaid: true, dueDate: true, pdfUrl: true, createdAt: true },
        })
      : Promise.resolve(null),
  ]);

  const lastTelemetry = new Map<string, Date>();
  const tempsByDevice = new Map<string, number[]>();
  for (const t of telemetryRows) {
    if (!lastTelemetry.has(t.deviceId)) lastTelemetry.set(t.deviceId, t.recordedAt);
    const arr = tempsByDevice.get(t.deviceId) ?? [];
    arr.push(t.tempC);
    tempsByDevice.set(t.deviceId, arr);
  }
  const sparkFor = (id: string) => {
    const all = (tempsByDevice.get(id) ?? []).slice().reverse();
    if (all.length <= 48) return all;
    const step = all.length / 48;
    return Array.from({ length: 48 }, (_, i) => all[Math.floor(i * step)]);
  };
  const seenOf = (d: { id: string; lastHeartbeatAt: Date | null }) => {
    const a = d.lastHeartbeatAt;
    const b = lastTelemetry.get(d.id) ?? null;
    return a && b ? (a > b ? a : b) : a ?? b;
  };

  // service: ultima intervenție și cea mai recentă revizie programată, pe aparat (lista e deja sortată descrescător)
  const lastServiceBy = new Map<string, Date>();
  const nextServiceBy = new Map<string, Date>();
  for (const e of serviceRows) {
    if (!lastServiceBy.has(e.deviceId)) lastServiceBy.set(e.deviceId, e.performedAt);
    if (e.nextDueAt && !nextServiceBy.has(e.deviceId)) nextServiceBy.set(e.deviceId, e.nextDueAt);
  }

  const devices: DeviceRow[] = deviceRows.map((d) => {
    const seen = seenOf(d);
    return {
      id: d.id, publicName: d.publicName, serialNumber: d.serialNumber, city: d.city,
      status: effectiveStatus(d.status, seen), temp: d.currentTempC, levelL: d.currentLevelL,
      capacity: d.tankCapacityL, door: d.doorOpen, seen, cleaning: d.lastCleaningAt,
      firmware: d.firmwareVersion, price: isOwner && d.milkPricePerLiter != null ? Number(d.milkPricePerLiter) : null,
      isPublic: d.isPublicOnMap, spark: sparkFor(d.id),
      lastService: lastServiceBy.get(d.id) ?? null,
      nextService: nextServiceBy.get(d.id) ?? null,
    };
  });

  let sales: SalesData | null = null;
  if (saleRows) {
    const byDay = new Map<string, number>();
    for (let i = 13; i >= 0; i--) byDay.set(dayKey(new Date(Date.now() - i * 86_400_000)), 0);
    let revenue = 0, liters = 0;
    for (const s of saleRows) {
      const r = Number(s.amountPaid);
      revenue += r;
      liters += s.litersDispensed;
      const k = dayKey(s.soldAt);
      if (byDay.has(k)) byDay.set(k, (byDay.get(k) ?? 0) + r);
    }
    sales = { revenue, liters, count: saleRows.length, byDay: Array.from(byDay, ([date, rev]) => ({ date, revenue: rev })) };
  }

  const mapDevices: MapDevice[] = deviceRows.map((d) => ({
    id: d.id, publicName: d.publicName, serialNumber: d.serialNumber, city: d.city,
    status: effectiveStatus(d.status, seenOf(d)), latitude: d.latitude, longitude: d.longitude,
    currentTempC: d.currentTempC, currentLevelL: d.currentLevelL, tankCapacityL: d.tankCapacityL,
  }));

  const serviceAll: ServiceEntry[] = serviceRows.map((e) => ({
    id: e.id,
    deviceId: e.deviceId,
    device: e.device?.publicName ?? 'Automat',
    kind: (SERVICE_KINDS as readonly string[]).includes(e.kind) ? (e.kind as ServiceKind) : 'OTHER',
    performedAt: e.performedAt,
    description: e.description,
    performedBy: e.performedBy,
    cost: e.cost != null ? Number(e.cost) : null,
    nextDueAt: e.nextDueAt,
    invoiceNumber: e.invoiceNumber,
    invoiceUrl: e.invoiceUrl,
  }));

  const serviceTotal = serviceAll.length;
  const servicePages = Math.max(1, Math.ceil(serviceTotal / PAGE_SIZE));
  const service = serviceAll.slice((servicePage - 1) * PAGE_SIZE, servicePage * PAGE_SIZE);

  const invoicesAll: DevInvoice[] | null = invoiceRows
    ? invoiceRows.map((i) => ({
        id: i.id,
        deviceId: i.deviceId,
        device: i.device?.publicName ?? 'Automat',
        number: i.number,
        supplier: i.supplier,
        issuedAt: i.issuedAt,
        amount: Number(i.amount),
        fileUrl: i.fileUrl,
        note: i.note,
      }))
    : null;

  const invoiceTotal = invoicesAll ? invoicesAll.length : 0;
  const invoicePages = Math.max(1, Math.ceil(invoiceTotal / PAGE_SIZE));
  const invoices = invoicesAll
    ? invoicesAll.slice((facturaPage - 1) * PAGE_SIZE, facturaPage * PAGE_SIZE)
    : null;

  const platformInvoices: PlatInvoice[] | null = platformRows
    ? platformRows.map((p) => ({
        id: p.id,
        number: p.invoiceNumber,
        amount: Number(p.amount),
        isPaid: p.isPaid,
        dueDate: p.dueDate,
        pdfUrl: p.pdfUrl,
        createdAt: p.createdAt,
      }))
    : null;

  return (
    <View
      orgName={org?.name ?? 'Ferma ta'}
      firstName={(user.fullName || user.email).split(/[\s@]/)[0]}
      fullName={user.fullName || user.email}
      email={user.email}
      avatarUrl={user.avatarUrl ?? null}
      isOwner={isOwner}
      devices={devices}
      alerts={alertRows.map((a) => ({ id: a.id, severity: a.severity, message: a.message, device: a.device?.publicName ?? 'Automat', createdAt: a.createdAt }))}
      sales={sales}
      team={members ? members.map((m) => ({ id: m.id, email: m.email, fullName: m.fullName, role: m.role === 'ORG_OWNER' ? ('ORG_OWNER' as const) : ('ORG_OPERATOR' as const) })) : null}
      mapDevices={mapDevices}
      info={info}
      filter={filter}
      service={service}
      servicePage={servicePage}
      servicePages={servicePages}
      serviceTotal={serviceTotal}
      invoices={invoices}
      facturaPage={facturaPage}
      invoicePages={invoicePages}
      invoiceTotalCount={invoiceTotal}
      platformInvoices={platformInvoices}
    />
  );
}

export default function ContPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen animate-pulse bg-slate-50 p-6 dark:bg-slate-950 lg:pl-72" aria-busy="true">
        <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />)}
        </div>
      </div>
    }>
      <ContData searchParams={searchParams} />
    </Suspense>
  );
}