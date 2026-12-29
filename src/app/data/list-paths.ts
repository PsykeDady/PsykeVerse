import type { Language } from '../i18n/translations';

// Lingue ammesse in /blog/list/{lang}.
const LIST_LANGUAGES: Record<string, Language> = { it: 'it_IT', en: 'en_GB' };

// Liste con una pagina statica propria, distinta dalla scelta della modalità.
const LIST_PATHS: Record<string, string> = {
  blog: '/blog/list',
  github: '/github/list',
};

// Indirizzo usato nella navigazione: la lingua è quella scelta dal visitatore.
export function listPath(id: string): string | null {
  return LIST_PATHS[id] ?? null;
}

// Pagine per i motori di ricerca: il blog ne ha una per lingua, perché ogni
// lingua mostra articoli diversi.
export function indexedListPaths(id: string): string[] {
  const path = listPath(id);
  if (!path) return [];
  return id === 'blog' ? Object.keys(LIST_LANGUAGES).map((lang) => path + '/' + lang) : [path];
}

// /blog/list nasce in italiano: la sua versione di riferimento è /blog/list/it.
export function canonicalPath(path: string): string {
  return path === LIST_PATHS['blog'] ? path + '/it' : path;
}

// Le liste del blog nelle altre lingue, per link visibili e hreflang.
export function blogLists(): { lang: string; language: Language; path: string }[] {
  return Object.entries(LIST_LANGUAGES).map(([lang, language]) => ({
    lang,
    language,
    path: LIST_PATHS['blog'] + '/' + lang,
  }));
}

export function isBlogList(path: string): boolean {
  return path === LIST_PATHS['blog'] || blogLists().some((list) => list.path === path);
}

export function listLanguage(lang: string | null | undefined): Language | null {
  return (lang && LIST_LANGUAGES[lang]) || null;
}

// Lingua fissata dall'indirizzo, se presente.
export function listLanguageFromPath(path: string): Language | null {
  const match = path.split(/[?#]/)[0].match(/^\/blog\/list\/([^/]+)\/?$/);
  return listLanguage(match?.[1]);
}
