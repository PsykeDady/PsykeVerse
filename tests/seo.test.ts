import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRobots, buildSitemap, SITE_URL } from '../scripts/seo.mjs';

test('robots.txt consente la scansione e dichiara la sitemap', () => {
  const robots = buildRobots();
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.ok(robots.includes('Sitemap: ' + SITE_URL + '/sitemap.xml'));
});

test('sitemap include home, sezioni interne, hobby navigabili e articoli', () => {
  const xml = buildSitemap({
    sections: [
      { id: 'tech', path: '/raccolte/tech' },
      { id: 'github', path: '/github' },
      { id: 'hobby', path: '/hobby' },
      { id: 'portfolio', url: 'https://psykefolio.surge.sh' },
    ],
    hobbies: [
      { id: 'gaming', items: [{ id: 'steam-deck' }] },
      { id: 'anime', items: [] },
      { id: 'coding' },
    ],
    posts: [
      { slug: 'hello-world', date: '2026-12-11T09:00:00+01:00' },
      { slug: 'senza-data' },
    ],
  });

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/raccolte/tech</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/github</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/hobby</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/hobby/gaming</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/hobby/anime</loc>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/blog/hello-world</loc>'));
  assert.ok(xml.includes('<lastmod>2026-12-11T09:00:00+01:00</lastmod>'));
  assert.ok(xml.includes('<loc>' + SITE_URL + '/blog/senza-data</loc>'));
  assert.doesNotMatch(xml, /#\//);
  assert.equal(xml.match(/<lastmod>/g)?.length, 1);
  assert.doesNotMatch(xml, /psykefolio/);
  assert.doesNotMatch(xml, /hobby\/coding/);
});

test('sitemap include le liste statiche ed esclude gli articoli programmati', () => {
  const xml = buildSitemap({
    sections: [
      { id: 'blog', path: '/blog' },
      { id: 'github', path: '/github' },
    ],
    posts: [{ slug: 'futuro', date: new Date(Date.now() + 3600000).toISOString() }],
  });
  for (const list of ['/blog/list/it', '/blog/list/en', '/github/list'])
    assert.equal(xml.split('<loc>' + SITE_URL + list + '</loc>').length, 2);
  assert.doesNotMatch(xml, /blog\/list<|futuro/);
});

test('sitemap include l’informativa privacy', () => {
  assert.ok(buildSitemap().includes('<loc>' + SITE_URL + '/privacy</loc>'));
});

test('sitemap gestisce dominio personalizzato e caratteri XML', () => {
  const xml = buildSitemap(
    {
      sections: [{ id: 'blog', path: '/blog?a=1&b=2' }],
    },
    'https://example.test/',
  );
  assert.ok(xml.includes('<loc>https://example.test/</loc>'));
  assert.ok(xml.includes('<loc>https://example.test/blog?a=1&amp;b=2</loc>'));
  assert.ok(!xml.includes('example.test//'));
  assert.ok(buildRobots('https://example.test/').includes('Sitemap: https://example.test/sitemap.xml'));
});
