// Solo tipi/configurazione: i testi vengono letti a runtime dai JSON pubblici.
export type { TranslationKey } from './translation-keys';
export type Language = 'it_IT' | 'en_GB';
export type Dictionary = Readonly<Record<string, string>>;
export type Catalogs = Readonly<Record<Language, Dictionary>>;
export const LANGUAGE_TAGS = { it_IT: 'it-IT', en_GB: 'en-GB' } as const;
