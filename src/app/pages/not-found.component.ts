import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  template: `
    <div class="page empty-state">
      <p class="eyebrow">{{ 'notFound.eyebrow' | t }}</p>
      <h1>{{ 'notFound.title' | t }}</h1>
      <p>{{ 'notFound.description' | t }}</p>
      <a routerLink="/" class="primary-button">{{ 'common.home' | t }}</a>
    </div>
  `,
})
export class NotFoundComponent {
  readonly i18n = inject(I18nService);
}
