export class SupabaseConfigError extends Error {
  name = 'SupabaseConfigError';
}

// Lanza SupabaseConfigError si falta alguna variable o está vacía.
export function getSupabaseEnv(): { url: string; publishableKey: string } {
  // Nombres literales: Next.js no sustituye accesos dinámicos en el navegador.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new SupabaseConfigError(
      'Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    );
  }

  return { url, publishableKey };
}
