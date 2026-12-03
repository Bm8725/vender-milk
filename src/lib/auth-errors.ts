/**
 * src/lib/auth-errors.ts
 * Mesaje de eroare în română pentru formularele de autentificare.
 */
type AuthError = { code?: string; message?: string } | null | undefined;

export function mesajEroare(error: AuthError, fallback: string): string {
  if (!error) return fallback;
  const text = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();

  if (text.includes('invalid_credentials')) return 'Email sau parolă incorectă.';
  if (text.includes('already') || text.includes('exists')) return 'Există deja un cont cu acest email. Încearcă să te autentifici.';
  if (text.includes('invalid') && text.includes('password')) return 'Email sau parolă incorectă.';
  if (text.includes('invalid_email_or_password')) return 'Email sau parolă incorectă.';
  if (text.includes('invalid origin')) return 'Domeniu neautorizat. Deschide aplicația pe localhost:3000.';
  if (text.includes('verify') || text.includes('verification')) return 'Confirmă mai întâi adresa de email (verifică și Spam).';
  if (text.includes('too_many') || text.includes('rate')) return 'Prea multe încercări. Așteaptă puțin și reîncearcă.';
  if (text.includes('password') && (text.includes('short') || text.includes('length'))) return 'Parola este prea scurtă (minim 8 caractere).';
  return error.message || fallback;
}