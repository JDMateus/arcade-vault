import { connection } from 'next/server';
import { getSupabaseEnv, SupabaseConfigError } from '@/lib/supabase/env';

type HealthResponse =
  { status: 'ok' } | { status: 'error'; code: 'CONFIG' | 'UNREACHABLE' };

const TIMEOUT_MS = 5000;

export async function GET() {
  // Fuera de try/catch: detiene el prerender para no congelar el resultado.
  await connection();

  const health = await checkSupabase();
  return Response.json(health, { status: health.status === 'ok' ? 200 : 503 });
}

async function checkSupabase(): Promise<HealthResponse> {
  try {
    const { url, publishableKey } = getSupabaseEnv();
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return { status: 'ok' };

    console.error('[salud] Supabase respondió con HTTP', res.status);
    const isKeyRejected = res.status === 401 || res.status === 403;
    return { status: 'error', code: isKeyRejected ? 'CONFIG' : 'UNREACHABLE' };
  } catch (err) {
    if (err instanceof SupabaseConfigError) {
      console.error('[salud]', err.message);
      return { status: 'error', code: 'CONFIG' };
    }
    console.error('[salud] Fallo al contactar con Supabase:', describe(err));
    return { status: 'error', code: 'UNREACHABLE' };
  }
}

// Solo nombre y código: el mensaje de fetch puede incluir la clave.
function describe(err: unknown): string {
  if (!(err instanceof Error)) return 'error desconocido';
  const cause = err.cause as { code?: string } | undefined;
  return cause?.code ? `${err.name} (${cause.code})` : err.name;
}
