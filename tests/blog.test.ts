import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildBlog, parseArticle, readingStats } from '../scripts/blog.mjs';

const source = (fields = '', body = 'Testo') =>
  `---\ntitle: "Un titolo: con due punti"\nsummary: >\n  Un pensiero\n  su due righe.\ndate: 2026-12-11T10:30:00+01:00\npublished: true\n${fields}---\n${body}`;

test('front matter YAML, slug e date/ora rigorosi', () => {
  const article = parseArticle(source(), '2026/idea/index.md');
  assert.equal(article.slug, 'idea');
  assert.equal(article.title, 'Un titolo: con due punti');
  assert.equal(article.summary, 'Un pensiero su due righe.');
  assert.equal(article.language, 'it_IT');
  const english = parseArticle(
    source('coverCaption: A new beginning\ncoverLabel: hello_\n'),
    'en_GB/2026/hello-world-en/index.md',
  );
  assert.equal(english.language, 'en_GB');
  assert.equal(english.coverCaption, 'A new beginning');
  assert.equal(parseArticle(source('language: en_GB\n'), '2026/test.md').language, 'en_GB');
  assert.throws(() => parseArticle(source('language: en_UK\n'), 'test.md'), /language/);
  assert.throws(() => parseArticle(source('coverCaption: 123\n'), 'test.md'), /coverCaption/);
  assert.equal('dateModified' in article, false);
  assert.equal('image' in article, false);
  const extended = parseArticle(
    source(
      'dateModified: 2026-12-12T10:00:00+01:00\nimage: media/blog/cover.webp\n',
    ),
    '2026/extended.md',
  );
  assert.equal(extended.dateModified, '2026-12-12T10:00:00+01:00');
  assert.equal(extended.image, 'media/blog/cover.webp');
  assert.throws(
    () => parseArticle(source('dateModified: 2026-12-12\n'), 'test.md'),
    /dateModified/,
  );
  assert.throws(
    () => parseArticle(source('dateModified: 2026-02-30T10:00:00Z\n'), 'test.md'),
    /dateModified/,
  );
  assert.throws(() => parseArticle(source('image: ""\n'), 'test.md'), /image/);
  assert.throws(() => parseArticle(source('image: 123\n'), 'test.md'), /image/);
  assert.throws(
    () => parseArticle(source().replace('published: true', 'published: "false"'), 'idea.md'),
    /published/,
  );
  for (const date of [
    '2026-02-30T10:30:00+01:00',
    '2026-12-11',
    '2026-12-11T10:30:00',
    '2026-12-11T24:00:00Z',
  ])
    assert.throws(() =>
      parseArticle(source().replace('2026-12-11T10:30:00+01:00', date), 'idea.md'),
    );
  assert.throws(() => parseArticle(source('slug: ../invalid\n'), 'idea.md'), /slug/);
  assert.throws(() => parseArticle(source('slug: list\n'), 'idea.md'), /riservato/);
  assert.throws(() => parseArticle(source('title: duplicato\n'), 'idea.md'));
});

test('pubblicazione ricorsiva, HTML/codice, esclusioni, ordine e ritiro senza residui', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'psykeverse-blog-'));
  try {
    const input = path.join(root, 'articles'),
      output = path.join(root, 'output');
    await mkdir(path.join(input, 'it_IT', '2026', 'idea'), { recursive: true });
    const article = path.join(input, 'it_IT', '2026', 'idea', 'index.md');
    await writeFile(
      article,
      source(
        '',
        `## Heading\n\n**forte**, *corsivo*, \`inline\`.\n\n<div>HTML conservato</div>\n\n\`\`\`typescript\nconst message = '<script>alert(1)</script>';\n\`\`\`\n\n\`\`\`inesistente\n<script>plain</script>\n\`\`\``,
      ),
    );
    await writeFile(
      path.join(input, 'hidden.md'),
      source().replace('published: true', 'published: false'),
    );
    await writeFile(path.join(input, 'future.md'), source().replace('2026-12-11', '2099-12-11'));
    for (const dir of ['draft', 'trash']) {
      await mkdir(path.join(input, dir));
      await writeFile(path.join(input, dir, 'never.md'), 'Non deve neppure essere parsato');
    }
    await mkdir(path.join(input, 'en_GB', '2026', 'older'), { recursive: true });
    await writeFile(
      path.join(input, 'en_GB', '2026', 'older', 'index.html'),
      source(
        '',
        '<h2>HTML aggiuntivo</h2>\n\n**CIAO** e *corsivo*, con <span>HTML inline</span>.',
      ).replace('10:30:00+01:00', '09:00:00Z'),
    );
    const posts = await buildBlog(input, output);
    assert.deepEqual(
      posts.map((p) => p.slug),
      ['future', 'idea', 'older'],
    );
    assert.equal(posts.find((post) => post.slug === 'idea')?.language, 'it_IT');
    assert.equal(posts.find((post) => post.slug === 'older')?.language, 'en_GB');
    const html = await readFile(path.join(output, 'content', 'idea.html'), 'utf8');
    assert.match(html, /<div>HTML conservato<\/div>/);
    assert.match(html, /hljs-keyword/);
    assert.match(html, /&lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /<strong>forte<\/strong>/);
    const mixed = await readFile(path.join(output, 'content', 'older.html'), 'utf8');
    assert.match(mixed, /<strong>CIAO<\/strong>/);
    assert.match(mixed, /<em>corsivo<\/em>/);
    assert.match(mixed, /<span>HTML inline<\/span>/);
    await assert.rejects(access(path.join(output, 'content', 'hidden.html')));
    assert.ok(await readFile(path.join(output, 'content', 'future.html'), 'utf8'));
    // La radice non deve contenere HTML che oscurerebbe la route SPA /blog/:slug.
    await assert.rejects(access(path.join(output, 'idea.html')));
    // Simula artefatti delle precedenti implementazioni, da rimuovere.
    await writeFile(path.join(output, 'idea.json'), '{}');
    await writeFile(path.join(output, 'idea.html'), 'legacy');
    await writeFile(article, source().replace('published: true', 'published: false'));
    await buildBlog(input, output);
    await assert.rejects(access(path.join(output, 'content', 'idea.html')));
    await assert.rejects(access(path.join(output, 'idea.json')));
    await assert.rejects(access(path.join(output, 'idea.html')));
    assert.deepEqual(
      JSON.parse(await readFile(path.join(output, 'index.json'), 'utf8')).map((p) => p.slug),
      ['future', 'older'],
    );
    await writeFile(path.join(input, 'duplicate.md'), source('slug: older\n'));
    await assert.rejects(buildBlog(input, output), /Slug duplicato/);
    // Nessun aggiornamento parziale se la validazione fallisce.
    assert.equal(JSON.parse(await readFile(path.join(output, 'index.json'), 'utf8')).length, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('stima lettura dal testo HTML, soglia 200 parole e minimo un minuto', () => {
  assert.deepEqual(readingStats(''), { wordCount: 0, readingMinutes: 1 });
  assert.deepEqual(
    readingStats('<p>Ciao <strong>mondo</strong> &amp; <a href="https://example.com">lettori</a></p><!-- nascosto -->'),
    { wordCount: 3, readingMinutes: 1 },
  );
  assert.deepEqual(readingStats('<p>' + 'parola '.repeat(200) + '</p>'), {
    wordCount: 200,
    readingMinutes: 1,
  });
  assert.deepEqual(readingStats('<pre><code>' + 'word '.repeat(201) + '</code></pre>'), {
    wordCount: 201,
    readingMinutes: 2,
  });
});
