import { Injectable, effect, signal } from '@angular/core';
import { translate, detectLanguage } from './translate';
import type { TranslationParams } from './translate';
import { LANGUAGE_TAGS } from './translations';
import type { Catalogs, Language, TranslationKey } from './translations';
import { loadCatalogs } from './catalog-loader';
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly language = signal<Language>('it_IT');
  private readonly catalogs = signal<Catalogs | null>(null);
  private readonly pageTitle = signal<{ key: TranslationKey } | { text: string }>({
    key: 'meta.home',
  });

  constructor() {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('psykeverse-language');
    } catch {}
    this.language.set(detectLanguage(saved, navigator.language));
    effect(() => {
      if (!this.catalogs()) return;
      const language = this.language();
      const page = this.pageTitle();
      document.documentElement.lang = LANGUAGE_TAGS[language];
      document.title = this.t('meta.title', {
        title: 'key' in page ? this.t(page.key) : page.text,
      });
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', this.t('meta.description'));
      try {
        localStorage.setItem('psykeverse-language', language);
      } catch {}
    });
  }

  async load(): Promise<void> {
    this.catalogs.set(await loadCatalogs());
  }

  formatDate(value: string, withTime = false): string {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
      ? value
      : new Intl.DateTimeFormat(LANGUAGE_TAGS[this.language()], {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          ...(withTime ? { hour: '2-digit' as const, minute: '2-digit' as const } : {}),
          timeZone: withTime ? 'Europe/Rome' : 'UTC',
        }).format(date);
  }

  t(key: TranslationKey, params: TranslationParams = {}): string {
    const catalogs = this.catalogs();
    return catalogs ? translate(catalogs[this.language()], key, params) : key;
  }

  setLanguage(language: Language) {
    if (language === 'it_IT' || language === 'en_GB') this.language.set(language);
  }

  toggle() {
    this.setLanguage(this.language() === 'it_IT' ? 'en_GB' : 'it_IT');
  }

  setTitle(key: TranslationKey) {
    this.pageTitle.set({ key });
  }

  setArticleTitle(text: string) {
    this.pageTitle.set({ text });
  }
}
