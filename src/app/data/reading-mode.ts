export type ReadingMode = 'random' | 'list';

// Un URL senza modalità richiede una scelta solo per le raccolte predisposte.
export function resolveReadingMode(
  requiresChoice: boolean,
  requested: string | null,
): ReadingMode | null {
  if (!requiresChoice) return 'list';
  return requested === 'random' || requested === 'list' ? requested : null;
}

export function pickRandom<T>(entries: readonly T[], previous: T | null = null): T | null {
  const pool = entries.length > 1 ? entries.filter((entry) => entry !== previous) : entries;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}
