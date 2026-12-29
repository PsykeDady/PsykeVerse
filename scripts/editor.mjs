import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { parseArticle, readingStats, renderMarkdown } from './blog.mjs';

async function sources(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await sources(file)));
    else if (entry.isFile() && /\.(md|html)$/.test(entry.name)) files.push(file);
  }
  return files;
}

// Una bozza può essere incompleta: si mostra ciò che c'è, insieme all'errore.
function parseIncomplete(raw, file, error) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  let meta = {};
  try {
    meta = (match && parseDocument(match[1]).toJS()) || {};
  } catch {}

  const text = (value) => (typeof value === 'string' ? value.trim() : '');
  const name = path.basename(file, path.extname(file));
  const folder = path.basename(path.dirname(file));

  return {
    slug: '',
    title: text(meta.title) || (name === 'index' ? folder : name),
    summary: text(meta.summary),
    date: Number.isNaN(Date.parse(text(meta.date))) ? '' : text(meta.date),
    language: meta.language === 'en_GB' || file.split(path.sep).includes('en_GB') ? 'en_GB' : 'it_IT',
    published: meta.published === true,
    error: error.message.replace(file + ': ', ''),
    body: match ? raw.slice(match[0].length) : raw,
  };
}

function stateOf(file, published) {
  const folders = path.dirname(file).toLowerCase().split(path.sep);
  if (folders.includes('trash')) return 'trash';
  if (folders.includes('draft')) return 'draft';
  return published ? 'published' : 'unpublished';
}

// Tutti gli articoli, anche bozze e cestino, per /blog/editor. La destinazione
// deve restare fuori da public/, che viene copiata nel sito pubblicato.
export async function buildEditor(content, destination) {
  const posts = [];

  for (const folder of ['articles', 'draft', 'trash']) {
    for (const source of await sources(path.join(content, folder))) {
      const file = path.relative(content, source);
      const raw = await readFile(source, 'utf8');
      let article;
      try {
        article = parseArticle(raw, file);
      } catch (error) {
        article = parseIncomplete(raw, file, error);
      }

      const { published, body, ...meta } = article;
      const html = renderMarkdown(body);
      posts.push({
        ...meta,
        ...readingStats(html),
        file: file.split(path.sep).join('/'),
        state: stateOf(file, published),
        html,
      });
    }
  }

  // Prima quelli senza data, poi dal più recente.
  const time = (post) => (post.date ? Date.parse(post.date) : Number.MAX_SAFE_INTEGER);
  posts.sort((a, b) => time(b) - time(a) || a.file.localeCompare(b.file));

  await mkdir(destination, { recursive: true });
  await writeFile(path.join(destination, 'articles.json'), JSON.stringify(posts));
  return posts;
}
