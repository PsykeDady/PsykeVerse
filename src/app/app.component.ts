import { MonogramComponent } from './brand/monogram.component';
import { TranslatePipe } from './i18n/translate.pipe';
import { I18nService } from './i18n/i18n.service';
import { Location, isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  PLATFORM_ID,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ThemeSettingsComponent } from './theme-settings.component';
import type { TranslationKey } from './i18n/translations';
import { SECTIONS } from './data/sections';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    MonogramComponent,
    TranslatePipe,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ThemeSettingsComponent,
  ],
  templateUrl: './app.component.html',
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly sections = SECTIONS;
  readonly home = signal(this.isHome(inject(Location).path()));
  @ViewChild('drawer') drawer!: ElementRef<HTMLDialogElement>;
  @ViewChild('main') main!: ElementRef<HTMLElement>;
  @ViewChild('homeTheme') homeTheme!: ElementRef<HTMLDetailsElement>;

  constructor() {
    const router = inject(Router);
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    let initial = true;
    router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationEnd) {
        let route = router.routerState.snapshot.root;
        while (route.firstChild) route = route.firstChild;
        this.i18n.setTitle(
          (route.data['titleKey'] ??
            (route.routeConfig?.path === 'raccolte/:id'
              ? (SECTIONS.find((section) => section.id === route.paramMap.get('id'))?.titleKey ??
                'collection.missingTitle')
              : 'meta.home')) as TranslationKey,
        );
        this.home.set(this.isHome(e.urlAfterRedirects));
        // La pagina è già utilizzabile durante la navigazione iniziale: ciò che
        // l'utente ha aperto nel frattempo deve restare aperto.
        if (!initial) {
          this.closeMenu();
          this.closeHomeTheme();
        }
        initial = false;
        if (browser) setTimeout(() => this.main?.nativeElement.focus({ preventScroll: true }));
      }
    });
  }

  private isHome(url: string) {
    return ['', '/'].includes(url.split(/[?#]/)[0]);
  }

  @HostListener('document:click', ['$event'])
  closeHomeThemeOnOutsideClick(event: MouseEvent) {
    const details = this.homeTheme?.nativeElement;
    const target = event.target;
    if (!details?.open || !(target instanceof Node) || details.contains(target)) return;
    details.open = false;
  }

  @HostListener('document:keydown', ['$event'])
  closeHomeThemeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    const details = this.homeTheme?.nativeElement;
    if (!details?.open) return;
    event.preventDefault();
    this.closeHomeTheme();
    details.querySelector('summary')?.focus();
  }

  closeHomeTheme() {
    const details = this.homeTheme?.nativeElement;
    if (details?.open) details.open = false;
  }

  openMenu() {
    this.drawer.nativeElement.showModal();
  }

  closeMenu() {
    if (this.drawer?.nativeElement.open) this.drawer.nativeElement.close();
  }

  backdrop(event: MouseEvent) {
    if (event.target === this.drawer.nativeElement) this.closeMenu();
  }
}
