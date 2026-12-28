import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
export const THEMES = [
  { id: 'solarized', nameKey: 'theme.solarized', mode: 'light' },
  { id: 'snow-storm', nameKey: 'theme.snow-storm', mode: 'light' },
  { id: 'simple-light', nameKey: 'theme.simple-light', mode: 'light' },
  { id: 'high-contrast', nameKey: 'theme.high-contrast', mode: 'light' },
  { id: 'polar-night', nameKey: 'theme.polar-night', mode: 'dark' },
  { id: 'dracula', nameKey: 'theme.dracula', mode: 'dark' },
  { id: 'simple-dark', nameKey: 'theme.simple-dark', mode: 'dark' },
  { id: 'high-darkstrast', nameKey: 'theme.high-darkstrast', mode: 'dark' },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly themes = THEMES;
  readonly current = signal<ThemeId>('polar-night');
  readonly automatic = signal(true);
  private readonly media = isPlatformBrowser(inject(PLATFORM_ID))
    ? matchMedia('(prefers-color-scheme: dark)')
    : null;

  constructor() {
    // Nel prerendering il tema resta da scegliere: lo applica theme-init.js.
    if (!this.media) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('psykeverse-theme');
    } catch {}
    if (saved && THEMES.some((t) => t.id === saved)) {
      this.automatic.set(false);
      this.apply(saved as ThemeId);
    } else this.followSystem();
    this.media.addEventListener('change', () => {
      if (this.automatic()) this.followSystem();
    });
  }

  get dark() {
    return THEMES.find((t) => t.id === this.current())?.mode === 'dark';
  }

  select(id: string) {
    if (!THEMES.some((t) => t.id === id)) return;
    this.automatic.set(false);
    this.apply(id as ThemeId);
    this.save(id);
  }

  toggle() {
    this.select(this.dark ? 'solarized' : 'polar-night');
  }

  system() {
    this.automatic.set(true);
    this.save(null);
    this.followSystem();
  }

  private followSystem() {
    this.apply(this.media?.matches ? 'polar-night' : 'solarized');
  }

  private apply(id: ThemeId) {
    this.current.set(id);
    document.documentElement.dataset['theme'] = id;
    document.documentElement.style.colorScheme = this.dark ? 'dark' : 'light';
  }

  private save(id: string | null) {
    try {
      if (id) localStorage.setItem('psykeverse-theme', id);
      else localStorage.removeItem('psykeverse-theme');
    } catch {}
  }
}
