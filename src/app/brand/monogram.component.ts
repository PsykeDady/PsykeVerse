import { Component } from '@angular/core';
import { MONOGRAM_P, MONOGRAM_SLASH, MONOGRAM_V, MONOGRAM_VIEWBOX } from './monogram';

@Component({
  selector: 'app-monogram',
  standalone: true,
  template: `
    <svg [attr.viewBox]="viewBox" aria-hidden="true" focusable="false">
      <path [attr.d]="p" fill="currentColor" fill-rule="evenodd" />
      <g fill="var(--purple)">
        <path [attr.d]="slash" />
        <path [attr.d]="v" />
      </g>
    </svg>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
        color: var(--text);
      }

      svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
    `,
  ],
})
export class MonogramComponent {
  readonly viewBox = MONOGRAM_VIEWBOX;
  readonly p = MONOGRAM_P;
  readonly slash = MONOGRAM_SLASH;
  readonly v = MONOGRAM_V;
}
