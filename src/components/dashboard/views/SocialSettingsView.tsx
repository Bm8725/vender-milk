/**
 * src/components/dashboard/views/SocialSettingsView.tsx
 * Componentă de server, doar conținutul (fără meniu lateral): o legi în pagina de admin.
 * Formularul e simplu, fără JavaScript în browser: comutatoarele sunt checkbox-uri stilizate cu CSS.
 */
import { Card, CardHeader, btn, inputCls } from '@/components/dashboard/ui';
import PendingButton from '@/components/dashboard/PendingButton';
import { getAllSocialLinks, NETWORKS } from '@/lib/social';
import { saveSocialLinks } from '@/app/(cont)/admin/social/actions';

export default async function SocialSettingsView() {
  const links = await getAllSocialLinks();
  const byId = Object.fromEntries(links.map((l) => [l.network, l]));
  const activeCount = links.filter((l) => l.enabled && l.url).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Rețele sociale</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pornește sau oprește fiecare rețea și setează linkul. Apar în footerul site-ului, sub adresă.
        </p>
      </div>

      <form action={saveSocialLinks}>
        <Card>
          <CardHeader
            title="Iconițe în footer"
            hint={activeCount > 0 ? `${activeCount} afișate acum` : 'Nicio rețea afișată acum'}
          />

          <ul className="divide-y divide-slate-100">
            {NETWORKS.map((n) => {
              const cur = byId[n.id];
              return (
                <li key={n.id} className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor={`${n.id}_url`} className="text-sm font-semibold text-slate-900">
                      {n.label}
                    </label>

                    <label className="relative inline-flex cursor-pointer items-center gap-3 text-xs font-medium text-slate-600">
                      <input
                        type="checkbox"
                        name={`${n.id}_enabled`}
                        defaultChecked={cur?.enabled ?? false}
                        className="peer sr-only"
                      />
                      <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600" />
                      <span>Afișat în footer</span>
                    </label>
                  </div>

                  <input
                    id={`${n.id}_url`}
                    name={`${n.id}_url`}
                    type="url"
                    inputMode="url"
                    defaultValue={cur?.url ?? ''}
                    placeholder={n.placeholder}
                    className={inputCls}
                  />
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Sunt acceptate doar linkuri https:// de pe domeniul rețelei respective.
            </p>
            <PendingButton className={`${btn.primary} w-full justify-center sm:w-auto`} pendingText="Se salvează…">
              Salvează
            </PendingButton>
          </div>
        </Card>
      </form>
    </div>
  );
}