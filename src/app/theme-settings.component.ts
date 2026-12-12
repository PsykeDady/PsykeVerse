import { TranslatePipe } from './i18n/translate.pipe';
import { I18nService } from './i18n/i18n.service';
import { Component, Input, inject } from '@angular/core';
import { ThemeService } from './theme.service';
@Component({
  selector: 'app-theme-settings',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <section class="theme-settings" [attr.aria-labelledby]="selectId + '-title'">
      <div class="theme-heading">
        <h3 [id]="selectId + '-title'">{{ 'theme.title' | t }}</h3>
        <button
          type="button"
          class="theme-switch"
          role="switch"
          [attr.aria-checked]="theme.dark"
          [attr.aria-label]="'theme.darkSwitch' | t"
          (click)="theme.toggle()"
        >
          <span aria-hidden="true">☀</span>
          <span class="switch-track"><span></span></span>
          <span aria-hidden="true">☾</span>
        </button>
      </div>
      <label [for]="selectId">{{ 'theme.select' | t }}</label>
      <select
        [id]="selectId"
        [value]="theme.current()"
        (change)="theme.select($any($event.target).value)"
      >
        <optgroup [label]="'theme.lightGroup' | t">
          @for (t of theme.themes; track t.id) {
            @if (t.mode === 'light') {
              <option [value]="t.id" [selected]="theme.current() === t.id">{{ t.nameKey | t }}</option>
            }
          }
        </optgroup>
        <optgroup [label]="'theme.darkGroup' | t">
          @for (t of theme.themes; track t.id) {
            @if (t.mode === 'dark') {
              <option [value]="t.id" [selected]="theme.current() === t.id">{{ t.nameKey | t }}</option>
            }
          }
        </optgroup>
      </select>
      <button class="system-theme" [attr.aria-pressed]="theme.automatic()" (click)="theme.system()">{{ (theme.automatic() ? 'theme.following' : 'theme.useSystem') | t }}</button>
      <p class="small muted">{{ 'theme.saved' | t }}</p>
    </section>
  `,
})
export class ThemeSettingsComponent {
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
  @Input() selectId = 'theme-select';
}
