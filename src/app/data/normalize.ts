export interface Entry {
  text: string;
  title?: string;
  description?: string;
  tags: string[];
  formula?: string;
  variants?: string[];
}
// Conversione stretta dei quattro formati remoti, senza eseguire il contenuto.
export function normalizeEntries(rows: unknown): Entry[] {
  if (!Array.isArray(rows)) throw new Error('La raccolta deve essere un array');
  return rows.map((row) => {
    if (typeof row === 'string') return { text: row, tags: [] };
    if (!row || typeof row !== 'object') throw new Error('Elemento non valido');
    const text = row.text ?? row.short;
    if (typeof text !== 'string') throw new Error('Testo non valido');
    const tags = row.tags ?? row.tag ?? [];
    if (!Array.isArray(tags) || tags.some((t: unknown) => typeof t !== 'string'))
      throw new Error('Tag non validi');
    return {
      text,
      title: typeof row.title === 'string' ? row.title : undefined,
      description: typeof row.description === 'string' ? row.description : undefined,
      tags,
      formula: typeof row.latexFormula === 'string' ? row.latexFormula : undefined,
      variants: Array.isArray(row.variants)
        ? row.variants.filter((v: unknown) => typeof v === 'string')
        : [],
    };
  });
}
