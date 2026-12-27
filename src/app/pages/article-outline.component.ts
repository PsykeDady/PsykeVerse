import { Component, ElementRef, HostListener, inject, input, output, viewChild } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import type { ArticleHeading } from './article-outline';

@Component({
  selector: 'app-article-outline',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (headings().length) {
      <details #panel class="article-outline" (keydown.escape)="dismiss($event)">
        <summary [title]="'blog.contents' | t">{{ label() || ('blog.contents' | t) }}</summary>
        <nav [attr.aria-label]="'blog.contents' | t">
          <ol>
            @for (heading of headings(); track $index) {
              <li [style.--outline-level]="heading.level - minimumLevel()">
                <a [attr.href]="'#' + heading.id" [attr.aria-current]="heading.id === currentId() ? 'location' : null" (click)="select($event, heading)">
                  {{ heading.text }}
                </a>
              </li>
            }
          </ol>
        </nav>
      </details>
    }
  `,
})
export class ArticleOutlineComponent {
  readonly headings = input.required<ArticleHeading[]>();
  readonly label = input('');
  readonly currentId = input('');
  readonly selected = output<ArticleHeading>();
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly panel = viewChild<ElementRef<HTMLDetailsElement>>('panel');

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (event.target instanceof Node && !this.host.nativeElement.contains(event.target)) {
      const panel = this.panel()?.nativeElement;
      if (panel) panel.open = false;
    }
  }

  minimumLevel() {
    return Math.min(...this.headings().map((heading) => heading.level));
  }

  select(event: Event, heading: ArticleHeading) {
    event.preventDefault();
    const panel = this.panel()?.nativeElement;
    if (panel) panel.open = false;
    this.selected.emit(heading);
  }

  dismiss(event: Event) {
    const panel = this.panel()?.nativeElement;
    if (!panel?.open) return;
    event.preventDefault();
    event.stopPropagation();
    panel.open = false;
    panel.querySelector('summary')?.focus();
  }
}
