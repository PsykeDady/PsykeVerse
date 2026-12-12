import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHobbies } from '../src/app/data/hobbies.ts';
const config = JSON.parse(
  await readFile(new URL('../public/data/hobbies.json', import.meta.url), 'utf8'),
);

test('hobby configurati: tre categorie navigabili, due statiche, piattaforme prima dei giochi', () => {
  const hobbies = parseHobbies(config);
  assert.equal(hobbies.length, 5);
  assert.deepEqual(
    hobbies.filter((hobby) => hobby.items !== undefined).map((hobby) => hobby.id),
    ['gaming', 'anime', 'tv'],
  );
  const gaming = hobbies.find((hobby) => hobby.id === 'gaming')!.items!;
  assert.deepEqual(
    gaming.slice(0, 3).map((item) => [item.kind, item.title]),
    [
      ['platform', 'Steam Deck'],
      ['platform', 'Nintendo Switch'],
      ['platform', 'PC gaming'],
    ],
  );
  assert.equal(gaming.filter((item) => item.kind === 'game').length, 10);
  for (const item of gaming.filter((item) => item.kind === 'game'))
    assert.ok(item.platforms.length);
  for (const category of hobbies.filter((hobby) => ['anime', 'tv'].includes(hobby.id))) {
    for (const item of category.items!) {
      assert.equal(item.kind, 'favourite');
      assert.equal(item.platforms, undefined);
    }
  }
  assert.equal(hobbies.find((hobby) => hobby.id === 'anime')!.items!.length, 4);
  assert.equal(hobbies.find((hobby) => hobby.id === 'tv')!.items!.length, 6);
});

test('hobby: rifiuta JSON incompleti, tipi ambigui e identificatori duplicati', () => {
  const invalid = (change: (data: any) => void) => {
    const copy = structuredClone(config);
    change(copy);
    assert.throws(() => parseHobbies(copy), /Configurazione hobby non valida/);
  };
  invalid((data) => data.categories.push(data.categories[0]));
  invalid((data) => data.categories[0].items.push(data.categories[0].items[0]));
  invalid(
    (data) => (data.categories[0].items.find((item: any) => item.kind === 'game').platforms = []),
  );
  invalid((data) => (data.categories[1].items[0].platforms = ['Non deve essere mostrata']));
  invalid((data) => (data.categories[0].titleKey = 'chiave.inesistente'));
  invalid((data) => (data.categories[0].id = '../gaming'));
  invalid((data) => (data.categories[0].icon = 'bad icon'));
  invalid((data) => (data.categories[0].items[0].kind = 'unknown'));
  assert.throws(() => parseHobbies({ categories: null }));
  assert.deepEqual(parseHobbies({ categories: [] }), []);
});
