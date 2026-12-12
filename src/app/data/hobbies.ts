import { TRANSLATION_KEYS, type TranslationKey } from '../i18n/translation-keys.ts';

export type HobbyItem = {
  id: string;
  title: string;
  icon?: string;
} & ({ kind: 'game'; platforms: string[] } | { kind: 'platform' | 'favourite'; platforms?: never });
export interface HobbyCategory {
  id: string;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: string;
  accent: 'cyan' | 'purple' | 'yellow' | 'green' | 'orange';
  items?: HobbyItem[];
}
const invalid = () => new Error('Configurazione hobby non valida');
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw invalid();
  return value.trim();
}
function id(value: unknown): string {
  const result = text(value);
  if (!/^[a-z0-9-]+$/.test(result)) throw invalid();
  return result;
}
function key(value: unknown): TranslationKey {
  const result = text(value) as TranslationKey;
  if (!TRANSLATION_KEYS.includes(result)) throw invalid();
  return result;
}
function unique(values: { id: string }[]) {
  if (new Set(values.map((value) => value.id)).size !== values.length) throw invalid();
}
export function parseHobbies(value: unknown): HobbyCategory[] {
  const data = object(value);
  if (!Array.isArray(data['categories'])) throw invalid();
  const categories = data['categories'].map((raw) => {
    const category = object(raw);
    const accent = category['accent'];
    if (!['cyan', 'purple', 'yellow', 'green', 'orange'].includes(String(accent))) throw invalid();
    const result: HobbyCategory = {
      id: id(category['id']),
      titleKey: key(category['titleKey']),
      descriptionKey: key(category['descriptionKey']),
      icon: id(category['icon']),
      accent: accent as HobbyCategory['accent'],
    };
    if ('items' in category) {
      if (!Array.isArray(category['items'])) throw invalid();
      result.items = category['items'].map((rawItem) => {
        const item = object(rawItem);
        const base = {
          id: id(item['id']),
          title: text(item['title']),
          ...(item['icon'] !== undefined ? { icon: id(item['icon']) } : {}),
        };
        if (item['kind'] === 'game') {
          if (!Array.isArray(item['platforms']) || !item['platforms'].length) throw invalid();
          return { ...base, kind: 'game', platforms: item['platforms'].map(text) } as HobbyItem;
        }
        if (!['platform', 'favourite'].includes(String(item['kind'])) || 'platforms' in item)
          throw invalid();
        return { ...base, kind: item['kind'] } as HobbyItem;
      });
      unique(result.items);
    }
    return result;
  });
  unique(categories);
  return categories;
}
