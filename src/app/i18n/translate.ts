import type { Dictionary, Language, TranslationKey } from './translations.ts';
export type TranslationParams = Readonly<Record<string, string | number>>;
export function translate(
  dictionary: Dictionary,
  key: TranslationKey,
  params: TranslationParams = {},
): string {
  return (dictionary[key] ?? key).replace(/\{(\w+)\}/g, (token, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : token,
  );
}
export function detectLanguage(saved: string | null, browserLanguage: string): Language {
  if (saved === 'it_IT' || saved === 'it-IT' || saved === 'it') return 'it_IT';
  if (saved === 'en_GB' || saved === 'en-GB' || saved === 'en') return 'en_GB';
  return browserLanguage.toLowerCase().startsWith('en') ? 'en_GB' : 'it_IT';
}
