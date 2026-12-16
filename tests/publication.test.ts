import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  availablePosts,
  isNewPost,
  isPostVisible,
  newestPostsFirst,
  nextPublicationDelay,
} from '../src/app/data/publication.ts';

test('pubblicazione: visibilità a confine esatto con fusi differenti', () => {
  const now = Date.parse('2026-12-11T18:00:00Z');
  const past = { slug: 'past', date: '2026-12-11T18:59:59+01:00' };
  const due = { slug: 'due', date: '2026-12-11T19:00:00+01:00' };
  const future = { slug: 'future', date: '2026-12-11T19:00:01+01:00' };
  assert.equal(isPostVisible(due, now - 1), false);
  assert.equal(isPostVisible(due, now), true);
  assert.deepEqual(availablePosts([past, due, future], now), [past, due]);
  assert.deepEqual(availablePosts([future], now + 1000), [future]);
  assert.equal(isPostVisible({ date: 'non valida' }, now), false);
});
test('timer: prossima pubblicazione e date lontane senza overflow', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(nextPublicationDelay([], now), null);
  assert.equal(nextPublicationDelay([{ date: '2025-01-01T00:00:00Z' }], now), null);
  assert.equal(
    nextPublicationDelay([{ date: '2026-01-01T00:00:01Z' }, { date: '2099-01-01T00:00:00Z' }], now),
    1000,
  );
  assert.equal(nextPublicationDelay([{ date: '2099-01-01T00:00:00Z' }], now), 60000);
});

test('lingue indipendenti: lista e pool casuale contengono solo il locale selezionato', () => {
  const now = Date.parse('2026-01-01T10:00:00Z');
  const italian = { slug: 'pensiero', date: '2025-01-01T00:00:00Z', language: 'it_IT' };
  const english = { slug: 'different-thought', date: '2025-01-01T00:00:00Z', language: 'en_GB' };
  const legacy = { slug: 'vecchio', date: '2025-01-01T00:00:00Z' };
  const future = { slug: 'futuro', date: '2099-01-01T00:00:00Z', language: 'it_IT' };
  assert.deepEqual(availablePosts([italian, english, legacy, future], now, 'it_IT'), [
    italian,
    legacy,
  ]);
  assert.deepEqual(availablePosts([italian, english, legacy, future], now, 'en_GB'), [english]);
});

test('badge nuovo: finestra di 72 ore dalla pubblicazione', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  assert.equal(isNewPost({ date: '2026-12-10T12:00:00Z' }, now), true);
  assert.equal(isNewPost({ date: '2026-12-07T12:00:01Z' }, now), true);
  assert.equal(isNewPost({ date: '2026-12-07T12:00:00Z' }, now), false);
  assert.equal(isNewPost({ date: '2026-12-10T12:00:01Z' }, now), false);
  assert.equal(isNewPost({ date: '2026-09-01T00:00:00Z' }, now), false);
  assert.equal(isNewPost({ date: 'non valida' }, now), false);
});

test('timeline: articoli sempre dal più recente, con pareggi deterministici', () => {
  const older = { slug: 'vecchio', date: '2026-01-01T10:00:00+01:00' };
  const newest = { slug: 'ultimo', date: '2026-01-03T10:00:00+01:00' };
  const middle = { slug: 'mezzo', date: '2026-01-02T10:00:00+01:00' };
  const sameDateB = { slug: 'beta', date: '2026-01-03T09:00:00Z' };
  const sameDateA = { slug: 'alpha', date: '2026-01-03T10:00:00+01:00' };
  assert.deepEqual(
    newestPostsFirst([older, newest, middle, sameDateB, sameDateA]).map((post) => post.slug),
    ['alpha', 'beta', 'ultimo', 'mezzo', 'vecchio'],
  );
});
