import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const money = (n: number) => n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function GET(req: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const user = await db.user.findUnique({ where: { email: session.user.email }, select: { role: true } });
  if (!user || user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const now = new Date();
  const sinceRaw = new URL(req.url).searchParams.get('since');
  const since = sinceRaw ? new Date(sinceRaw) : null;

  // Primul apel fără "since" doar fixează ora serverului (fără notificări)
  if (!since || Number.isNaN(since.getTime())) {
    return NextResponse.json({ now: now.toISOString(), items: [] });
  }

  const range = { gt: since, lte: now };

  const [orders, rfqs, alerts, users] = await Promise.all([
    db.order.findMany({
      where: { createdAt: range },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, orderNumber: true, contactName: true, totalAmount: true, currency: true, createdAt: true },
    }),
    db.rfq.findMany({
      where: { createdAt: range },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, referenceCode: true, contactName: true, companyName: true, createdAt: true },
    }),
    db.deviceAlert.findMany({
      where: { createdAt: range },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, message: true, severity: true, createdAt: true, device: { select: { publicName: true } } },
    }),
    db.user.findMany({
      where: { approvalStatus: 'PENDING', createdAt: range },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, fullName: true, email: true, createdAt: true },
    }),
  ]);

  const items = [
    ...orders.map((o) => ({
      id: `order:${o.id}`,
      kind: 'order',
      title: `Comandă nouă ${o.orderNumber}`,
      text: `${o.contactName} · ${money(Number(o.totalAmount))} ${o.currency}`,
      href: '/admin/orders',
      createdAt: o.createdAt.toISOString(),
    })),
    ...rfqs.map((r) => ({
      id: `rfq:${r.id}`,
      kind: 'rfq',
      title: 'Cerere de ofertă nouă',
      text: `${r.companyName || r.contactName} · ${r.referenceCode}`,
      href: '/admin/oferte',
      createdAt: r.createdAt.toISOString(),
    })),
    ...alerts.map((a) => ({
      id: `alert:${a.id}`,
      kind: a.severity === 'CRITICAL' ? 'alert-critical' : 'alert',
      title: `Alertă: ${a.device?.publicName ?? 'Automat'}`,
      text: a.message,
      href: '/admin/alerte',
      createdAt: a.createdAt.toISOString(),
    })),
    ...users.map((u) => ({
      id: `user:${u.id}`,
      kind: 'user',
      title: 'Cerere nouă de aprobare',
      text: u.fullName ?? u.email,
      href: '/admin?tab=ferme',
      createdAt: u.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-6);

  return NextResponse.json({ now: now.toISOString(), items });
}