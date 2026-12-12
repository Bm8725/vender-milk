import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const isAdmin = dbUser.role === 'SUPER_ADMIN';

  const devices = await db.device.findMany({
    where: isAdmin ? undefined : { organizationId: dbUser.organizationId ?? 'none' },
    include: { organization: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(
    devices.map((d) => ({
      id: d.id,
      publicName: d.publicName,
      serialNumber: d.serialNumber,
      city: d.city ?? d.organization?.name ?? null,
      status: d.status,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
      currentTempC: d.currentTempC ?? null,
      currentLevelL: d.currentLevelL ?? null,
      tankCapacityL: d.tankCapacityL,
    }))
  );
}
