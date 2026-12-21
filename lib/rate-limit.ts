import 'server-only';

// Ventana fija en memoria por proceso (no se comparte entre instancias).
const hits = new Map<string, { count: number; resetAt: number }>();

/** Devuelve true si la petición está permitida. */
export function rateLimit(
  key: string,
  max = 3,
  windowMs = 10 * 60_000,
): boolean {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count++;
  return true;
}
