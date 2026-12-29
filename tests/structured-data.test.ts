import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  AUTHOR_IDENTITY,
  PERSON_ID,
  SITE_IDENTITY,
  SITE_URL,
  WEBSITE_ID,
  articleUrl,
  buildArticleStructuredData,
  buildBlogPostingJsonLd,
  buildHomeStructuredData,
  serializeJsonLd,
} from '../src/app/data/structured-data.ts';
import {
  checkSitemapPages,
  flattenPages,
  prerenderArticles,
  renderArticleShell,
} from '../scripts/prerender.mjs';
import { buildSitemap } from '../scripts/seo.mjs';

const post = {
  slug: 'hello-world',
  title: 'Hello world',
  summary: 'Un piccolo punto di partenza.',
  date: '2026-12-11T09:00:00+01:00',
  language: 'it_IT',
};

function graphNodes(data: Record<string, unknown>) {
  assert.equal(data['@context'], 'https://schema.org');
  const graph = data['@graph'];
  assert.ok(Array.isArray(graph));
  const nodes = Object.fromEntries(
    graph.map((node) => [String((node as Record<string, unknown>)['@type']), node]),
  ) as Record<string, Record<string, unknown>>;
  return { graph, nodes };
}

test('homepage: Person e WebSite con identità centralizzata e riferimenti stabili', () => {
  const data = buildHomeStructuredData('Descrizione SEO del sito');
  const { graph, nodes } = graphNodes(data);
  assert.equal(graph.length, 2);
  const person = nodes.Person;
  const website = nodes.WebSite;

  assert.equal(person['@id'], PERSON_ID);
  assert.equal(website['@id'], WEBSITE_ID);
  assert.equal(person.name, 'Davide Galati');
  assert.equal(person.alternateName, 'PsykeDady');
  assert.equal(person.jobTitle, 'Software Developer');
  assert.equal(
    person.description,
    'Software developer, open source enthusiast and technical writer.',
  );
  assert.deepEqual(person.knowsAbout, [
    'Linux',
    'Open Source',
    'Software Development',
    'Java',
    'Bash',
  ]);
  assert.deepEqual(person.sameAs, [...AUTHOR_IDENTITY.sameAs]);
  assert.ok(
    (person.sameAs as string[]).includes('https://github.com/PsykeDady'),
    'GitHub già presente nel progetto deve essere in sameAs',
  );
  assert.ok(
    (person.sameAs as string[]).includes('https://psykefolio.surge.sh'),
    'PsykeFolio già presente nel progetto deve essere in sameAs',
  );
  for (const value of person.sameAs as string[])
    assert.match(value, /^https:\/\/[^\s]+$/, 'sameAs deve contenere URL assoluti');
  for (const value of person.knowsAbout as string[]) assert.ok(value.trim());

  assert.equal(website.name, SITE_IDENTITY.name);
  assert.equal(website.alternateName, 'A universe of questionable ideas');
  assert.equal(website.url, 'https://psykeverse.pages.dev/');
  assert.equal(website.description, 'Descrizione SEO del sito');
  assert.deepEqual(website.creator, { '@id': person['@id'] });
});

test('BlogPosting: metadati, lingua, URL canonici e riferimenti a Person/WebSite', () => {
  const data = buildArticleStructuredData(post, 'Descrizione SEO del sito');
  const { graph, nodes } = graphNodes(data);
  assert.equal(graph.length, 3);
  const person = nodes.Person;
  const website = nodes.WebSite;
  const posting = nodes.BlogPosting;
  const url = SITE_URL + '/blog/hello-world';

  assert.equal(posting.headline, post.title);
  assert.equal(posting.description, post.summary);
  assert.equal(posting.datePublished, post.date);
  assert.equal(posting.inLanguage, 'it-IT');
  assert.equal(posting.url, url);
  assert.equal(posting['@id'], url + '#article');
  assert.deepEqual(posting.mainEntityOfPage, { '@type': 'WebPage', '@id': url });
  assert.deepEqual(posting.author, { '@id': person['@id'] });
  assert.deepEqual(posting.isPartOf, { '@id': website['@id'] });
  assert.equal('dateModified' in posting, false);
  assert.equal('image' in posting, false);
  assert.equal(posting.datePublished, post.date);

  const english = buildBlogPostingJsonLd({ ...post, slug: 'hello-world-en', language: 'en_GB' });
  assert.equal(english.inLanguage, 'en-GB');
  assert.equal(english.url, SITE_URL + '/blog/hello-world-en');

  const extended = buildBlogPostingJsonLd({
    ...post,
    dateModified: '2026-12-12T10:00:00+01:00',
    image: 'media/blog/cover.webp',
  });
  assert.equal(extended.dateModified, '2026-12-12T10:00:00+01:00');
  assert.equal(extended.image, SITE_URL + '/media/blog/cover.webp');
  assert.equal(
    buildBlogPostingJsonLd({ ...post, image: 'https://cdn.example/cover.webp' }).image,
    'https://cdn.example/cover.webp',
  );
});

test('URL assoluti coerenti con la sitemap e con SITE_URL', () => {
  const xml = buildSitemap({ posts: [post] });
  assert.ok(xml.includes('<loc>' + SITE_IDENTITY.url + '</loc>'));
  assert.ok(xml.includes('<loc>' + articleUrl(post.slug) + '</loc>'));
  assert.ok(xml.includes('<lastmod>' + post.date + '</lastmod>'));
  assert.doesNotMatch(xml, /#\//);
  const canonical = (buildArticleStructuredData(post, 'Descrizione')['@graph'] as Array<
    Record<string, unknown>
  >)[2].url;
  assert.equal(canonical, articleUrl(post.slug));
});

test('la shell articolo sostituisce titolo, description, canonical e JSON-LD in sicurezza', () => {
  const shell = `<!doctype html>
<html lang="it-IT">
  <head>
    <title>Home · PsykeVerse</title>
    <meta name="description" content="Descrizione home" />
    <link rel="canonical" href="https://psykeverse.pages.dev/" />
    <script type="application/ld+json" id="structured-data">{"@type":"WebSite"}</script>
  </head>
  <body></body>
</html>`;
  const specialPost = {
    ...post,
    title: 'Titolo <script> & "virgolette"',
    summary: 'Riepilogo </script><script>alert(1)</script> & altro',
  };
  const html = renderArticleShell(shell, specialPost, {
    titleTemplate: '{title} · PsykeVerse',
    websiteDescription: 'Descrizione SEO del sito',
  });
  assert.match(html, /<title>Titolo &lt;script&gt; &amp; &quot;virgolette&quot; · PsykeVerse<\/title>/);
  assert.ok(html.includes('<meta name="description" content="Riepilogo &lt;/script&gt;'));
  assert.ok(html.includes('<link rel="canonical" href="https://psykeverse.pages.dev/blog/hello-world" />'));
  assert.ok(!html.includes('"@type":"WebSite"'));
  assert.ok(!html.includes('</script><script>alert(1)</script>'));
  const match = html.match(
    /<script type="application\/ld\+json" id="structured-data">([\s\S]*?)<\/script>/,
  );
  assert.ok(match, 'JSON-LD presente nella shell');
  const data = JSON.parse(match[1]);
  assert.deepEqual(graphNodes(data).nodes.BlogPosting.headline, specialPost.title);
  assert.deepEqual(graphNodes(data).nodes.BlogPosting.description, specialPost.summary);
  assert.doesNotMatch(match[1], /<\/script>/);
});

test('serializeJsonLd neutralizza chiusura script e separatori di riga', () => {
  const serialized = serializeJsonLd({ text: '</script>&\u2028' });
  assert.ok(!serialized.includes('</script>'));
  assert.ok(!serialized.includes('\u2028'));
  assert.deepEqual(JSON.parse(serialized), { text: '</script>&\u2028' });
});

test('prerender: pagine per route, metadati articolo, 404 e controllo sitemap', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'psykeverse-prerender-'));
  try {
    await mkdir(path.join(root, 'i18n'), { recursive: true });
    await mkdir(path.join(root, 'blog', 'content'), { recursive: true });
    const shell = `<!doctype html><html><head><title>Home · PsykeVerse</title><meta name="description" content="Home" /><link rel="canonical" href="https://psykeverse.pages.dev/" /><script type="application/ld+json" id="structured-data">{}</script></head><body></body></html>`;
    await writeFile(path.join(root, 'index.html'), shell);
    await writeFile(path.join(root, 'index.csr.html'), shell);
    const routes = ['/', '/blog', '/blog/list', '/blog/list/it', '/blog/list/en', '/privacy', '/third-party', '/blog/hello-world', '/blog/english', '/blog/futuro'];
    for (const route of routes.slice(1)) {
      await mkdir(path.join(root, route), { recursive: true });
      await writeFile(path.join(root, route, 'index.html'), shell);
    }
    await writeFile(
      path.join(root, 'i18n', 'it_IT.json'),
      JSON.stringify({
        'meta.title': '{title} · PsykeVerse',
        'meta.description': 'Descrizione SEO del sito',
      }),
    );
    await writeFile(
      path.join(root, 'i18n', 'en_GB.json'),
      JSON.stringify({
        'meta.title': '{title} · PsykeVerse',
        'meta.description': 'English SEO description',
      }),
    );
    await writeFile(
      path.join(root, 'blog', 'index.json'),
      JSON.stringify([post, { ...post, slug: 'english', title: 'English', language: 'en_GB' },
        { ...post, slug: 'futuro', title: 'Segreto', date: new Date(Date.now() + 3600000).toISOString() },
      ]),
    );
    await writeFile(path.join(root, 'blog', 'draft.html'), 'bozza');

    assert.equal(await flattenPages(root, routes), 10);
    await access(path.join(root, '404.html'));
    await assert.rejects(access(path.join(root, 'blog', 'english')));
    const blog = await readFile(path.join(root, 'blog.html'), 'utf8');
    assert.ok(blog.includes('href="' + SITE_URL + '/blog"'));
    assert.doesNotMatch(blog, /hreflang/);

    assert.equal(await prerenderArticles(root), 2);
    const italian = await readFile(path.join(root, 'blog', 'hello-world.html'), 'utf8');
    const english = await readFile(path.join(root, 'blog', 'english.html'), 'utf8');
    assert.ok(italian.includes('Descrizione SEO del sito'));
    assert.ok(english.includes('English SEO description'));
    await assert.rejects(access(path.join(root, 'blog', 'draft.html')));
    for (const [page, canonical] of [
      ['list', 'it'],
      ['list/it', 'it'],
      ['list/en', 'en'],
    ]) {
      const list = await readFile(path.join(root, 'blog', page + '.html'), 'utf8');
      assert.ok(
        list.includes('rel="canonical" href="' + SITE_URL + '/blog/list/' + canonical + '"'),
      );
      for (const lang of ['it', 'en'])
        assert.ok(
          list.includes('hreflang="' + lang + '" href="' + SITE_URL + '/blog/list/' + lang + '"'),
        );
    }
    const scheduled = await readFile(path.join(root, 'blog', 'futuro.html'), 'utf8');
    assert.doesNotMatch(scheduled, /Segreto/);

    const sitemap = (posts: { slug: string }[]) =>
      writeFile(path.join(root, 'sitemap.xml'), buildSitemap({ posts }));
    await sitemap([{ slug: 'hello-world' }]);
    await checkSitemapPages(root);
    await sitemap([{ slug: 'mancante' }]);
    await assert.rejects(checkSitemapPages(root), /blog\/mancante/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
