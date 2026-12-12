import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveReadingMode, pickRandom } from '../src/app/data/reading-mode.ts';

test('la raccolta richiede una scelta anche con un parametro sconosciuto', () => {
  for (const mode of [null, '', 'invalid', 'LIST'])
    assert.equal(resolveReadingMode(true, mode), null);
  assert.equal(resolveReadingMode(true, 'random'), 'random');
  assert.equal(resolveReadingMode(true, 'list'), 'list');
});
test('le sezioni senza scelta mantengono la lista predefinita', () => {
  assert.equal(resolveReadingMode(false, null), 'list');
  assert.equal(resolveReadingMode(false, 'random'), 'list');
});
test('Random gestisce raccolte vuote o con un solo elemento', () => {
  assert.equal(pickRandom([]), null);
  const entry = { text: 'Unica battuta' };
  assert.equal(pickRandom([entry], entry), entry);
});
test('Random evita di ripetere subito lo stesso elemento quando ci sono alternative', () => {
  const entries = [{ text: 'Prima' }, { text: 'Seconda' }, { text: 'Terza' }];
  let previous = entries[0];
  for (let i = 0; i < 30; i++) {
    const next = pickRandom(entries, previous)!;
    assert.ok(entries.includes(next));
    assert.notEqual(next, previous);
    previous = next;
  }
});
