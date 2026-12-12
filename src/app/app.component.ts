import { MonogramComponent } from './brand/monogram.component';
import { TranslatePipe } from './i18n/translate.pipe';
import { I18nService } from './i18n/i18n.service';
import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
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
  readonly home = signal(true);
  @ViewChild('drawer') drawer!: ElementRef<HTMLDialogElement>;
  @ViewChild('main') main!: ElementRef<HTMLElement>;

  constructor() {
    const router = inject(Router);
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
        this.home.set(e.urlAfterRedirects.split(/[?#]/)[0] === '/');
        this.closeMenu();
        setTimeout(() => this.main?.nativeElement.focus({ preventScroll: true }));
      }
    });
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
