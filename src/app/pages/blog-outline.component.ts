import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import type { ArticleHeading } from './article-outline';

@Component({
  selector: 'app-blog-outline',
  standalone: true,
  imports: [NgTemplateOutlet, TranslatePipe],
  template: `
    @if (headings().length) {
      <aside class="blog-outline-sidebar" [attr.aria-label]="'blog.contents' | t">
        <p class="blog-outline-title">{{ 'blog.contents' | t }}</p>
        <ng-container [ngTemplateOutlet]="links" />
      </aside>
      <button
        type="button"
        class="blog-outline-trigger"
        [style.top.px]="triggerTop()"
        [attr.aria-label]="'blog.openContents' | t"
        [title]="'blog.openContents' | t"
        aria-haspopup="dialog"
        aria-controls="blog-outline-dialog"
        [attr.aria-expanded]="opened()"
        (click)="open()"
      >
        <i class="ti ti-chevron-right" aria-hidden="true"></i>
      </button>
      <dialog
        #dialog
        id="blog-outline-dialog"
        class="blog-outline-dialog"
        [attr.aria-label]="'blog.contents' | t"
        (cancel)="close()"
        (close)="opened.set(false)"
        (click)="backdrop($event)"
      >
        <header class="blog-outline-heading">
          <h2>{{ 'blog.contents' | t }}</h2>
          <button
            type="button"
            class="blog-outline-close"
            [attr.aria-label]="'blog.closeContents' | t"
            (click)="close()"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <ng-container [ngTemplateOutlet]="links" />
      </dialog>
      <ng-template #links>
        <nav class="blog-outline-links" [attr.aria-label]="'blog.contents' | t">
          <ol>
            @for (heading of headings(); track $index) {
              <li [style.--outline-level]="heading.level - minimumLevel()">
                <a
                  [attr.href]="'#' + heading.id"
                  (click)="select($event, heading)"
                >
                  {{ heading.text }}
                </a>
              </li>
            }
          </ol>
        </nav>
      </ng-template>
    }
  `,
})
export class BlogOutlineComponent {
  readonly headings = input.required<ArticleHeading[]>();
  readonly selected = output<ArticleHeading>();
  readonly opened = signal(false);
  readonly triggerTop = signal(220);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterRenderEffect((onCleanup) => {
      this.headings();
      const title = this.host.nativeElement.closest('.blog-page')
        ?.querySelector<HTMLElement>('.article-heading h1');
      if (!title) return;
      const alignTrigger = () => {
        const rect = title.getBoundingClientRect();
        // Keep the title’s initial document position while the page scrolls.
        const center = rect.top + window.scrollY + rect.height / 2;
        this.triggerTop.set(Math.max(12, Math.min(center - 22, window.innerHeight - 56)));
      };
      const observer = new ResizeObserver(alignTrigger);
      observer.observe(title);
      window.addEventListener('resize', alignTrigger);
      alignTrigger();
      onCleanup(() => {
        observer.disconnect();
        window.removeEventListener('resize', alignTrigger);
      });
    });
    afterNextRender(() => {
      const wide = window.matchMedia('(min-width: 1280px)');
      const onResize = () => {
        if (wide.matches) this.close();
      };
      wide.addEventListener('change', onResize);
      this.destroyRef.onDestroy(() => wide.removeEventListener('change', onResize));
    });
    this.destroyRef.onDestroy(() => this.close());
  }

  minimumLevel() {
    return Math.min(...this.headings().map((heading) => heading.level));
  }

  open() {
    const dialog = this.dialog()?.nativeElement;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    this.opened.set(true);
  }

  close() {
    this.dialog()?.nativeElement.close();
    this.opened.set(false);
  }

  backdrop(event: MouseEvent) {
    const dialog = this.dialog()?.nativeElement;
    if (!dialog || event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom
    ) {
      this.close();
    }
  }

  select(event: Event, heading: ArticleHeading) {
    event.preventDefault();
    this.close();
    this.selected.emit(heading);
  }
}
