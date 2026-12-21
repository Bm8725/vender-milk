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
            Site-ul <strong>vendormilk.online</strong> („Platforma/app web”) este o
            infrastructură digitală operată de{" "}
            <strong>BM • Vendor Milk tech</strong>, cu sediul în Romania,
        
            [contact@vendormilk.online].
          </p>
          <p className="mt-2">
            <strong>Important:</strong> Platforma oferă exclusiv infrastructura
            tehnică (magazin online, sistem de monitorizare IoT și hartă
            interactivă). <strong>BM • Vendor Milk tech. nu are calitatea de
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
            sau lipsa semnalului. Sisteme noastre folosesc cele mai noi tehnologii de criptare al datelor,
             dar nu putem garanta securitatea absolută a datelor transmise prin Internet. Modulele din aparatele vendor dispun de microcontrollere de tip 
            ARM Cortex-M3  cu criptare AES-256 și TLS 1.3 pentru comunicațiile GSM/Internet/GPS modul utilizat SIM767x, firmware compilate cu ARMCC și certificate de securitate digitale.
            Folosim coduri sursa exclusive ale noastre și nu folosim librării open-source cu vulnerabilități cunoscute. De asemenea, app web face 
            uzul celor mai noi tehnologii full stack Next.js  16.4.6 cu versionari git hub si executate de serverele vercel cu SERVER ACTION * Frankfurt, Germany (West) - eu-central-1 - fra1,  versiunea curenta  a app fiind V0.9.13 BETA. 

        
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            4. Inteligenta artificial si modul de utilizare
          </h2>
          <p className="mt-2">
         Platforma utilizeaza inteligenta artificiala pentru o mai buna cooperare intre operatorii de automate si clientii finali. 
         Aceasta inteligenta artificiala este bazata pe modelul Groq AI * bazat pe procesoare dediacte LPU model openai/gpt-oss-120b, care este antrenat pentru a raspunde la intrebari
          legate de produsele si serviciile oferite de VendorMilk. Utilizatorii sunt incurajati sa foloseasca aceasta functie pentru a 
          obtine informatii rapide si precise, dar trebuie sa fie constienti ca raspunsurile oferite sunt generate automat si nu inlocuiesc 
          consultanta profesionala directa cu specialistii nostri. Antrenarea, filtrarea si integrarea modelului nostru de AI apartine noua in totalitate.
        
          </p>
        </section>

       
        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            5. Plăți Online
          </h2>
          <p className="mt-2">
            Tranzacțiile QR efectuate prin Platformă sunt procesate securizat prin{" x2pay.online powered by  "}
            <strong>www.viva.com</strong> în numele Comerciantului, conform
            condițiilor comerciale ale acestuia. Operatorul Platformei nu are acces la datele cardurilor și isi rezeva dreptul sa intervina acolo cand este cazul. Comisionul platformei
            este stipulat in contarctul B2B/B2C dintre comerciant si operatorul platformei. Plata se efectuează direct către Comerciant,
             iar Operatorul Platformei nu răspunde pentru eventuale dispute comerciale sau probleme de livrare.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            6. Proprietate Intelectuală și Date Personale
          </h2>
          <p className="mt-2">
            Software-ul si designul  <strong>VENDORMILK.online</strong> aparțin
            operatorului platformei digitale vendormilk.online cu surse proprii de know-how dar si surse verificate MIT al codurilor sursa.
             Datele cu caracter personal sunt prelucrate
            conform GDPR si conforme cu modulele de securitate ale serverelor noastre. 
            Operatorul platformei nu va folosi datele personale pentru scopuri comerciale sau de marketing fără consimțământul
             explicit al utilizatorului.
             cookie , detalii disponibile în{" "}
            <Link href="/politica-confidentialitate" className="text-emerald-700 underline">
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
