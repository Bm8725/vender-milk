/**
 * src/app/(cont)/cont/page.tsx
 */

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import LogoutButton from './LogoutButton';
import { DeviceSettingsForm, RotateKeyPanel } from '@/components/dashboard/forms';

export default async function ContPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect('/login');

  // 1. Căutăm sau creăm user-ul automat
  const dbUser = await db.user.upsert({
    where: { email: session.user.email },
    update: { fullName: session.user.name || undefined },
    create: {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.name || 'Partener Nou',
      role: 'ORG_OWNER',
    },
    include: {
      organization: {
        include: { devices: true, orders: true, users: true },
      },
    },
  });

  // 2. Dacă ești tu (SUPER_ADMIN), te trimite automat în panoul tău
  if (dbUser.role === 'SUPER_ADMIN') {
    redirect('/admin');
  }

  // Acțiune automată: Creare Fermă (pentru fermier nou)
  async function createFarm(formData: FormData) {
    'use server';
    const name = formData.get('name') as string;
    const cui = formData.get('cui') as string;
    if (!name) return;

    const org = await db.organization.create({
      data: {
        name,
        cui: cui || null,
        billingEmail: dbUser.email,
      },
    });

    await db.user.update({
      where: { id: dbUser.id },
      data: { organizationId: org.id, role: 'ORG_OWNER' },
    });

    revalidatePath('/cont');
  }

  // Acțiune automată: Invitare Angajat (doar pentru ORG_OWNER)
  async function inviteEmployee(formData: FormData) {
    'use server';
    const email = (formData.get('email') as string)?.trim().toLowerCase();
    if (!email || !dbUser.organizationId) return;

    await db.user.upsert({
      where: { email },
      update: {
        organizationId: dbUser.organizationId,
        role: 'ORG_OPERATOR',
      },
      create: {
        email,
        organizationId: dbUser.organizationId,
        role: 'ORG_OPERATOR',
      },
    });

    revalidatePath('/cont');
  }

  // 3. Dacă fermierul nu și-a pus încă numele fermei, îi arătăm formularul automat
  if (!dbUser.organization) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h1 className="text-xl font-bold text-slate-900">Configurează-ți Ferma / Firma</h1>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Completează datele pentru a-ți gestiona automatele de lapte.
          </p>

          <form action={createFarm} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nume Fermă / Firmă *</label>
              <input
                name="name"
                required
                placeholder="Ex: Ferma Lactate Bio SRL"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CUI (opțional)</label>
              <input
                name="cui"
                placeholder="Ex: RO12345678"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm"
            >
              Salvează și continuă
            </button>
          </form>
        </div>
      </div>
    );
  }

  const devices = dbUser.organization.devices;
  const isOwner = dbUser.role === 'ORG_OWNER';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{dbUser.organization.name}</h1>
          <p className="text-xs text-slate-500">
            {isOwner ? 'Proprietar Fermă' : 'Operator Teren'} • {dbUser.email}
          </p>
        </div>
        <LogoutButton />
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Carduri Sumar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p className="text-sm text-slate-500">Automate Active</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{devices.length}</p>
          </div>

          {isOwner && (
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p className="text-sm text-slate-500">Comenzi & Facturi</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {dbUser.organization.orders.length}
              </p>
            </div>
          )}

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p className="text-sm text-slate-500">Nivel Acces</p>
            <p className="text-lg font-semibold text-blue-600 mt-2">
              {isOwner ? 'Administrator Fermă' : 'Operator (Doar Tehnic)'}
            </p>
          </div>
        </div>

        {/* Lista Vendere + Formulare Setări din Dashboard */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Automatele fermei (IoT)</h2>
          {devices.length === 0 ? (
            <p className="text-sm text-slate-500">Niciun vender asociat încă acestei ferme.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {devices.map((d) => (
                <div key={d.id} className="p-5 rounded-2xl border border-slate-200 space-y-6">
                  <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                    <div>
                      <p className="font-semibold text-lg text-slate-900">{d.publicName}</p>
                      <p className="text-xs text-slate-500">S/N: {d.serialNumber}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                        {d.status}
                      </span>
                      <p className="text-sm font-medium mt-1">
                        {d.currentTempC ?? '--'} °C • {d.currentLevelL ?? '--'} L
                      </p>
                    </div>
                  </div>

                  {/* Formularele tale din components/dashboard/forms.tsx */}
                  {isOwner && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-800 mb-3">Setări Automat</h3>
                        <DeviceSettingsForm
                          deviceId={d.id}
                          defaults={{
                            publicName: d.publicName,
                            city: d.city ?? null,
                            address: d.address ?? null,
                            milkPricePerLiter: d.milkPricePerLiter ? Number(d.milkPricePerLiter) : null,
                            isPublicOnMap: Boolean(d.isPublicOnMap),
                          }}
                        />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-800 mb-3">Securitate & Cheie API</h3>
                        <RotateKeyPanel deviceId={d.id} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Secțiune Echipă — O vede DOAR Proprietarul (Owner), nu și Angajatul */}
        {isOwner && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Echipa fermei (Angajați)</h2>
            <p className="text-xs text-slate-500 mb-4">
              Adaugă email-ul angajatului. Când își va face cont cu acel email, va intra automat în ferma ta.
            </p>

            <form action={inviteEmployee} className="flex gap-2 max-w-md mb-4">
              <input
                type="email"
                name="email"
                required
                placeholder="email.angajat@gmail.com"
                className="flex-1 px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800"
              >
                Adaugă
              </button>
            </form>

            <div className="space-y-2">
              {dbUser.organization.users.map((member) => (
                <div key={member.id} className="flex justify-between text-sm py-2 border-t border-slate-100">
                  <span>{member.email}</span>
                  <span className="text-slate-500">{member.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
