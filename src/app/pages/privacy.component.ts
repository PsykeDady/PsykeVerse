import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { getSection } from '../data/sections';
import { AUTHOR_IDENTITY } from '../data/structured-data';
import { TranslatePipe } from '../i18n/translate.pipe';
import type { TranslationKey } from '../i18n/translations';

interface PrivacyLink {
  url: string;
  labelKey: TranslationKey;
}

interface PrivacySection {
  titleKey: TranslationKey;
  textKeys: TranslationKey[];
  links?: PrivacyLink[];
}

// Contatto pubblico scelto dall'autore per le richieste sui dati.
const CONTACT_EMAIL = 'psdady@msn.com';

// Testi nei cataloghi i18n. Se cambia un servizio esterno, aggiornare anche questo elenco:
// spegnendo Cloudflare Web Analytics va tolta la sezione "analytics".
const SECTIONS: PrivacySection[] = [
  {
    titleKey: 'privacy.owner.title',
    textKeys: ['privacy.owner.text'],
    links: [
      {
        url: getSection('portfolio').url!,
        labelKey: 'privacy.owner.link',
      },
    ],
  },
  {
    titleKey: 'privacy.storage.title',
    textKeys: ['privacy.storage.text', 'privacy.storage.remove'],
  },
  {
    titleKey: 'privacy.hosting.title',
    textKeys: ['privacy.hosting.text'],
    links: [
      {
        url: 'https://www.cloudflare.com/privacypolicy/',
        labelKey: 'privacy.hosting.link',
      },
    ],
  },
  {
    titleKey: 'privacy.analytics.title',
    textKeys: ['privacy.analytics.text', 'privacy.analytics.ip'],
    links: [
      {
        url: 'https://www.cloudflare.com/web-analytics/',
        labelKey: 'privacy.analytics.link',
      },
      {
        url: 'https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/',
        labelKey: 'privacy.analytics.docs',
      },
      {
        url: 'https://www.cloudflare.com/privacypolicy/',
        labelKey: 'privacy.hosting.link',
      },
    ],
  },
  {
    titleKey: 'privacy.github.title',
    textKeys: ['privacy.github.text'],
    links: [
      {
        url: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
        labelKey: 'privacy.github.link',
      },
    ],
  },
  {
    titleKey: 'privacy.basis.title',
    textKeys: ['privacy.basis.text', 'privacy.basis.transfers'],
  },
  {
    titleKey: 'privacy.rights.title',
    textKeys: ['privacy.rights.text'],
    links: [
      {
        url: 'https://www.garanteprivacy.it',
        labelKey: 'privacy.rights.link',
      },
    ],
  },
];

@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink],
  template: `
    <div class="page">
      <a class="breadcrumb" routerLink="/">PsykeVerse / {{ 'privacy.title' | t }}</a>
      <header class="page-heading">
        <h1>{{ 'privacy.title' | t }}<span class="accent">.</span></h1>
        <p>{{ 'privacy.intro' | t }}</p>
      </header>
      <div class="prose privacy-text">
        @for (section of sections; track section.titleKey) {
          <section>
            <h2>{{ section.titleKey | t }}</h2>
            @for (key of section.textKeys; track key) {
              <p>{{ key | t: { name: owner } }}</p>
            }
            @if (section.titleKey === 'privacy.owner.title') {
              <p>
                {{ 'privacy.owner.email' | t }} <a [href]="'mailto:' + email">{{ email }}</a>
              </p>
              <p>{{ 'privacy.owner.more' | t }}</p>
            }
            @for (link of section.links; track link.url) {
              <p>
                <a [href]="link.url" target="_blank" rel="noopener noreferrer">{{ link.labelKey | t }}<span class="sr-only"> {{ 'common.newTab' | t }}</span></a>
              </p>
            }
          </section>
        }
        <p class="muted">{{ 'privacy.updated' | t }}</p>
      </div>
    </div>
  `,
})
export class PrivacyComponent {
  readonly sections = SECTIONS;
  readonly email = CONTACT_EMAIL;
  readonly owner = `${AUTHOR_IDENTITY.name} (${AUTHOR_IDENTITY.alternateName})`;
}
