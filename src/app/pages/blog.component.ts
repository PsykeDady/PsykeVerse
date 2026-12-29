import { BlogOutlineComponent } from './blog-outline.component';
import { collectArticleHeadings, type ArticleHeading } from './article-outline';
import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { Location, isPlatformBrowser } from '@angular/common';
import {
  Component,
  afterRenderEffect,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  PendingTasks,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { routeState } from '../data/route-state';
import { ContentService, Post } from '../data/content.service';
import { ReadingModeComponent } from './reading-mode.component';
import {
  availablePosts,
  isNewPost,
  isPostVisible,
  newestPostsFirst,
  nextPublicationDelay,
  ScheduledPostError,
} from '../data/publication';
import { blogLists, listLanguage, listPath } from '../data/list-paths';
import { getSection } from '../data/sections';
import { pickRandom, resolveReadingMode, type ReadingMode } from '../data/reading-mode';
@Component({
  standalone: true,
  imports: [TranslatePipe, RouterLink, ReadingModeComponent, BlogOutlineComponent],
  templateUrl: './blog.component.html',
})
export class BlogComponent {
  readonly i18n = inject(I18nService);
  readonly section = getSection('blog');
  private content = inject(ContentService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private abort?: AbortController;
  private indexLoaded = false;
  private publicationTimer?: ReturnType<typeof setTimeout>;
  private readonly now = signal(Date.now());
  private readonly allPosts = signal<Post[]>([]);
  private readonly readerButton = viewChild<ElementRef<HTMLButtonElement>>('readerButton');
  readonly scheduledDate = signal<string | null>(null);
  readonly reading = signal(false);
  slug = '';
  readonly mode = signal<ReadingMode | null>(null);
  readonly posts = computed(() =>
    newestPostsFirst(availablePosts(this.allPosts(), this.now(), this.i18n.language())),
  );
  readonly listLink = listPath('blog')!;
  // Collegamento visibile alla lista nell'altra lingua, se contiene articoli.
  readonly otherList = computed(
    () =>
      blogLists().find(
        ({ language }) =>
          language !== this.i18n.language() &&
          availablePosts(this.allPosts(), this.now(), language).length > 0,
      ) ?? null,
  );
  readonly latestSlug = computed(() => this.posts()[0]?.slug ?? null);
  readonly post = signal<Post | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  private readonly articleBody = viewChild<ElementRef<HTMLElement>>('articleBody');
  readonly headings = signal<ArticleHeading[]>([]);

  navigateHeading(heading: ArticleHeading) {
    heading.element.scrollIntoView({ block: 'start' });
    heading.element.focus({ preventScroll: true });
  }

  constructor() {
    afterRenderEffect(() => {
      this.post();
      const body = this.articleBody()?.nativeElement;
      untracked(() => this.headings.set(body ? collectArticleHeadings(body, 'blog-section') : []));
    });
    let previousLanguage = this.i18n.language();
    effect(() => {
      const language = this.i18n.language();
      if (language !== previousLanguage) {
        previousLanguage = language;
        untracked(() => {
          if (this.mode() === 'random' && this.indexLoaded) void this.load('', 'random');
        });
      }
    });
    const listeners = new AbortController();
    if (this.browser) {
      document.addEventListener('visibilitychange', () => this.refreshClock(), {
        signal: listeners.signal,
      });
      window.addEventListener('focus', () => this.refreshClock(), { signal: listeners.signal });
    }
    inject(DestroyRef).onDestroy(() => {
      this.abort?.abort();
      listeners.abort();
      clearTimeout(this.publicationTimer);
    });
    const route = inject(ActivatedRoute);
    const pending = inject(PendingTasks);
    const { mode } = route.snapshot.data;
    const language = listLanguage(route.snapshot.paramMap.get('lang'));
    if (language && this.browser) {
      // Se la lingua scelta non è più quella dell'indirizzo, resta /blog/list.
      const location = inject(Location);
      effect(() => {
        if (this.i18n.language() !== language)
          location.replaceState(this.listLink, '', location.getState());
      });
    } else if (language) {
      this.i18n.setLanguage(language);
    }
    routeState(route)
      .pipe(takeUntilDestroyed())
      .subscribe(([params, query]) =>
        pending.run(() => this.load(params.get('slug') ?? '', mode ?? query.get('mode'))),
      );
  }

  async load(slug = this.slug, requestedMode: string | null = this.mode()) {
    const previous = this.post()?.slug;
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.reading.set(false);
    this.slug = slug;
    this.mode.set(slug ? 'list' : resolveReadingMode(!!this.section.chooseMode, requestedMode));
    this.post.set(null);
    this.scheduledDate.set(null);
    this.now.set(Date.now());
    this.error.set(false);
    this.i18n.setTitle(this.section.titleKey);
    if (this.mode() === null) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    try {
      if (!slug && !this.indexLoaded) {
        const snapshot = this.content.hasPostsSnapshot();
        const posts = await this.content.posts(abort.signal);
        if (abort.signal.aborted) return;
        this.allPosts.set(posts);
        this.now.set(Date.now());
        this.indexLoaded = true;
        if (snapshot) void this.completeIndex(abort.signal);
      }
      const chosen =
        slug ||
        (this.mode() === 'random'
          ? pickRandom(this.posts(), this.posts().find((post) => post.slug === previous) ?? null)
              ?.slug
          : '');
      if (chosen) {
        const article = await this.content.post(chosen, abort.signal);
        if (!abort.signal.aborted) {
          this.post.set(article);
          this.i18n.setArticleTitle(article.title);
          // L'HTML statico usa la lingua dell'articolo; nel browser decide l'utente.
          if (!this.browser) this.i18n.setLanguage(article.language ?? 'it_IT');
        }
      }
    } catch (error) {
      if (!abort.signal.aborted) {
        if (error instanceof ScheduledPostError) this.scheduledDate.set(error.date);
        else this.error.set(true);
      }
    } finally {
      if (!abort.signal.aborted) {
        this.loading.set(false);
        this.scheduleClock();
      }
    }
  }

  // Aggiunge gli articoli programmati, assenti dall'HTML statico, per il timer.
  private async completeIndex(signal: AbortSignal) {
    try {
      const posts = await this.content.posts(signal);
      if (signal.aborted) return;
      this.allPosts.set(posts);
      this.refreshClock();
    } catch {
      // La lista statica resta valida anche se questa lettura non riesce.
    }
  }

  openReader() {
    if (!this.post()) return;
    this.reading.set(true);
  }

  closeReader() {
    this.reading.set(false);
    setTimeout(() => this.readerButton()?.nativeElement.focus());
  }

  coverLines(article: Post) {
    return (article.coverLabel || article.title.slice(0, 1)).split('\n');
  }

  isNew(article: Post) {
    return isNewPost(article, this.now());
  }

  isLatest(article: Post) {
    return article.slug === this.latestSlug();
  }

  private refreshClock() {
    this.now.set(Date.now());
    const date = this.scheduledDate();
    if (
      !this.loading() &&
      ((date && isPostVisible({ date }, this.now())) ||
        (!this.slug &&
          this.mode() === 'random' &&
          !this.post() &&
          !this.error() &&
          this.posts().length))
    ) {
      void this.load();
      return;
    }
    this.scheduleClock();
  }

  private scheduleClock() {
    clearTimeout(this.publicationTimer);
    if (!this.browser) return;
    const pending = this.scheduledDate();
    const delay = nextPublicationDelay(
      pending ? [...this.allPosts(), { date: pending }] : this.allPosts(),
    );
    if (delay !== null) this.publicationTimer = setTimeout(() => this.refreshClock(), delay);
  }
}
