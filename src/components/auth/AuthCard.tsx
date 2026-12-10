/**
 * src/components/auth/AuthCard.tsx
 * Cardul comun pentru paginile de login / înregistrare / așteptare.
 */
export default function AuthCard({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-md'} bg-white rounded-2xl shadow-lg border border-slate-100 p-8`}>
        <div className="text-center mb-6">
          <p className="text-sm font-semibold tracking-wide text-blue-600">vendormilk.online</p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}