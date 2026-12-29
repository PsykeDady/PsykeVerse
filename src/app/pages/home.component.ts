import { MonogramComponent } from '../brand/monogram.component';
import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { listPath } from '../data/list-paths';
import { SECTIONS } from '../data/sections';
@Component({
  standalone: true,
  imports: [MonogramComponent, TranslatePipe, RouterLink],
  template: `
    <div class="page home">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">
            <span class="tiny-star" aria-hidden="true">✨</span>
            {{ 'home.welcome' | t }}</p>
          <h1>{{ 'home.titleFirst' | t }}<br />{{ 'home.titleSecond' | t }}
            <strong>{{ 'home.titleAccent' | t }}</strong>
          </h1>
          <p class="hero-description">{{ 'home.intro' | t }}</p>
        </div>
        <div class="orbit-art" aria-hidden="true">
          <div class="orbit orbit-one"></div>
          <div class="orbit orbit-two"></div>
          <div class="orbit orbit-three"></div>
          <span class="orbit-dot dot-one"></span>
          <span class="orbit-dot dot-two"></span>
          <span class="orbit-dot dot-three"></span>
          <span class="orbital-code code-one">&lt;/&gt;</span>
          <span class="orbital-code code-two">hello, world_</span>
          <span class="orbital-code code-three">{{ 'home.orbitIdeas' | t }}</span>
          <div class="planet"><app-monogram /></div>
          <span class="star star-one">✧</span>
          <span class="star star-two">+</span>
        </div>
      </section>
      <section aria-labelledby="esplora">
        <div class="section-heading">
          <div>
            <h2 id="esplora">{{ 'home.sectionsTitle' | t }}<span class="accent">.</span>
            </h2>
          </div>
          <span class="section-caption">{{ 'home.orbits' | t: { count: sections.length } }}</span>
        </div>
        <div class="dashboard-grid">
          @for (section of sections; track section.id) {
            @if (section.chooseMode) {
              <article
                [class]="'dashboard-card ' + section.accent"
                [attr.aria-labelledby]="section.id + '-title'"
              >
                <a
                  class="card-main-link"
                  [routerLink]="listPath(section.id) ?? section.path"
                  [queryParams]="listPath(section.id) ? null : { mode: 'list' }"
                  [attr.aria-label]="section.titleKey | t"
                >
                  <span class="card-top">
                    <span class="card-icon" aria-hidden="true">
                      <i [class]="'ti ti-' + section.icon"></i>
                    </span>
                    <span class="card-type">{{
                        (section.id === 'blog'
                          ? 'home.cardRead'
                          : section.id === 'github' || section.id === 'hobby'
                            ? 'home.cardExplore'
                            : 'home.cardCollection'
                        ) | t
                      }}</span>
                  </span>
                  <span class="card-category">{{ section.categoryKey | t }}</span>
                  <h3 [id]="section.id + '-title'">{{ section.titleKey | t }}</h3>
                  <p>{{ section.descriptionKey | t }}</p>
                </a>
                <div class="card-bottom mode-actions">
                  <a
                    [routerLink]="section.path"
                    [queryParams]="{ mode: 'random' }"
                    [attr.aria-label]="(section.titleKey | t) + ' · ' + ('collection.random' | t)"
                  >
                    <i class="ti ti-arrows-shuffle" aria-hidden="true"></i>
                    {{ 'collection.random' | t }}</a>
                </div>
              </article>
            } @else if (section.path) {
              <a
                class="dashboard-card"
                [class]="'dashboard-card ' + section.accent"
                [routerLink]="section.path"
              >
                <span class="card-top">
                  <span class="card-icon" aria-hidden="true">
                    <i [class]="'ti ti-' + section.icon"></i>
                  </span>
                  <span class="card-type">{{
                      (section.id === 'blog'
                        ? 'home.cardRead'
                        : section.id === 'github' || section.id === 'hobby'
                          ? 'home.cardExplore'
                          : 'home.cardCollection'
                      ) | t
                    }}</span>
                </span>
                <span class="card-category">{{ section.categoryKey | t }}</span>
                <h3>{{ section.titleKey | t }}</h3>
                <p>{{ section.descriptionKey | t }}</p>
                <span class="card-bottom">{{
                    (section.id === 'blog'
                      ? 'home.openBlog'
                      : section.id === 'github'
                        ? 'home.openProjects'
                        : section.id === 'hobby'
                          ? 'home.openHobby'
                          : 'home.openCollection'
                    ) | t
                  }}<span class="card-middle-dot" aria-hidden="true">·</span>
                </span>
              </a>
            } @else {
              <a
                class="dashboard-card"
                [class]="'dashboard-card ' + section.accent"
                [href]="section.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span class="card-top">
                  <span class="card-icon" aria-hidden="true">
                    <i [class]="'ti ti-' + section.icon"></i>
                  </span>
                  <span class="card-type">{{ 'home.cardElsewhere' | t }}</span>
                </span>
                <span class="card-category">{{ section.categoryKey | t }}</span>
                <h3>{{ section.titleKey | t }}</h3>
                <p>{{ section.descriptionKey | t }}</p>
                <span class="card-bottom">{{ 'home.visitSite' | t }}<span class="card-middle-dot" aria-hidden="true">·</span>
                </span>
                <span class="sr-only">{{ 'common.newTabLong' | t }}</span>
              </a>
            }
          }
        </div>
      </section>
      <aside class="home-note">
        <p class="comment-note">
          <span class="comment-delimiter" aria-hidden="true">/*</span>
          <span class="comment-line">
            <span aria-hidden="true">*</span>
            <span>{{ 'home.noteFirst' | t }}</span>
          </span>
          <span class="comment-line">
            <span aria-hidden="true">*</span>
            <span>{{ 'home.noteSecond' | t }}</span>
          </span>
          <span class="comment-delimiter comment-close" aria-hidden="true">*/</span>
        </p>
      </aside>
      <section class="home-privacy" aria-labelledby="home-privacy-title">
        <h2 id="home-privacy-title">{{ 'privacy.title' | t }}</h2>
        <button
          type="button"
          class="home-privacy-close"
          [attr.aria-label]="'privacy.close' | t"
          (click)="closePrivacy()"
        >
          <i class="ti ti-x" aria-hidden="true"></i>
        </button>
        <p>{{ 'privacy.summary' | t }}</p>
        <ul>
          <li><a routerLink="/privacy">{{ 'privacy.read' | t }}</a></li>
          <li>
            <a
              href="https://www.cloudflare.com/privacypolicy/"
              target="_blank"
              rel="noopener noreferrer"
            >{{ 'privacy.hosting.link' | t }}<span class="sr-only"> {{ 'common.newTab' | t }}</span></a>
          </li>
          <li>
            <a
              [href]="'https://eur-lex.europa.eu/eli/reg/2016/679/oj/' + (i18n.language() === 'it_IT' ? 'ita' : 'eng')"
              target="_blank"
              rel="noopener noreferrer"
            >{{ 'privacy.law.link' | t }}<span class="sr-only"> {{ 'common.newTab' | t }}</span></a>
          </li>
        </ul>
      </section>
    </div>
  `,
})
export class HomeComponent {
  readonly i18n = inject(I18nService);
  readonly sections = SECTIONS;
  readonly listPath = listPath;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

    // privacy_informative: assente = mostra l'avviso e segna true, così basta una visita;
    // true = nascosto; false = sempre visibile, finché non si preme la X.
    const root = document.documentElement;
    try {
      const seen = localStorage.getItem('privacy_informative');
      if (seen === 'true') root.dataset['privacySeen'] = 'true';
      else delete root.dataset['privacySeen'];
      if (seen === null) localStorage.setItem('privacy_informative', 'true');
    } catch {}
  }

  // styles.css nasconde l'avviso; al caricamento della pagina ci pensa theme-init.js.
  closePrivacy() {
    document.documentElement.dataset['privacySeen'] = 'true';
    try {
      localStorage.setItem('privacy_informative', 'true');
    } catch {}
    document.getElementById('main')?.focus({ preventScroll: true });
  }
}
