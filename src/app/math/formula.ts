import katex from 'katex';

// I JSON possono contenere TeX puro o i delimitatori usati negli editor Markdown.
export function formulaSource(source: string): string {
  const text = source.trim();
  for (const [open, close] of [
    ['$$', '$$'],
    ['\\[', '\\]'],
    ['\\(', '\\)'],
    ['$', '$'],
  ]) {
    if (text.startsWith(open) && text.endsWith(close) && text.length > open.length + close.length) {
      return text.slice(open.length, -close.length).trim();
    }
  }
  return text;
}

export const FORMULA_OPTIONS: katex.KatexOptions = {
  displayMode: true,
  output: 'htmlAndMathml',
  throwOnError: false,
  trust: false,
  maxSize: 20,
  maxExpand: 1000,
};
