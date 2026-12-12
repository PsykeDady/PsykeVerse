import { Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core';
import katex from 'katex';
import { FORMULA_OPTIONS, formulaSource } from './formula';

@Component({
  selector: 'app-formula',
  standalone: true,
  template: '<div #output class="formula-output"></div>',
})
export class FormulaComponent {
  readonly source = input.required<string>();
  private readonly output = viewChild.required<ElementRef<HTMLElement>>('output');

  constructor() {
    afterRenderEffect(() => {
      katex.render(formulaSource(this.source()), this.output().nativeElement, FORMULA_OPTIONS);
    });
  }
}
