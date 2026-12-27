import { ArticleOutlineComponent } from './article-outline.component';
import { collectArticleHeadings, type ArticleHeading } from './article-outline';
import { TranslatePipe } from '../i18n/translate.pipe';
import { I18nService } from '../i18n/i18n.service';
import { ThemeSettingsComponent } from '../theme-settings.component';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { Post } from '../data/content.service';

export type ReaderAppearance = 'theme' | 'natural';

const FONT_SCALES = [0.85, 0.92, 1, 1.08, 1.16, 1.25, 1.35, 1.45, 1.55] as const;
const DEFAULT_FONT_INDEX = 2;
const FONT_STORAGE_KEY = 'psykeverse-reader-font';
const APPEARANCE_STORAGE_KEY = 'psykeverse-reader-appearance';
const BIONIC_STORAGE_KEY = 'psykeverse-reader-bionic';
const UPCASE_STORAGE_KEY = 'psykeverse-reader-upcase';
const NEUTRALIZE_STORAGE_KEY = 'psykeverse-reader-neutralize';

const WORD_PATTERN = /[\p{L}][\p{L}\p{M}]*(?:['’\-][\p{L}][\p{L}\p{M}]*)*/gu;
const LETTER_PATTERN = /^\p{L}$/u;
const NEUTRALIZED_ELEMENTS_SELECTOR =
  'strong, b, em, i, u, s, strike, del, ins, blockquote';
const EXCLUDED_TEXT_SELECTOR = [
  'pre',
  'code',
  'kbd',
  'samp',
  'math',
  '.katex',
  '.katex-display',
  '.MathJax',
  'script',
  'style',
  'textarea',
  'svg',
].join(', ');

@Component({
  selector: 'app-reading-mode',
  standalone: true,
  imports: [TranslatePipe, ThemeSettingsComponent, ArticleOutlineComponent],
  templateUrl: './reading-mode.component.html',
})
export class ReadingModeComponent {
  readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  readonly article = input.required<Post>();
  readonly closed = output<void>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly frame = viewChild<ElementRef<HTMLElement>>('frame');
  private readonly flow = viewChild<ElementRef<HTMLElement>>('flow');
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');

  readonly appearance = signal<ReaderAppearance>('theme');
  readonly fontIndex = signal(DEFAULT_FONT_INDEX);
  readonly bionic = signal(false);
  readonly upcase = signal(false);
  readonly neutralize = signal(false);
  readonly focusMenuOpen = signal(false);
  readonly themeMenuOpen = signal(false);
  readonly headings = signal<ArticleHeading[]>([]);
  readonly currentChapter = signal<ArticleHeading | null>(null);
  readonly page = signal(0);
  readonly pageCount = signal(1);
  readonly readingProgress = computed(() =>
    this.pageCount() <= 1 ? 100 : this.page() / (this.pageCount() - 1) * 100,
  );
  readonly fontScale = computed(() => FONT_SCALES[this.fontIndex()] ?? 1);
  readonly fontPercent = computed(() => Math.round(this.fontScale() * 100));
  readonly canDecreaseFont = computed(() => this.fontIndex() > 0);
  readonly canIncreaseFont = computed(() => this.fontIndex() < FONT_SCALES.length - 1);
  readonly canPrevious = computed(() => this.page() > 0);
  readonly canNext = computed(() => this.page() < this.pageCount() - 1);

  private pageWidth = 0;
  private destroyed = false;
  private originalHtml = '';
  private sourceKey = '';
  private contentSignature = '';
  private pendingAnchor: number | null = null;

  constructor() {
    this.loadPreferences();
    const listeners = new AbortController();
    const observer = new ResizeObserver(() => this.layout());
    document.addEventListener('keydown', (event) => this.onKeydown(event), {
      signal: listeners.signal,
    });
    document.addEventListener('click', (event) => this.onDocumentClick(event), {
      signal: listeners.signal,
    });
    afterRenderEffect(() => {
      const article = this.article();
      this.fontScale();
      this.appearance();
      this.bionic();
      this.upcase();
      this.neutralize();
      this.i18n.language();
      untracked(() => {
        this.syncContent(article);
        this.layout();
        this.restorePendingAnchor();
      });
    });
    afterNextRender(() => {
      const dialog = this.dialog()?.nativeElement;
      const frame = this.frame()?.nativeElement;
      const flow = this.flow()?.nativeElement;
      if (dialog && !dialog.open) dialog.showModal();
      if (frame) observer.observe(frame);
      if (flow) {
        flow.addEventListener('load', () => this.layout(), {
          capture: true,
          signal: listeners.signal,
        });
      }
      this.layout();
      const fonts = document.fonts;
      if (fonts) void fonts.ready.then(() => this.layout());
    });
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      listeners.abort();
      observer.disconnect();
    });
  }

  setAppearance(appearance: ReaderAppearance) {
    if (appearance === this.appearance()) return;
    this.appearance.set(appearance);
    this.savePreference(APPEARANCE_STORAGE_KEY, appearance);
  }

  decreaseFont() {
    if (!this.canDecreaseFont()) return;
    this.capturePosition();
    this.fontIndex.update((index) => index - 1);
    this.savePreference(FONT_STORAGE_KEY, this.fontIndex());
  }

  increaseFont() {
    if (!this.canIncreaseFont()) return;
    this.capturePosition();
    this.fontIndex.update((index) => index + 1);
    this.savePreference(FONT_STORAGE_KEY, this.fontIndex());
  }

  toggleFocusMenu() {
    this.themeMenuOpen.set(false);
    this.focusMenuOpen.update((open) => !open);
  }

  toggleThemeMenu() {
    this.focusMenuOpen.set(false);
    this.themeMenuOpen.update((open) => !open);
  }

  toggleBionic() {
    this.capturePosition();
    this.bionic.update((enabled) => !enabled);
    this.savePreference(BIONIC_STORAGE_KEY, this.bionic());
  }

  toggleUpcase() {
    this.capturePosition();
    this.upcase.update((enabled) => !enabled);
    this.savePreference(UPCASE_STORAGE_KEY, this.upcase());
  }

  toggleNeutralize() {
    this.capturePosition();
    this.neutralize.update((enabled) => !enabled);
    this.savePreference(NEUTRALIZE_STORAGE_KEY, this.neutralize());
  }

  navigateHeading(heading: ArticleHeading) {
    const frame = this.frame()?.nativeElement;
    if (!frame || this.pageWidth <= 0) return;
    const rect = heading.element.getClientRects()[0];
    if (!rect) return;
    const left = rect.left - frame.getBoundingClientRect().left + this.page() * this.pageWidth;
    this.goToPage(Math.floor((left + 1) / this.pageWidth));
    heading.element.focus({ preventScroll: true });
  }

  previousPage() {
    this.goToPage(this.page() - 1);
  }

  nextPage() {
    this.goToPage(this.page() + 1);
  }

  close() {
    this.closed.emit();
  }

  cancel(event: Event) {
    event.preventDefault();
    this.close();
  }

  private onDocumentClick(event: MouseEvent) {
    if (!this.focusMenuOpen() && !this.themeMenuOpen()) return;
    const target = event.target;
    const inFocusMenu = target instanceof Element && target.closest('.reader-focus-menu');
    const inThemeMenu = target instanceof Element && target.closest('.reader-theme-menu');
    if (this.focusMenuOpen() && !inFocusMenu) this.focusMenuOpen.set(false);
    if (this.themeMenuOpen() && !inThemeMenu) this.themeMenuOpen.set(false);
  }

  private onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.themeMenuOpen()) {
        this.themeMenuOpen.set(false);
        return;
      }
      if (this.focusMenuOpen()) {
        this.focusMenuOpen.set(false);
        return;
      }
      this.close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      if (this.canPrevious()) {
        event.preventDefault();
        this.previousPage();
      }
    }
    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      if (this.canNext()) {
        event.preventDefault();
        this.nextPage();
      }
    }
  }

  private syncContent(article: Post) {
    const content = this.content()?.nativeElement;
    if (!content) return;
    const sourceKey = article.html ?? '';
    const signature =
      `${sourceKey}\u0000${this.bionic() ? 1 : 0}${this.upcase() ? 1 : 0}` +
      `${this.neutralize() ? 1 : 0}`;
    if (signature === this.contentSignature) return;
    if (sourceKey !== this.sourceKey) {
      this.sourceKey = sourceKey;
      this.originalHtml = content.innerHTML;
    }
    this.contentSignature = signature;
    this.rebuildContent();
  }

  private rebuildContent() {
    const content = this.content()?.nativeElement;
    if (!content) return;
    const template = document.createElement('template');
    template.innerHTML = this.originalHtml;
    if (this.neutralize()) {
      this.neutralizeFragment(template.content);
    }
    if (this.bionic() || this.upcase()) {
      this.transformFragment(template.content);
    }
    content.replaceChildren(template.content);
    this.headings.set(collectArticleHeadings(content, 'reader-section'));
  }

  private neutralizeFragment(root: DocumentFragment) {
    const elements = Array.from(root.querySelectorAll(NEUTRALIZED_ELEMENTS_SELECTOR));
    for (const element of elements) {
      if (element.closest(EXCLUDED_TEXT_SELECTOR)) continue;
      element.classList.add('reader-neutral');
    }
  }

  private transformFragment(root: DocumentFragment) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = node.parentElement;
        if (parent?.closest(EXCLUDED_TEXT_SELECTOR)) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue?.trim()) return NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes: Text[] = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode as Text);
    }
    for (const node of nodes) {
      this.transformTextNode(node);
    }
  }

  private transformTextNode(node: Text) {
    const text = node.nodeValue ?? '';
    const fragment = document.createDocumentFragment();
    let lastIndex = 0;
    let changed = false;
    let match: RegExpExecArray | null;
    WORD_PATTERN.lastIndex = 0;
    while ((match = WORD_PATTERN.exec(text)) !== null) {
      if (match.index > lastIndex) {
        fragment.append(text.slice(lastIndex, match.index));
      }
      fragment.append(this.transformWord(match[0]));
      changed = true;
      lastIndex = match.index + match[0].length;
    }
    if (!changed) return;
    if (lastIndex < text.length) {
      fragment.append(text.slice(lastIndex));
    }
    node.parentNode?.replaceChild(fragment, node);
  }

  private transformWord(word: string): DocumentFragment {
    const chars = Array.from(word);
    const wordFragment = document.createDocumentFragment();
    const letterCount = chars.reduce(
      (count, char) => count + (LETTER_PATTERN.test(char) ? 1 : 0),
      0,
    );
    let boldEnd = 0;
    if (this.bionic()) {
      const boldLetters = Math.max(1, Math.round(letterCount * 0.2));
      let seen = 0;
      for (let index = 0; index < chars.length; index++) {
        if (LETTER_PATTERN.test(chars[index])) seen++;
        if (seen >= boldLetters) {
          boldEnd = index + 1;
          break;
        }
      }
    }
    const firstLetter = chars.findIndex((char) => LETTER_PATTERN.test(char));
    let index = 0;
    while (index < chars.length) {
      const bold = this.bionic() && index < boldEnd;
      const upcase = this.upcase() && index === firstLetter;
      let end = index + 1;
      while (
        end < chars.length &&
        (this.bionic() && end < boldEnd) === bold &&
        (this.upcase() && end === firstLetter) === upcase
      ) {
        end++;
      }
      const segment = chars.slice(index, end).join('');
      if (!bold && !upcase) {
        wordFragment.append(segment);
      } else {
        const span = document.createElement('span');
        if (bold) span.classList.add('reader-bionic');
        if (upcase) span.classList.add('reader-upcase');
        span.textContent = segment;
        wordFragment.append(span);
      }
      index = end;
    }
    return wordFragment;
  }

  private capturePosition() {
    this.pendingAnchor = this.captureAnchor();
  }

  private captureAnchor(): number | null {
    const flow = this.flow()?.nativeElement;
    const frame = this.frame()?.nativeElement;
    if (!flow || !frame) return null;
    const viewport = frame.getBoundingClientRect();
    if (viewport.width <= 0 || viewport.height <= 0) return null;
    let absolute = 0;
    const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = node.nodeValue ?? '';
      if (!text.length) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const overlaps = Array.from(range.getClientRects()).some((rect) =>
        this.rectIntersects(rect, viewport),
      );
      if (overlaps) {
        for (let index = 0; index < text.length; index++) {
          const charRange = document.createRange();
          charRange.setStart(node, index);
          charRange.setEnd(node, index + 1);
          if (this.rectIntersects(charRange.getBoundingClientRect(), viewport)) {
            return absolute + index;
          }
        }
        return absolute;
      }
      absolute += text.length;
    }
    return null;
  }

  private restorePendingAnchor() {
    if (this.pendingAnchor === null) return;
    const anchor = this.pendingAnchor;
    this.pendingAnchor = null;
    this.restoreAnchor(anchor);
  }

  private restoreAnchor(anchor: number) {
    const flow = this.flow()?.nativeElement;
    const frame = this.frame()?.nativeElement;
    if (!flow || !frame || this.pageWidth <= 0) return;
    const viewport = frame.getBoundingClientRect();
    let absolute = 0;
    let targetNode: Text | null = null;
    let targetOffset = 0;
    const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const length = node.nodeValue?.length ?? 0;
      if (!length) continue;
      if (anchor < absolute + length) {
        targetNode = node;
        targetOffset = anchor - absolute;
        break;
      }
      absolute += length;
    }
    if (!targetNode) return;
    const length = targetNode.nodeValue?.length ?? 0;
    const offset = Math.min(Math.max(0, targetOffset), Math.max(0, length - 1));
    const range = document.createRange();
    range.setStart(targetNode, offset);
    range.setEnd(targetNode, Math.min(offset + 1, length));
    const rect = range.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return;
    const currentPage = this.page();
    const center = (rect.left + rect.right) / 2 - viewport.left + currentPage * this.pageWidth;
    const targetPage = Math.floor(center / this.pageWidth);
    this.goToPage(targetPage);
  }

  private rectIntersects(rect: DOMRect, viewport: DOMRect) {
    if (rect.width <= 0 || rect.height <= 0) return false;
    return (
      rect.right > viewport.left + 0.5 &&
      rect.left < viewport.right - 0.5 &&
      rect.bottom > viewport.top + 0.5 &&
      rect.top < viewport.bottom - 0.5
    );
  }

  private goToPage(index: number) {
    const target = Math.max(0, Math.min(index, this.pageCount() - 1));
    this.page.set(target);
    this.applyTransform();
  }

  private layout() {
    if (this.destroyed) return;
    const frameElement = this.frame()?.nativeElement;
    const flowElement = this.flow()?.nativeElement;
    if (!frameElement || !flowElement) return;
    const rect = frameElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const width = Math.max(120, rect.width);
    const height = Math.max(120, rect.height);
    flowElement.style.width = `${width}px`;
    flowElement.style.height = `${height}px`;
    flowElement.style.columnWidth = `${width}px`;
    flowElement.style.columnGap = '0px';
    this.pageWidth = width;
    const count = Math.max(1, Math.ceil((flowElement.scrollWidth - 1) / width));
    this.pageCount.set(count);
    const current = Math.min(this.page(), count - 1);
    if (current !== this.page()) this.page.set(current);
    this.applyTransform();
  }

  private applyTransform() {
    const flowElement = this.flow()?.nativeElement;
    if (!flowElement) return;
    flowElement.style.transform = `translateX(-${this.page() * this.pageWidth}px)`;
    this.updateCurrentChapter();
  }

  private updateCurrentChapter() {
    const frame = this.frame()?.nativeElement;
    if (!frame || this.pageWidth <= 0) return;
    const headings = this.headings();
    const chapterLevel = Math.min(...headings.map((heading) => heading.level));
    const viewportLeft = frame.getBoundingClientRect().left;
    let current: ArticleHeading | null = null;
    for (const heading of headings) {
      if (heading.level !== chapterLevel) continue;
      const rect = heading.element.getClientRects()[0];
      if (!rect || (!rect.width && !rect.height)) continue;
      const left = rect.left - viewportLeft + this.page() * this.pageWidth;
      const headingPage = Math.floor((left + 1) / this.pageWidth);
      if (headingPage > this.page()) break;
      current = heading;
    }
    this.currentChapter.set(current);
  }

  private loadPreferences() {
    try {
      const storedAppearance = localStorage.getItem(APPEARANCE_STORAGE_KEY);
      if (storedAppearance === 'theme' || storedAppearance === 'natural') {
        this.appearance.set(storedAppearance);
      }
      const storedFontRaw = localStorage.getItem(FONT_STORAGE_KEY);
      if (storedFontRaw !== null) {
        const storedFont = Number(storedFontRaw);
        if (
          Number.isInteger(storedFont) &&
          storedFont >= 0 &&
          storedFont < FONT_SCALES.length
        ) {
          this.fontIndex.set(storedFont);
        }
      }
      this.bionic.set(localStorage.getItem(BIONIC_STORAGE_KEY) === 'true');
      this.upcase.set(localStorage.getItem(UPCASE_STORAGE_KEY) === 'true');
      this.neutralize.set(localStorage.getItem(NEUTRALIZE_STORAGE_KEY) === 'true');
    } catch {}
  }

  private savePreference(key: string, value: string | number | boolean) {
    try {
      localStorage.setItem(key, String(value));
    } catch {}
  }
}
