import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { FORMULA_OPTIONS, formulaSource } from '../src/app/math/formula.ts';

test('Formule: TeX puro e delimitatori producono matematica accessibile', () => {
  const tex = String.raw`\frac{a}{b} + \sqrt{x}`;
  for (const source of [tex, `$${tex}$`, `$$${tex}$$`, `\\[${tex}\\]`, `\\(${tex}\\)`]) {
    assert.equal(formulaSource(source), tex);
    const html = katex.renderToString(formulaSource(source), FORMULA_OPTIONS);
    assert.ok(html.includes('katex-html'));
    assert.ok(html.includes('<math'));
    assert.ok(!html.includes('katex-error'));
  }
});

test('Formule: errori e comandi non attendibili non interrompono la raccolta', () => {
  const invalid = katex.renderToString(String.raw`\frac{`, FORMULA_OPTIONS);
  assert.ok(invalid.includes('katex-error'));
  const unsafe = katex.renderToString(
    String.raw`\href{https://example.com}{link}`,
    FORMULA_OPTIONS,
  );
  assert.ok(!unsafe.includes('<a '));
  assert.ok(!unsafe.includes('href="https://example.com"'));
});
