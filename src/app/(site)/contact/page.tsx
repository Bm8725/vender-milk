import crypto from 'crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import SiteAnimations from '@/components/site/animations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact | vendormilk.online',
  description: 'Ia legătura cu echipa Vender-MLK pentru consultanță, ofertare sau suport tehnic.',
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ trimis?: string }> }) {
  const params = await searchParams;
  const { data: session } = await auth.getSession();
  const dbUser = session?.user
    ? await db.user.findUnique({ where: { email: session.user.email } })
    : null;

  async function submitContact(formData: FormData) {
    'use server';
    const contactName = (formData.get('contactName') as string)?.trim();
    const contactEmail = (formData.get('contactEmail') as string)?.trim();
    const contactPhone = (formData.get('contactPhone') as string)?.trim();
    const subject = (formData.get('subject') as string)?.trim() || 'Mesaj general';
    const message = (formData.get('message') as string)?.trim();
    const gdprAccepted = formData.get('gdpr') === 'on';

    if (!contactName || !contactEmail || !contactPhone || !message || !gdprAccepted) return;

    const referenceCode = `MSG-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    await db.rfq.create({
      data: {
        referenceCode,
        status: 'NEW',
        organizationId: dbUser?.organizationId ?? null,
        contactName,
        contactEmail,
        contactPhone,
        notes: [`Subiect: ${subject}`, `Mesaj: ${message}`, 'Acord GDPR: Da'].join(' | '),
      },
    });

    redirect('/contact?trimis=1');
  }

  const inputCls = 'w-full rounded-xl border border-slate-900/15 bg-white px-4 py-3 text-sm text-slate-950 placeholder:text-slate-400 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10';
  const labelCls = 'mb-1.5 block text-xs font-semibold tracking-tight text-slate-800';

  return (
    <>
      <SiteAnimations />
      <section className="relative min-h-screen overflow-hidden bg-gradient-to-b from-blue-50/90 via-sky-50/35 to-slate-50/80 pt-12 pb-24 sm:pt-16">
        {/* Halou albastru difuz sus care coboară lin spre formular */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[radial-gradient(ellipse_75%_60%_at_50%_-10%,rgba(37,99,235,0.14),rgba(56,189,248,0.06)_55%,transparent_80%)]"
        />

        <div className="relative mx-auto max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="border-b border-slate-900/10 pb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700/80">Suport &amp; Relații Clienți</p>
            <h1 className="mt-2.5 text-3xl font-bold tracking-[-0.02em] text-slate-950 sm:text-5xl">Intră în legătură cu noi</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
              Ai întrebări despre automatele de lapte, mentenanță sau parteneriate comerciale? Completează formularul, iar echipa noastră îți răspunde rapid.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-5">
              <div className="divide-y divide-slate-900/10 rounded-2xl border border-slate-900/10 bg-white/90 p-6 shadow-xs backdrop-blur-sm sm:p-8">
                <div className="pb-5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Program suport</p>
                  <p className="mt-1.5 text-base font-bold text-slate-950">Luni – Vineri, 08:30 – 17:30</p>
                  <p className="mt-1 text-xs text-slate-500">Răspuns garantat în maxim 24h lucrătoare</p>
                </div>
                <div className="pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Acoperire &amp; Logistică</p>
                  <p className="mt-1.5 text-sm font-semibold text-slate-950">Livrare, instalare și service național</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">Asigurăm punere în funcțiune, instruire operator și piese de schimb din stoc în toată România.</p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950 p-6 text-white shadow-sm sm:p-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Configurare rapidă</p>
                <h2 className="mt-2 text-lg font-bold">Știi deja ce echipamente dorești?</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">Folosește formularul în 3 pași pentru a selecta modelele și cantitățile din catalog.</p>
                <Link href="/cerere-oferta" className="mt-5 inline-flex items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-slate-100">Mergi la Cere ofertă →</Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              {params.trimis === '1' ? (
                <div className="space-y-5 rounded-2xl border border-slate-900/15 bg-white p-8 shadow-xs sm:p-10">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Mesaj trimis
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">Îți mulțumim pentru mesaj!</h2>
                  <p className="text-sm leading-relaxed text-slate-600">Solicitarea ta a ajuns la echipa noastră. Te vom contacta în cel mai scurt timp posibil pe email sau telefonic.</p>
                  <div className="border-t border-slate-900/10 pt-5">
                    <Link href="/contact" className="inline-block rounded-xl border border-slate-900/15 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50">Trimite un alt mesaj</Link>
                  </div>
                </div>
              ) : (
                <form action={submitContact} className="space-y-5 rounded-2xl border border-slate-900/10 bg-white/95 p-6 shadow-sm backdrop-blur-sm sm:p-8">
                  <div>
                    <h2 className="text-lg font-bold text-slate-950">Trimite-ne un mesaj</h2>
                    <p className="text-xs text-slate-500">Toate câmpurile marcate cu * sunt obligatorii.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><label className={labelCls}>Nume și prenume *</label><input name="contactName" required defaultValue={dbUser?.fullName ?? ''} placeholder="Ex: Andrei Popescu" className={inputCls} /></div>
                    <div><label className={labelCls}>Telefon *</label><input name="contactPhone" type="tel" required defaultValue={dbUser?.phone ?? ''} placeholder="0765 000 000" className={inputCls} /></div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><label className={labelCls}>Email *</label><input name="contactEmail" type="email" required defaultValue={dbUser?.email ?? ''} placeholder="nume@companie.ro" className={inputCls} /></div>
                    <div>
                      <label className={labelCls}>Subiect</label>
                      <select name="subject" className={inputCls}>
                        <option value="Informații produse">Informații produse / automate</option>
                        <option value="Suport tehnic & Service">Suport tehnic &amp; Service</option>
                        <option value="Parteneriat / Distribuție">Parteneriat / Distribuție</option>
                        <option value="Altele">Alte întrebări</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Mesajul tău *</label>
                    <textarea name="message" rows={5} required placeholder="Scrie aici detalii despre întrebarea sau proiectul tău..." className={inputCls} />
                  </div>
                  <div className="flex flex-col gap-4 border-t border-slate-900/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex max-w-sm cursor-pointer select-none items-start gap-2.5 text-xs text-slate-600">
                      <input type="checkbox" name="gdpr" required className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-950" />
                      <span>Sunt de acord cu prelucrarea datelor conform <Link href="/confidentialitate" className="font-semibold text-slate-950 underline underline-offset-2">Politicii de confidențialitate</Link>. *</span>
                    </label>
                    <button type="submit" className="shrink-0 rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">Trimite mesajul</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
