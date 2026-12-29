import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { fetchJson, type Post } from '../data/content.service';
import { availablePosts, isNewPost, isPostVisible } from '../data/publication';
import { I18nService } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { collectArticleHeadings, type ArticleHeading } from '../pages/article-outline';
import { BlogOutlineComponent } from '../pages/blog-outline.component';
import { ReadingModeComponent } from '../pages/reading-mode.component';

// Prodotto da scripts/editor.mjs. Con un errore nei metadati, data e testi possono essere vuoti.
interface EditorPost extends Post {
  file: string;
  state: 'draft' | 'unpublished' | 'published' | 'trash';
  error?: string;
}

@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [TranslatePipe, RouterLink, ReadingModeComponent, BlogOutlineComponent],
  templateUrl: './editor.component.html',
  styleUrl: './editor.component.css',
})
export class EditorComponent {
  readonly i18n = inject(I18nService);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  private readonly articleBody = viewChild<ElementRef<HTMLElement>>('articleBody');

  private readonly allPosts = signal<EditorPost[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly reading = signal(false);
  readonly headings = signal<ArticleHeading[]>([]);

  readonly file = computed(() => this.query()?.get('file') ?? '');
  readonly post = computed(() => this.allPosts().find((post) => post.file === this.file()) ?? null);

  // Come nel blog: solo la lingua scelta. L'ordine per data arriva da scripts/editor.mjs.
  readonly posts = computed(() =>
    this.allPosts().filter((post) => post.language === this.i18n.language()),
  );

  // Il primo articolo che i lettori vedono davvero, come nella lista pubblicata.
  readonly latest = computed(
    () => availablePosts(this.posts()).find((post) => !this.markOf(post)) ?? null,
  );

  constructor() {
    afterRenderEffect(() => {
      this.post();
      const body = this.articleBody()?.nativeElement;
      untracked(() => this.headings.set(body ? collectArticleHeadings(body, 'blog-section') : []));
    });

    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set(false);

    try {
      this.allPosts.set((await fetchJson('blog-editor/articles.json')) as EditorPost[]);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  // Un articolo con published: false è una bozza, anche fuori da draft/.
  markOf(post: EditorPost): 'draft' | 'trash' | null {
    if (post.state === 'trash') return 'trash';
    return post.state === 'published' ? null : 'draft';
  }

  // Pubblicato ma con data futura: i lettori non lo vedono ancora.
  isScheduled(post: EditorPost) {
    return post.state === 'published' && !isPostVisible(post);
  }

  isNew(post: EditorPost) {
    return isNewPost(post);
  }

  coverLines(post: EditorPost) {
    return (post.coverLabel || post.title.slice(0, 1)).split('\n');
  }

  navigateHeading(heading: ArticleHeading) {
    heading.element.scrollIntoView({ block: 'start' });
    heading.element.focus({ preventScroll: true });
  }
}
