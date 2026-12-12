import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEntries } from '../src/app/data/normalize.ts';

test('pillole: preserva testo e tag senza interpretare markup', () => {
  const [entry] = normalizeEntries([
    { text: 'Usa `git status` <script>alert(1)</script>', tags: ['git'] },
  ]);
  assert.equal(entry.text, 'Usa `git status` <script>alert(1)</script>');
  assert.deepEqual(entry.tags, ['git']);
});
test('battute e proverbi: supporta array di stringhe', () => {
  assert.deepEqual(normalizeEntries(['Ciao']), [{ text: 'Ciao', tags: [] }]);
});
test('Food Laws: supporta tag al singolare, descrizione, formula e varianti', () => {
  const [entry] = normalizeEntries([
    {
      title: 'Pasta',
      short: 'Non basta',
      description: 'Una legge',
      tag: ['cibo'],
      latexFormula: 'P < F',
      variants: ['Corollario'],
    },
  ]);
  assert.equal(entry.title, 'Pasta');
  assert.equal(entry.text, 'Non basta');
  assert.equal(entry.description, 'Una legge');
  assert.deepEqual(entry.tags, ['cibo']);
  assert.equal(entry.formula, 'P < F');
  assert.deepEqual(entry.variants, ['Corollario']);
});
test('formati remoti inattesi falliscono con errore gestibile', () => {
  for (const invalid of [
    null,
    {},
    'test',
    [null],
    [1],
    [{}],
    [{ text: 1 }],
    [{ text: 'ok', tags: 'git' }],
    [{ text: 'ok', tags: [4] }],
  ])
    assert.throws(() => normalizeEntries(invalid));
  assert.deepEqual(normalizeEntries([]), []);
});
