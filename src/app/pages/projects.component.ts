import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { TRANSLATION_KEYS, type TranslationKey } from '../i18n/translation-keys';
import { Component, DestroyRef, PendingTasks, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ContentService, Projects } from '../data/content.service';
import { listPath } from '../data/list-paths';
import { getSection } from '../data/sections';
import { pickRandom, resolveReadingMode, type ReadingMode } from '../data/reading-mode';
@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  templateUrl: './projects.component.html',
})
export class ProjectsComponent {
  readonly i18n = inject(I18nService);
  readonly section = getSection('github');
  readonly listLink = listPath('github');
  private content = inject(ContentService);
  private abort?: AbortController;
  private loaded = false;
  readonly mode = signal<ReadingMode | null>(null);
  readonly projects = signal<Projects>({ baseUrl: '', names: [] });
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly selected = signal<string | null>(null);
  readonly expanded = signal<string | null>(null);
  readonly filtered = computed(() => {
    const q = this.query().trim().toLocaleLowerCase();
    return this.projects().names.filter((name) =>
      (name + ' ' + this.description(name)).toLocaleLowerCase().includes(q),
    );
  });
  readonly visible = computed(() =>
    this.mode() === 'random' ? (this.selected() ? [this.selected()!] : []) : this.filtered(),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abort?.abort());
    const route = inject(ActivatedRoute);
    const pending = inject(PendingTasks);
    const { mode } = route.snapshot.data;
    route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => pending.run(() => this.load(mode ?? params.get('mode'))));
  }

  async load(requestedMode: string | null = this.mode()) {
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.mode.set(resolveReadingMode(!!this.section.chooseMode, requestedMode));
    this.error.set(false);
    this.selected.set(null);
    this.expanded.set(null);
    if (this.mode() === null) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    try {
      if (!this.loaded) {
        const projects = await this.content.projects(abort.signal);
        if (abort.signal.aborted) return;
        this.projects.set(projects);
        this.loaded = true;
      }
      if (this.mode() === 'random') this.random();
    } catch {
      if (!abort.signal.aborted) this.error.set(true);
    } finally {
      if (!abort.signal.aborted) this.loading.set(false);
    }
  }

  random() {
    this.expanded.set(null);
    this.selected.set(pickRandom(this.projects().names, this.selected()));
  }

  toggle(name: string) {
    this.expanded.update((current) => (current === name ? null : name));
  }

  search(query: string) {
    this.expanded.set(null);
    this.query.set(query);
  }

  description(name: string) {
    const key = ('projects.description.' + name) as TranslationKey;
    return this.i18n.t(TRANSLATION_KEYS.includes(key) ? key : 'projects.descriptionFallback');
  }

  url(name: string) {
    return this.projects().baseUrl.replace(/\/$/, '') + '/' + encodeURIComponent(name);
  }
}
