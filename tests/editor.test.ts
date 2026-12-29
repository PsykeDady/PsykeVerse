import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildBlog, parseArticle } from '../scripts/blog.mjs';
import { buildEditor } from '../scripts/editor.mjs';
import { checkNoEditor } from '../scripts/prerender.mjs';
import { editorRoutes } from '../src/app/editor/editor.routes.ts';

const article = (published: boolean) =>
  `---\ntitle: Prova\nsummary: Appunto\ndate: 2026-01-01T10:00:00Z\npublished: ${published}\n---\n**Testo**`;

async function temporary(run: (root: string) => Promise<void>) {
  const root = await mkdtemp(path.join(tmpdir(), 'psykeverse-editor-'));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function put(root: string, file: string, text: string) {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), text);
}

test('editor: tutti gli stati, slug ripetuti e bozze incomplete; il blog resta pulito', async () => {
  await temporary(async (root) => {
    await put(root, 'content/articles/it_IT/2026/uno/index.md', article(true));
    await put(root, 'content/articles/en_GB/due.md', article(false));
    await put(root, 'content/draft/uno.md', article(true));
    await put(root, 'content/draft/appunti.md', 'Solo **testo**');
    await put(root, 'content/draft/parziale.md', '---\ntitle: Quasi\n---\nCorpo');
    await put(root, 'content/trash/vecchio.md', article(true));

    const content = path.join(root, 'content');
    const posts = await buildEditor(content, path.join(root, 'editor'));
    const states = Object.fromEntries(posts.map((post) => [post.file, post.state]));
    assert.deepEqual(states, {
      'articles/it_IT/2026/uno/index.md': 'published',
      'articles/en_GB/due.md': 'unpublished',
      'draft/uno.md': 'draft',
      'draft/appunti.md': 'draft',
      'draft/parziale.md': 'draft',
      'trash/vecchio.md': 'trash',
    });

    const notes = posts.find((post) => post.file === 'draft/appunti.md');
    assert.equal(notes?.title, 'appunti');
    assert.match(notes?.error ?? '', /front matter/);
    assert.match(notes?.html ?? '', /<strong>testo<\/strong>/);
    const partial = posts.find((post) => post.file === 'draft/parziale.md');
    assert.equal(partial?.title, 'Quasi');
    assert.match(partial?.error ?? '', /summary/);

    const published = await buildBlog(path.join(content, 'articles'), path.join(root, 'blog'));
    assert.deepEqual(
      published.map((post) => post.slug),
      ['uno'],
    );
  });
});

test('editor assente dal sito: nessuna route predefinita, slug riservato e controllo della build', async () => {
  assert.deepEqual(editorRoutes, []);
  assert.throws(() => parseArticle(article(true), 'editor.md'), /riservato/);

  const angular = JSON.parse(await readFile(new URL('../angular.json', import.meta.url), 'utf8'));
  const { options, configurations } = angular.projects.psykeverse.architect.build;
  assert.doesNotMatch(JSON.stringify([options, configurations.production]), /editor/);

  await temporary(async (root) => {
    await put(root, 'main.js', 'console.log(1)');
    await checkNoEditor(root);
    await put(root, 'chunk.js', 'fetch("blog-editor/articles.json")');
    await assert.rejects(checkNoEditor(root), /chunk\.js/);
    await put(root, 'chunk.js', '');
    await put(root, 'blog-editor/articles.json', '[]');
    await assert.rejects(checkNoEditor(root), /blog-editor/);
  });
});
