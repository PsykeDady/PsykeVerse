import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translate, detectLanguage } from '../src/app/i18n/translate.ts';
import { validateCatalogs, loadCatalogs } from '../src/app/i18n/catalog-loader.ts';
const read = (locale: string) =>
  JSON.parse(readFileSync(new URL('../public/i18n/' + locale + '.json', import.meta.url), 'utf8'));
const catalogs = validateCatalogs(read('it_IT'), read('en_GB'));

test('i due JSON hanno le stesse chiavi e valori validi', () => {
  assert.deepEqual(Object.keys(catalogs.it_IT).sort(), Object.keys(catalogs.en_GB).sort());
  assert.ok(Object.keys(catalogs.it_IT).length > 100);
});
test('cataloghi incompleti, valori non stringa e segnaposto diversi vengono rifiutati', () => {
  const it = read('it_IT');
  const en = read('en_GB');
  const missing = { ...en };
  delete missing['collection.total'];
  assert.throws(() => validateCatalogs(it, missing));
  assert.throws(() => validateCatalogs(it, { ...en, 'collection.total': 5 }));
  assert.throws(() => validateCatalogs(it, { ...en, 'collection.total': '{number} items' }));
  assert.throws(() => validateCatalogs(it, { ...en, 'collection.total': '' }));
  assert.throws(() => validateCatalogs([], en));
});
test('locale salvato e preferenze precedenti prevalgono sul browser', () => {
  assert.equal(detectLanguage('it_IT', 'en-US'), 'it_IT');
  assert.equal(detectLanguage('en_GB', 'it-IT'), 'en_GB');
  assert.equal(detectLanguage('it', 'en-US'), 'it_IT');
  assert.equal(detectLanguage('en', 'it-IT'), 'en_GB');
  assert.equal(detectLanguage(null, 'en-GB'), 'en_GB');
  assert.equal(detectLanguage('invalid', 'it-IT'), 'it_IT');
  assert.equal(detectLanguage(null, 'fr-FR'), 'it_IT');
});
test('le etichette e i segnaposto provengono dai JSON senza interpretare HTML', () => {
  assert.equal(
    translate(catalogs.it_IT, 'section.blog.title'),
    catalogs.it_IT['section.blog.title'],
  );
  assert.equal(
    translate(catalogs.en_GB, 'collection.total', { count: 25 }),
    '25 items to discover',
  );
  assert.equal(
    translate(catalogs.it_IT, 'collection.filterTag', { tag: '<code>' }),
    'Filtra per <code>',
  );
  assert.equal(
    translate(catalogs.en_GB, 'collection.filterTag', { tag: '{count}' }),
    'Filter by {count}',
  );
});
test('il loader fa fetch dei due file pubblici e restituisce i cataloghi validati', async () => {
  const urls: string[] = [];
  const fakeFetch: typeof fetch = async (url, options) => {
    urls.push(String(url));
    assert.ok(options?.signal);
    return new Response(
      JSON.stringify(String(url).includes('it_IT') ? read('it_IT') : read('en_GB')),
    );
  };
  assert.deepEqual(await loadCatalogs(fakeFetch), catalogs);
  assert.deepEqual(urls.sort(), ['i18n/en_GB.json', 'i18n/it_IT.json']);
});
test('HTTP fallito e JSON non valido impediscono un avvio parzialmente tradotto', async () => {
  await assert.rejects(
    loadCatalogs(async () => new Response('Unavailable', { status: 503 })),
    /503/,
  );
  await assert.rejects(loadCatalogs(async () => new Response('{invalid')));
  await assert.rejects(
    loadCatalogs(async () => new Response(JSON.stringify({ wrong: 'catalog' }))),
    /Missing translation/,
  );
});
