import { Component, DestroyRef, PendingTasks, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { getSection } from '../data/sections';
import { ContentService } from '../data/content.service';
import type { HobbyCategory } from '../data/hobbies';

@Component({
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './hobby.component.html',
})
export class HobbyComponent {
  readonly section = getSection('hobby');
  private readonly content = inject(ContentService);
  private readonly i18n = inject(I18nService);
  readonly categories = signal<HobbyCategory[]>([]);
  readonly id = signal('');
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly category = computed(() =>
    this.categories().find((category) => category.id === this.id() && category.items !== undefined),
  );
  private loaded = false;
  private abort?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abort?.abort());
    const pending = inject(PendingTasks);
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => pending.run(() => this.load(params.get('id') ?? '')));
  }

  async load(id = this.id()) {
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.id.set(id);
    this.loading.set(true);
    this.error.set(false);
    try {
      if (!this.loaded) {
        const categories = await this.content.hobbies(abort.signal);
        if (abort.signal.aborted) return;
        this.categories.set(categories);
        this.loaded = true;
      }
      queueMicrotask(() => {
        if (!abort.signal.aborted)
          this.i18n.setTitle(this.category()?.titleKey ?? this.section.titleKey);
      });
    } catch {
      if (!abort.signal.aborted) this.error.set(true);
    } finally {
      if (!abort.signal.aborted) this.loading.set(false);
    }
  }
}
