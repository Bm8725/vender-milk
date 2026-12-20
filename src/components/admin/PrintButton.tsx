'use client';

/** src/components/admin/PrintButton.tsx */
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-9 border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
    >
      Tipărește / PDF
    </button>
  );
}