import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Termeni și Condiții | VENDORMILK",
  description:
    "Termenii și condițiile de utilizare a platformei tehnologice vendormilk.online.",
};

export default function TermeniSiConditiiPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 text-slate-800">
      <header className="mb-8 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Termeni și Condiții
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Ultima actualizare: 18 Decembrie 2026 • vendormilk.online
        </p>
      </header>

      <div className="space-y-6 leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            1. Rolul și Operatorul Platformei
          </h2>
          <p className="mt-2">
            Site-ul <strong>vendormilk.online</strong> („Platforma”) este o
            infrastructură digitală operată de{" "}
            <strong>BM • Vendor Milk Ltd.</strong>, cu sediul în [Adresa completă],
            CUI [Cod Fiscal], Nr. Reg. Com. [Nr. Reg. Com.], e-mail{" "}
            [contact@vendormilk.online].
          </p>
          <p className="mt-2">
            <strong>Important:</strong> Platforma oferă exclusiv infrastructura
            tehnică (magazin online, sistem de monitorizare IoT și hartă
            interactivă). <strong>BM • Vendor Milk Ltd. nu are calitatea de
            vânzător sau comerciant</strong> al produselor și echipamentelor
            listate.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            2. Relația cu Comercianții și Fermierii
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Achiziții și Închirieri (B2B/B2C):</strong> Echipamentele
              (automate de lapte, tancuri de răcire) și consumabilele sunt
              comercializate direct de către <strong>Comerciantul Partener</strong>{" "}
              [Numele firmei comerciante sau „menționat în pagina produsului / pe
              factură”].
            </li>
            <li>
              <strong>Facturare, Livrare și Garanție:</strong> Contractul de
              vânzare-cumpărare sau închiriere se încheie direct între Client și
              Comerciant. Comerciantul este singurul responsabil pentru
              emiterea facturilor, livrarea produselor, garanție și retururi.
            </li>
            <li>
              <strong>Rețeaua de Automate:</strong> Laptele comercializat prin
              automatele afișate pe hartă aparține exclusiv fermierilor/operatorilor
              respectivi, care răspund pentru calitatea și igiena produsului.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            3. Serviciile Tehnice și Portalul de Monitorizare
          </h2>
          <p className="mt-2">
            Platforma pune la dispoziția operatorilor de automate un cont de
            administrare (Proprietar și Angajați) pentru vizualizarea datelor
            telemetrice. Operatorul Platformei nu garantează funcționarea
            neîntreruptă a conexiunilor GSM/Internet ale aparatelor și nu
            răspunde pentru pierderi comerciale generate de defecțiuni tehnice
            sau lipsa semnalului.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            4. Plăți Online
          </h2>
          <p className="mt-2">
            Tranzacțiile efectuate prin Platformă sunt procesate securizat prin{" "}
            <strong>Viva.com</strong> în numele Comerciantului, conform
            condițiilor comerciale ale acestuia.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            5. Proprietate Intelectuală și Date Personale
          </h2>
          <p className="mt-2">
            Software-ul, designul și marca <strong>VENDORMILK</strong> aparțin
            operatorului Platformei. Datele cu caracter personal sunt prelucrate
            conform GDPR, detalii disponibile în{" "}
            <Link href="/confidentialitate" className="text-emerald-700 underline">
              Politica de Confidențialitate
            </Link>{" "}
            și{" "}
            <Link href="/politica-cookie" className="text-emerald-700 underline">
              Politica Cookie
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
