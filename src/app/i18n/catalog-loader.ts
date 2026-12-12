import type { Catalogs, Dictionary, Language } from './translations.ts';
import { TRANSLATION_KEYS } from './translation-keys.ts';

export function validateCatalog(
  value: unknown,
  requiredKeys: readonly string[] = TRANSLATION_KEYS,
): Dictionary {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid translation catalog');
  const entries = Object.entries(value);
  if (!entries.length) throw new Error('Empty translation catalog');
  if (entries.some(([, text]) => typeof text !== 'string' || !text.trim()))
    throw new Error('Translation values must be non-empty strings');
  for (const key of requiredKeys)
    if (!Object.hasOwn(value, key)) throw new Error('Missing translation: ' + key);
  return value as Dictionary;
}
export function validateCatalogs(
  it: unknown,
  en: unknown,
  requiredKeys: readonly string[] = TRANSLATION_KEYS,
): Catalogs {
  const it_IT = validateCatalog(it, requiredKeys);
  const en_GB = validateCatalog(en, requiredKeys);
  const keys = Object.keys(it_IT).sort();
  if (JSON.stringify(keys) !== JSON.stringify(Object.keys(en_GB).sort()))
    throw new Error('Translation keys do not match');
  const placeholders = (text: string) =>
    JSON.stringify([...new Set(text.match(/\{\w+\}/g) ?? [])].sort());
  for (const key of keys)
    if (placeholders(it_IT[key]) !== placeholders(en_GB[key]))
      throw new Error('Translation placeholders do not match: ' + key);
  return { it_IT, en_GB };
}
export async function loadCatalogs(fetcher: typeof fetch = fetch): Promise<Catalogs> {
  const signal = AbortSignal.timeout(10000);
  const load = async (language: Language) => {
    const response = await fetcher(`i18n/${language}.json`, { signal });
    if (!response.ok) throw new Error(`Translation HTTP ${response.status}: ${language}`);
    return response.json();
  };
  const [it, en] = await Promise.all([load('it_IT'), load('en_GB')]);
  return validateCatalogs(it, en);
}
