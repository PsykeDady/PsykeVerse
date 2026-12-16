export const NEW_POST_WINDOW_MS = 72 * 60 * 60 * 1000;

export function isPostVisible(post: { date: string }, now = Date.now()): boolean {
  const timestamp = Date.parse(post.date);
  return Number.isFinite(timestamp) && timestamp <= now;
}
export function isNewPost(post: { date: string }, now = Date.now()): boolean {
  const timestamp = Date.parse(post.date);
  return (
    Number.isFinite(timestamp) && timestamp <= now && now - timestamp < NEW_POST_WINDOW_MS
  );
}
export function availablePosts<T extends { date: string; language?: string }>(
  posts: readonly T[],
  now = Date.now(),
  language?: string,
): T[] {
  return posts.filter(
    (post) => isPostVisible(post, now) && (!language || (post.language ?? 'it_IT') === language),
  );
}
export function newestPostsFirst<T extends { date: string; slug: string }>(
  posts: readonly T[],
): T[] {
  return [...posts].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date) || a.slug.localeCompare(b.slug),
  );
}
// Timer brevi anche per date lontane: gestisce sospensione della scheda e
// limita gli effetti di eventuali cambi dell'orologio, senza overflow setTimeout.
export function nextPublicationDelay(
  posts: readonly { date: string }[],
  now = Date.now(),
): number | null {
  const future = posts.map((post) => Date.parse(post.date)).filter((timestamp) => timestamp > now);
  if (!future.length) return null;
  return Math.max(1, Math.min(Math.min(...future) - now, 60000));
}
export class ScheduledPostError extends Error {
  readonly date: string;

  constructor(date: string) {
    super('Articolo programmato');
    this.date = date;
    this.name = 'ScheduledPostError';
  }
}
