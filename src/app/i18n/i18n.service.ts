import { DOCUMENT, Location, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { translate, detectLanguage } from './translate';
import type { TranslationParams } from './translate';
import { LANGUAGE_TAGS } from './translations';
import type { Catalogs, Language, TranslationKey } from './translations';
import { loadCatalogs } from './catalog-loader';
import { listLanguageFromPath } from '../data/list-paths';
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly location = inject(Location);
  readonly language = signal<Language>('it_IT');
  private readonly catalogs = signal<Catalogs | null>(null);
  private readonly pageTitle = signal<{ key: TranslationKey } | { text: string }>({
    key: 'meta.home',
  });

  constructor() {
    // Il prerendering parte dall'italiano: le preferenze esistono solo nel browser.
    if (this.browser) {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem('psykeverse-language');
      } catch {}
      // /blog/list/{lang} chiede esplicitamente una lingua.
      const listed = listLanguageFromPath(this.location.path());
      this.language.set(listed ?? detectLanguage(saved, navigator.language));
    }
    effect(() => {
      if (!this.catalogs()) return;
      const language = this.language();
      const page = this.pageTitle();
      this.document.documentElement.lang = LANGUAGE_TAGS[language];
      this.document.title = this.t('meta.title', {
        title: 'key' in page ? this.t(page.key) : page.text,
      });
      this.document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', this.t('meta.description'));
      if (!this.browser) return;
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
