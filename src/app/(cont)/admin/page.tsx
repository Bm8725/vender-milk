/**
 * src/app/(cont)/admin/page.tsx
 */

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { CreateDeviceForm } from '@/components/dashboard/forms';
import LogoutButton from '../cont/LogoutButton';

export default async function AdminPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  const dbUser = await db.user.findUnique({
    where: { email: session.user.email },
  });

  // Protecție: doar SUPER_ADMIN are voie aici
  if (!dbUser || dbUser.role !== 'SUPER_ADMIN') {
    redirect('/cont');
  }

  // Luăm toate fermele și toate automatele din sistem
  const organizations = await db.organization.findMany({
    orderBy: { name: 'asc' },
  });

  const devices = await db.device.findMany({
    include: { organization: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Panou Super Admin</h1>
          <p className="text-xs text-slate-500">Administrare Globală • {dbUser.email}</p>
        </div>
        <LogoutButton />
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Formularul din forms.tsx pentru a crea automate noi */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Adaugă un Automat Nou (Vender)</h2>
          <CreateDeviceForm
            organizations={organizations.map((o) => ({ id: o.id, name: o.name }))}
          />
        </div>

        {/* Lista tuturor automatelor din sistem */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Toate Automatele ({devices.length})
          </h2>
          {devices.length === 0 ? (
            <p className="text-sm text-slate-500">Nu există niciun automat creat încă.</p>
          ) : (
            <div className="space-y-3">
              {devices.map((d) => (
                <div key={d.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{d.publicName}</p>
                    <p className="text-xs text-slate-500">
                      S/N: {d.serialNumber} • Fermă: {d.organization?.name ?? 'Nealocat'}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
