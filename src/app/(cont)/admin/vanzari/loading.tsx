/**
 * src/app/(cont)/admin/vanzari/loading.tsx
 * Schelet afișat cât timp se încarcă datele (la schimbarea perioadei, a paginii etc.).
 */
import { ThemeShell } from '@/components/admin/ThemeShell';

export default function Loading() {
  return (
    <ThemeShell>
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-5 sm:px-6 lg:px-8" aria-busy="true">
        <div className="vz-skel mb-6 h-9 w-40" />
        <div className="vz-skel mb-3 h-8 w-56" />
        <div className="vz-skel mb-8 h-4 w-80 max-w-full" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="vz-skel h-24" />
          ))}
        </div>
        <div className="vz-skel mt-8 h-72" />
        <div className="vz-skel mt-6 h-64" />
      </div>
    </ThemeShell>
  );
}