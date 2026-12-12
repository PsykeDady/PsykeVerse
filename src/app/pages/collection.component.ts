import { CollectionMarkdownPipe } from '../markdown/collection-markdown.pipe';
import { FormulaComponent } from '../math/formula.component';
import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest, auditTime } from 'rxjs';
import { ContentService, Entry } from '../data/content.service';
import { SECTIONS } from '../data/sections';
import { SOURCES } from '../data/sources';
import { ReadingMode, resolveReadingMode, pickRandom } from '../data/reading-mode';
@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink, FormulaComponent, CollectionMarkdownPipe],
  templateUrl: './collection.component.html',
})
export class CollectionComponent {
  readonly i18n = inject(I18nService);
  private content = inject(ContentService);
  private abort?: AbortController;
  readonly mode = signal<ReadingMode | null>(null);
  id = '';
  readonly section = signal(SECTIONS[0] as (typeof SECTIONS)[number] | undefined);
  readonly sourceUrl = signal('');
  readonly entries = signal<Entry[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly tag = signal('');
  readonly page = signal(1);
  readonly surprise = signal<Entry | null>(null);
  readonly pageSize = 20;
  readonly hasMarkdown = computed(() => ['tech', 'others'].includes(this.section()?.id ?? ''));
  readonly tags = computed(() =>
    [...new Set(this.entries().flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b, 'it')),
  );
  readonly filtered = computed(() => {
    const q = this.query().trim().toLocaleLowerCase('it');
    return this.entries().filter(
      (e) =>
        (!this.tag() || e.tags.includes(this.tag())) &&
        (!q ||
          [e.title, e.text, e.description, ...e.tags]
            .join(' ')
            .toLocaleLowerCase('it')
            .includes(q)),
    );
  });
  readonly pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  readonly visible = computed(() =>
    this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize),
  );

  constructor() {
    const route = inject(ActivatedRoute);
    inject(DestroyRef).onDestroy(() => this.abort?.abort());
    combineLatest([route.paramMap, route.queryParamMap])
      .pipe(auditTime(0), takeUntilDestroyed())
      .subscribe(([params, query]) => void this.load(params.get('id') ?? '', query.get('mode')));
  }

  async load(id: string, requestedMode: string | null = this.mode()) {
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.id = id;
    this.section.set(SECTIONS.find((s) => s.id === id && id in SOURCES));
    this.sourceUrl.set(SOURCES[id]?.url ?? '');
    this.i18n.setTitle(this.section()?.titleKey ?? 'collection.missingTitle');
    this.mode.set(resolveReadingMode(!!this.section()?.chooseMode, requestedMode));
    this.reset();
    this.entries.set([]);
    this.loading.set(true);
    this.error.set(false);
    if (!this.section() || this.mode() === null) {
      this.loading.set(false);
      return;
    }
    try {
      const rows = await this.content.collection(id, abort.signal);
      if (!abort.signal.aborted) {
        this.entries.set(rows);
        if (this.mode() === 'random') this.random();
      }
    } catch {
      if (!abort.signal.aborted) this.error.set(true);
    } finally {
      if (!abort.signal.aborted) this.loading.set(false);
    }
  }

  search(q: string) {
    this.query.set(q);
    this.page.set(1);
    this.surprise.set(null);
  }

  filterTag(t: string) {
    this.tag.set(t);
    this.page.set(1);
    this.surprise.set(null);
  }

  reset() {
    this.query.set('');
    this.tag.set('');
    this.page.set(1);
    this.surprise.set(null);
  }

  random() {
    this.surprise.set(pickRandom(this.filtered(), this.surprise()));
  }

  setPage(p: number) {
    this.page.set(p);
    document.querySelector('.collection-tools')?.scrollIntoView({ block: 'start' });
  }
}
