/**
 * src/app/(site)/despre/page.tsx
 * Pagina Despre Noi: tehnologia din spatele platformei (aparat, conexiune, cloud, portal, hartă, plăți, AI).
 * Datele firmei vin din src/lib/legal.ts. Conținut static, fără apeluri la baza de date.
 * Animațiile sunt doar CSS (plus Reveal pentru apariția la derulare) și se opresc la „reduce motion".
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';
import { Icon, type IconName } from '@/components/site/icons';
import SiteAnimations from '@/components/site/animations';
import Reveal from '@/components/site/Reveal';

export const metadata: Metadata = {
  title: 'Despre Noi | vendormilk.online',
  description:
    'Cum e construită platforma: module electronice proprii, comunicații criptate, cloud în UE, portal de monitorizare, hartă publică, plăți prin QR și asistent AI pentru automatele de lapte.',
};

// Versiunea afișată pe pagină: o schimbi aici, la fiecare lansare.
const APP_VERSION = 'V0.9.13 BETA';

const eyebrow = 'text-xs font-semibold uppercase tracking-wider text-emerald-700';
const h2 = 'mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl';

/** Animații proprii paginii: pachetul de date care circulă prin flux și nodurile care pulsează pe rând */
const PAGE_CSS = `
@keyframes vm-travel-x{0%{left:0;opacity:0}8%{opacity:1}92%{opacity:1}100%{left:calc(100% - 8px);opacity:0}}
@keyframes vm-travel-y{0%{top:0;opacity:0}8%{opacity:1}92%{opacity:1}100%{top:calc(100% - 8px);opacity:0}}
@keyframes vm-node{0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,0)}50%{box-shadow:0 0 0 9px rgba(16,185,129,.16)}}
.vm-pkt-x{animation:vm-travel-x 4s linear infinite}
.vm-pkt-y{animation:vm-travel-y 4s linear infinite}
.vm-node{animation:vm-node 4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.vm-pkt-x,.vm-pkt-y{animation:none;opacity:0}.vm-node{animation:none}}
`;

/* ---------- Fluxul datelor ---------- */

const flow: { icon: IconName; title: string; sub: string; delay: string }[] = [
  { icon: 'machine', title: 'Aparatul', sub: 'Modul ARM Cortex-M3', delay: '0.4s' },
  { icon: 'pulse', title: 'Conexiunea', sub: 'GSM · AES-256 · TLS 1.3', delay: '1.4s' },
  { icon: 'box', title: 'Cloudul', sub: 'Vercel · Frankfurt (UE)', delay: '2.4s' },
  { icon: 'map', title: 'Portalul și harta', sub: 'Proprietari, angajați, clienți', delay: '3.4s' },
];

/* ---------- Cele patru straturi ---------- */

const layers: { n: string; title: string; text: string; points: string[] }[] = [
  {
    n: '1',
    title: 'Aparatul',
    text: 'Inima fiecărui automat este un modul electronic cu microcontroler ARM Cortex-M3. Firmware-ul este scris de noi, compilat cu ARMCC și însoțit de certificate digitale de securitate. Modulul citește senzorii, comandă vânzarea și raportează starea aparatului către platformă.',
    points: [
      'Temperatura din tanc, nivelul de lapte și starea ușii, măsurate continuu',
      'Evidența ultimei igienizări, păstrată pentru fiecare aparat',
      'Alerte generate direct din valorile citite, de exemplu temperatură ridicată sau ușă deschisă prea mult',
      'Comenzi primite de la platformă, inclusiv oprirea aparatului',
    ],
  },
  {
    n: '2',
    title: 'Conexiunea',
    text: 'Un modem SIM767x leagă aparatul de platformă prin GSM și Internet și raportează poziția prin GPS. Comunicația este criptată cu AES-256 și TLS 1.3. Fiecare aparat are propria cheie secretă, pe care platforma o păstrează doar sub formă de amprentă criptografică (hash), iar punerea în funcțiune se face cu un cod de asociere cu valabilitate limitată.',
    points: [
      'Cheie secretă proprie pentru fiecare aparat',
      'Cod de asociere la punerea în funcțiune a modulului',
      'Nivelul semnalului și versiunea modulului, vizibile în portal',
    ],
  },
  {
    n: '3',
    title: 'Cloudul',
    text: 'Aplicația web este construită cu Next.js și rulează pe serverele Vercel din Frankfurt, în Uniunea Europeană. Codul este versionat în Git, iar datele sunt păstrate într-o bază de date PostgreSQL. Acțiunile sensibile din administrare sunt verificate din nou pe server, la fiecare execuție, nu doar în interfață.',
    points: [
      'Găzduire în Uniunea Europeană',
      'Cod versionat, cu lansări controlate',
      'Verificarea drepturilor pe server, la fiecare acțiune de administrare',
    ],
  },
  {
    n: '4',
    title: 'Portalul și harta',
    text: 'Operatorii folosesc un portal cu conturi pe roluri, iar clienții găsesc automatele pe o hartă publică. Totul se actualizează din aceleași date, deci ce vede fermierul în portal este aceeași informație din care se construiește harta rețelei.',
    points: [
      'Proprietar și angajați, cu drepturi diferite',
      'Hartă publică cu starea și prețul fiecărui automat',
      'Reîmprospătare automată a datelor din portal',
    ],
  },
];

/* ---------- Ce măsurăm și ce vezi în portal ---------- */

const telemetry: { icon: IconName; title: string; text: string }[] = [
  { icon: 'thermo', title: 'Temperatura', text: 'Măsurată continuu, cu istoric în portal și alertă când iese din parametri.' },
  { icon: 'drop', title: 'Nivelul de lapte', text: 'Litrii rămași din capacitatea tancului, ca să știi când trebuie să reumpli.' },
  { icon: 'bell', title: 'Ușa și alertele', text: 'Semnal imediat când ușa rămâne deschisă sau când apare o eroare critică.' },
  { icon: 'shield', title: 'Igienizarea', text: 'Data ultimei igienizări, ținută în evidență pentru fiecare aparat.' },
  { icon: 'pulse', title: 'Semnal și poziție', text: 'Nivelul semnalului GSM și poziția raportată de modulul GPS.' },
  { icon: 'machine', title: 'Versiuni software', text: 'Versiunea firmware-ului aparatului și a modulului de comunicații.' },
  { icon: 'card', title: 'Vânzările', text: 'Litri și sumă pentru fiecare vânzare, grupate pe zile și pe aparate.' },
  { icon: 'wrench', title: 'Service și facturi', text: 'Jurnal de service și revizii, plus facturile atașate fiecărui aparat.' },
];

/* ---------- Control pe trei niveluri ---------- */

const levels: { title: string; text: string }[] = [
  { title: 'Platformă', text: 'Oprirea generală oprește toate automatele din toate fermele.' },
  { title: 'Fermă', text: 'Suspendarea unei ferme oprește toate automatele ei, fără să atingă celelalte ferme.' },
  { title: 'Automat', text: 'Controlul de pe pagina aparatului oprește un singur automat.' },
];

/* ---------- Acces și protecția datelor ---------- */

const access: { title: string; text: string }[] = [
  {
    title: 'Roluri cu drepturi limitate',
    text: 'Proprietarul vede aparatele, vânzările, comenzile, facturile și își gestionează echipa. Angajatul vede doar partea tehnică: stare, nivel, temperatură și alerte.',
  },
  {
    title: 'Invitații cu link temporar',
    text: 'Angajații se adaugă prin invitație trimisă pe email, cu link care expiră. Platforma păstrează doar amprenta linkului, nu linkul în sine.',
  },
  {
    title: 'Chei separate pe aparat',
    text: 'Fiecare aparat comunică cu propria cheie secretă. Dacă un aparat este scos din uz, cheia lui nu afectează restul rețelei.',
  },
  {
    title: 'Verificări pe server',
    text: 'Drepturile se verifică pe server la fiecare acțiune de administrare, inclusiv ștergeri și opriri, nu doar prin ce arată interfața.',
  },
];

/* ---------- Specificații ---------- */

const specs: [string, string][] = [
  ['Microcontroler', 'ARM Cortex-M3'],
  ['Comunicații', 'GSM, Internet și GPS (modul SIM767x)'],
  ['Criptare', 'AES-256 și TLS 1.3'],
  ['Firmware', 'Propriu, compilat cu ARMCC, cu certificate digitale de securitate'],
  ['Aplicație web', 'Next.js, cod versionat în Git'],
  ['Bază de date', 'PostgreSQL'],
  ['Găzduire', 'Vercel, regiunea Frankfurt (UE)'],
  ['Hartă', 'Mapbox, cu căutare, traseu și navigare'],
  ['Plăți', 'QR, prin x2pay.online powered by Viva.com'],
  ['Stadiu', `Versiune beta, ${APP_VERSION}`],
];

const goodToKnow: { title: string; text: string }[] = [
  {
    title: 'Securitate',
    text: 'Folosim criptare și comunicații securizate, dar nicio transmisie prin Internet nu poate fi garantată ca fiind sigură în mod absolut.',
  },
  {
    title: 'Conexiunea aparatelor',
    text: 'Monitorizarea depinde de semnalul GSM și de conexiunea la Internet a fiecărui aparat. Nu putem garanta o funcționare neîntreruptă a acestora.',
  },
  {
    title: 'Plățile',
    text: 'Nu avem acces la datele cardurilor. Plata merge direct către comerciant, prin procesatorul de plăți.',
  },
  {
    title: 'Datele tale',
    text: 'Datele personale sunt prelucrate conform GDPR și nu le folosim în scopuri comerciale sau de marketing fără acordul tău explicit.',
  },
];

export default function DesprePage() {
  return (
    <main className="text-slate-800">
      <SiteAnimations />
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />

      {/* ============ HERO ============ */}
      <header className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white">
        <div className="vm-blob pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" aria-hidden="true" />
        <div className="vm-blob pointer-events-none absolute -right-16 top-24 h-80 w-80 rounded-full bg-sky-100/60 blur-3xl [animation-delay:-5s]" aria-hidden="true" />

        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <div className="vm-fade-up flex flex-wrap items-center gap-3">
            <p className={eyebrow}>Despre {LEGAL.brand}</p>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              <span className="relative flex h-2 w-2">
                <span className="vm-ring absolute inset-0 rounded-full bg-amber-400/70" />
                <span className="relative h-2 w-2 rounded-full bg-amber-500" />
              </span>
              Versiune beta
            </span>
          </div>

          <h1
            className="vm-fade-up mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl"
            style={{ '--d': '120ms' } as React.CSSProperties}
          >
            Tehnologie proprie, de la modulul din aparat până la{' '}
            <span className="vm-gradient-text">ecranul fermierului</span>
          </h1>

          <div className="vm-fade-up mt-6 max-w-3xl space-y-4 text-base leading-relaxed text-slate-600" style={{ '--d': '240ms' } as React.CSSProperties}>
            <p>
              <strong className="text-slate-900">vendormilk.online</strong> este platforma digitală operată de{' '}
              <strong className="text-slate-900">{LEGAL.companyName}</strong>. Dezvoltăm infrastructura tehnică din
              spatele rețelelor de automate de lapte proaspăt: electronica din aparat, comunicațiile, sistemul de
              monitorizare, magazinul online și harta publică.
            </p>
            <p>
              Rolul nostru este tehnologic. Echipamentele, consumabilele și piesele de schimb sunt furnizate de
              comercianții parteneri, iar laptele vândut prin automate aparține fermierilor și operatorilor lor, care
              răspund pentru calitatea și igiena produsului. Noi construim și operăm infrastructura care leagă toate
              aceste părți într-un singur sistem.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* ============ FLUXUL DATELOR ============ */}
        <section className="py-14" aria-labelledby="flux-title">
          <Reveal>
            <p className={eyebrow}>Fluxul datelor</p>
            <h2 id="flux-title" className={h2}>
              De la senzor la ecran, criptat pe tot drumul
            </h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Fiecare valoare citită de aparat ajunge în contul operatorului prin patru etape. Mai jos vezi drumul unui
              semnal, de la modulul din automat până la portal și hartă.
            </p>
          </Reveal>

          <Reveal delay={120}>
            <div className="relative mt-10 grid gap-8 md:grid-cols-4 md:gap-4">
              {/* Șina verticală (mobil) */}
              <span aria-hidden="true" className="absolute bottom-6 left-6 top-6 w-px bg-slate-200 md:hidden">
                <span className="vm-pkt-y absolute -left-[3.5px] h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_2px_rgba(16,185,129,0.5)]" />
              </span>
              {/* Șina orizontală (desktop) */}
              <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-6 hidden h-px bg-slate-200 md:block">
                <span className="vm-pkt-x absolute -top-[3.5px] h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_2px_rgba(16,185,129,0.5)]" />
              </span>

              {flow.map((f) => (
                <div key={f.title} className="relative flex items-start gap-4 md:flex-col md:items-center md:gap-3 md:text-center">
                  <span
                    className="vm-node relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-white text-emerald-700 shadow-sm"
                    style={{ animationDelay: f.delay }}
                  >
                    <Icon name={f.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 pt-1 md:pt-0">
                    <p className="text-sm font-semibold text-slate-900">{f.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{f.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ============ CELE PATRU STRATURI ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="straturi-title">
          <Reveal>
            <p className={eyebrow}>Arhitectura</p>
            <h2 id="straturi-title" className={h2}>
              Cum e construită platforma
            </h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Patru straturi care lucrează împreună. Fiecare are o sarcină clară, iar între ele datele circulă criptat.
            </p>
          </Reveal>

          <ol className="mt-10 space-y-0">
            {layers.map((l, i) => (
              <li key={l.n} className="relative flex gap-5 pb-10 last:pb-0">
                {i < layers.length - 1 && (
                  <span aria-hidden="true" className="absolute left-5 top-11 h-[calc(100%-2.75rem)] w-px bg-slate-200" />
                )}
                <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                  {l.n}
                </span>
                <Reveal delay={60} className="min-w-0 flex-1 pt-1">
                  <h3 className="text-lg font-semibold text-slate-900">{l.title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{l.text}</p>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {l.points.map((p) => (
                      <li key={p} className="flex gap-2.5 text-sm text-slate-700">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                          <Icon name="check" className="h-3 w-3" />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* ============ CE VEZI ÎN PORTAL ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="portal-title">
          <Reveal>
            <p className={eyebrow}>Monitorizare</p>
            <h2 id="portal-title" className={h2}>
              Ce măsurăm și ce vezi în portal
            </h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Datele nu rămân în aparat. Ele ajung în contul operatorului, unde pot fi urmărite de pe telefon sau de pe
              calculator, fără să fii la fermă.
            </p>
          </Reveal>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {telemetry.map((t, i) => (
              <li key={t.title}>
                <Reveal delay={(i % 4) * 90} className="h-full">
                  <article className="group h-full rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-md">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                      <Icon name={t.icon} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">{t.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t.text}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* ============ CONTROL PE TREI NIVELURI ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="control-title">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <Reveal dir="left">
              <p className={eyebrow}>Control</p>
              <h2 id="control-title" className={h2}>
                Oprire pe trei niveluri independente
              </h2>
              <p className="mt-3 text-slate-600">
                Un automat funcționează doar dacă toate cele trei niveluri îl permit. Nivelurile nu se suprascriu: după
                o repornire generală, un aparat oprit individual rămâne oprit. Așa poți interveni exact acolo unde e
                nevoie, fără efecte în restul rețelei.
              </p>
            </Reveal>

            <Reveal dir="right" delay={100}>
              <ol className="space-y-3">
                {levels.map((l, i) => (
                  <li
                    key={l.title}
                    className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-200 hover:shadow-sm"
                    style={{ marginLeft: `${i * 1.25}rem` }}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{l.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600">{l.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* ============ ACCES ȘI PROTECȚIA DATELOR ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="acces-title">
          <Reveal>
            <p className={eyebrow}>Acces și protecție</p>
            <h2 id="acces-title" className={h2}>
              Fiecare persoană vede doar ce are nevoie
            </h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Accesul la date este organizat pe roluri și verificat pe server. Iată ce stă în spatele conturilor și al
              aparatelor.
            </p>
          </Reveal>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {access.map((a, i) => (
              <li key={a.title}>
                <Reveal delay={(i % 2) * 100} className="h-full">
                  <article className="h-full rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="text-sm font-semibold text-slate-900">{a.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{a.text}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* ============ HARTĂ ȘI PLĂȚI ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="harta-title">
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal dir="left" className="h-full">
              <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon name="map" className="h-5 w-5" />
                </span>
                <h2 id="harta-title" className="mt-4 text-xl font-semibold text-slate-900">
                  Harta publică a rețelei
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Clienții pot căuta automatele după oraș, stradă sau nume, pot filtra după localitate și pot afla
                  cel mai apropiat automat, dacă îți dai acordul pentru folosirea locației. Pentru fiecare automat se
                  vede prețul pe litru și starea: disponibil, în igienizare, stoc epuizat sau indisponibil.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Harta calculează traseul până la automat și deschide navigarea în aplicația de hărți de pe telefon.
                </p>
                <Link
                  href="/retea"
                  className="group mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Deschide harta live <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              </article>
            </Reveal>

            <Reveal dir="right" delay={100} className="h-full">
              <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon name="card" className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-xl font-semibold text-slate-900">Plăți și comenzi</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  La automat, plata se face prin cod QR, procesată în siguranță de x2pay.online, powered by Viva.com,
                  în numele comerciantului. Banii ajung direct la comerciant, iar noi nu avem acces la datele cardului.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  În magazinul online, comenzile pot fi plătite cu cardul sau ramburs. Sumele se calculează pe server în
                  momentul comenzii, iar pagina de confirmare rămâne disponibilă și pentru clienții fără cont.
                </p>
              </article>
            </Reveal>
          </div>
        </section>

        {/* ============ FIȘA TEHNICĂ ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="specs-title">
          <Reveal>
            <p className={eyebrow}>Specificații</p>
            <h2 id="specs-title" className={h2}>
              Fișa tehnică, pe scurt
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <dl className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {specs.map(([k, v]) => (
                <div key={k} className="grid gap-1 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="text-sm font-medium text-slate-500">{k}</dt>
                  <dd className="text-sm font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>

        {/* ============ ASISTENTUL AI ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="ai-title">
          <Reveal dir="scale">
            <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-8">
              <div className="vm-blob pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" aria-hidden="true" />
              <div className="relative">
                <p className={eyebrow}>Inteligență artificială</p>
                <h2 id="ai-title" className={h2}>
                  Un asistent care răspunde la întrebări despre produse și servicii
                </h2>
                <div className="mt-4 max-w-3xl space-y-4 text-sm leading-relaxed text-slate-700">
                  <p>
                    Asistentul AI îi ajută pe operatorii de automate și pe clienții finali să obțină rapid informații
                    despre produsele și serviciile VendorMilk, ca între ei și echipa noastră să existe o cooperare mai
                    simplă și mai rapidă. Rulează pe modelul <strong>openai/gpt-oss-120b</strong>, pe procesoare
                    dedicate <strong>LPU</strong> de la <strong>Groq</strong>, gândite pentru răspunsuri rapide.
                  </p>
                  <p>
                    Filtrarea răspunsurilor și integrarea în platformă sunt dezvoltate de noi. Răspunsurile sunt
                    generate automat și <strong>nu înlocuiesc consultanța directă</strong> a specialiștilor noștri.
                    Pentru o decizie importantă, de exemplu alegerea unei configurații sau dimensionarea unei investiții,
                    scrie-ne sau sună-ne.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ============ STADIUL PLATFORMEI ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="beta-title">
          <Reveal>
            <p className={eyebrow}>Stadiul platformei</p>
            <h2 id="beta-title" className={h2}>
              O platformă aflată în dezvoltare activă
            </h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Platforma se află în versiune beta ({APP_VERSION}). Asta înseamnă că funcțiile de bază sunt folosite zilnic,
              dar interfața și unele detalii se ajustează constant, pe baza observațiilor primite de la fermieri și
              operatori. Dacă observi ceva care nu funcționează cum te aștepți, scrie-ne: fiecare semnal ne ajută să
              îmbunătățim sistemul.
            </p>
          </Reveal>
        </section>

        {/* ============ BINE DE ȘTIUT ============ */}
        <section className="border-t border-slate-200 py-14" aria-labelledby="stiut-title">
          <Reveal>
            <h2 id="stiut-title" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Bine de știut
            </h2>
          </Reveal>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {goodToKnow.map((g, i) => (
              <li key={g.title}>
                <Reveal delay={(i % 2) * 100} className="h-full">
                  <article className="h-full rounded-2xl border border-slate-200 bg-white p-5">
                    <h3 className="text-sm font-semibold text-slate-900">{g.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{g.text}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-slate-600">
            Detalii despre datele personale găsești în{' '}
            <Link href="/politica-confidentialitate" className="font-medium text-emerald-700 underline underline-offset-2">
              Politica de confidențialitate
            </Link>{' '}
            și în{' '}
            <Link href="/politica-cookie" className="font-medium text-emerald-700 underline underline-offset-2">
              Politica cookie
            </Link>
            .
          </p>
        </section>

        {/* ============ CTA ============ */}
        <section className="pb-16">
          <Reveal dir="scale">
            <div className="rounded-2xl border border-slate-200 bg-slate-900 px-6 py-8 text-white sm:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Vrei să îți conectezi sau să extinzi rețeaua?</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Explorează catalogul sau trimite-ne o cerere de ofertă pentru automate și telemetrie.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/produse"
                    className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-emerald-500"
                  >
                    Vezi Catalogul
                  </Link>
                  <Link
                    href="/contact"
                    className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:-translate-y-0.5 hover:bg-slate-800"
                  >
                    Contactează-ne
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </main>
  );
}