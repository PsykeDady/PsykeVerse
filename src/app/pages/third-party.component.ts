import { Component, DestroyRef, PendingTasks, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../data/content.service';
import { TranslatePipe } from '../i18n/translate.pipe';

// Il contenuto arriva da THIRD_PARTY.md, convertito da scripts/third-party.mjs.
@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  template: `
    <div class="page">
      <a class="breadcrumb" routerLink="/">PsykeVerse / {{ 'thirdParty.title' | t }}</a>
      @if (error()) {
        <div class="empty-state" role="alert">
          <h1>{{ 'thirdParty.title' | t }}</h1>
          <p>{{ 'thirdParty.error' | t }}</p>
          <button type="button" class="primary-button" (click)="load()">{{ 'common.retry' | t }}</button>
        </div>
      } @else if (html()) {
        <article class="prose third-party" lang="it" [innerHTML]="html()"></article>
        <p class="prose">
          <a href="legal/licenses.txt" target="_blank" rel="noopener">{{ 'thirdParty.licenses' | t }}<span class="sr-only"> {{ 'common.newTab' | t }}</span></a>
        </p>
      } @else {
        <p class="empty-state" role="status">{{ 'thirdParty.loading' | t }}</p>
      }
    </div>
  `,
})
export class ThirdPartyComponent {
  private readonly content = inject(ContentService);
  private readonly abort = new AbortController();
  readonly html = signal('');
  readonly error = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.abort.abort());
    inject(PendingTasks).run(() => this.load());
  }

  async load() {
    this.error.set(false);

    try {
      this.html.set(await this.content.thirdParty(this.abort.signal));
    } catch {
      if (!this.abort.signal.aborted) this.error.set(true);
    }
  }
}
