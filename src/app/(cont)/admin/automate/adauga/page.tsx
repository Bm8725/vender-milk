import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { PageHeader } from '@/components/dashboard/ui';
import AddDeviceWizard from '@/components/dashboard/AddDeviceWizard';

export default async function AdminAdaugaAutomatPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) redirect('/login');

  const dbUser = await db.user.findUnique({ where: { email: session.user.email } });
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') redirect('/cont');

  // Luăm firmele (inclusiv isSuspended, cerut de AddDeviceWizard)
  const organizations = await db.organization.findMany({
    select: { id: true, name: true, isSuspended: true },
    orderBy: { name: 'asc' },
  });

  // Sugerăm automat următoarea serie (ex: VMLK-00143)
  const lastDevice = await db.device.findFirst({
    where: { serialNumber: { startsWith: 'VMLK-' } },
    orderBy: { serialNumber: 'desc' },
    select: { serialNumber: true },
  });

  let nextNum = 1;
  if (lastDevice) {
    const parsed = parseInt(lastDevice.serialNumber.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed)) nextNum = parsed + 1;
  }
  const suggestedSerial = `VMLK-${String(nextNum).padStart(5, '0')}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <PageHeader
          back={{ href: '/admin/automate', label: 'Înapoi la automate' }}
          title="Adaugă Automat Nou"
          subtitle="Înregistrare în rețea, alocare fermă și generare cod de activare"
        />

        <AddDeviceWizard
          organizations={organizations}
          suggestedSerial={suggestedSerial}
        />
      </main>
    </div>
  );
}
