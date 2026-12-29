import { listPath } from '../src/app/data/list-paths.ts';
import { readdir, readFile, mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { Marked } from 'marked';
import hljs from 'highlight.js';

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const markdown = new Marked({
  renderer: {
    code({ text, lang }) {
      const language = (lang ?? '').trim().split(/\s+/)[0];
      const known = language && hljs.getLanguage(language);
      const rendered = known
        ? hljs.highlight(text, { language, ignoreIllegals: true }).value
        : escape(text);
      return `<pre><code class="hljs${known ? ' language-' + escape(language) : ''}">${rendered}</code></pre>\n`;
    },
  },
});

// Markdown è sempre il motore principale, anche per sorgenti HTML legacy.
export const renderMarkdown = (body) => markdown.parse(body);

// Conta il testo renderizzato: markup, URL e metadati non sono parole.
export function readingStats(html) {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#39|apos|rsquo|lsquo);/gi, "'")
    .replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (_, hex, decimal) => {
      const code = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&[a-z][a-z0-9]+;/gi, ' ');
  const segments = new Intl.Segmenter('it', { granularity: 'word' }).segment(text);
  const wordCount = Array.from(segments).filter((segment) => segment.isWordLike).length;

  return { wordCount, readingMinutes: Math.max(1, Math.ceil(wordCount / 200)) };
}

function validateIsoDate(date, field, file) {
  const dateMatch =
    typeof date === 'string' &&
    date.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/);
  if (!dateMatch || Number.isNaN(Date.parse(date)))
    throw new Error(file + ': ' + field + ' richiede data, ora e fuso ISO 8601');
  const calendar = new Date(dateMatch[1] + 'T00:00:00Z');
  if (
    calendar.toISOString().slice(0, 10) !== dateMatch[1] ||
    +dateMatch[2] > 23 ||
    +dateMatch[3] > 59 ||
    +(dateMatch[4] ?? 0) > 59
  )
    throw new Error(file + ': ' + field + ' non valida');
  return date;
}

export function parseArticle(raw, file) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error(file + ': front matter YAML obbligatorio');
  const document = parseDocument(match[1], { uniqueKeys: true });
  if (document.errors.length) throw new Error(file + ': ' + document.errors[0].message);
  const meta = document.toJS();
  if (!meta || Array.isArray(meta) || typeof meta !== 'object')
    throw new Error(file + ': metadati non validi');
  for (const field of ['title', 'summary'])
    if (typeof meta[field] !== 'string' || !meta[field].trim())
      throw new Error(file + ': ' + field + ' obbligatorio');
  if (typeof meta.published !== 'boolean')
    throw new Error(file + ': published deve essere true oppure false');
  // Fuso esplicito: niente interpretazioni dipendenti dal computer che esegue la build.
  const date = validateIsoDate(meta.date, 'date', file);
  const name = path.basename(file, path.extname(file));
  const slug = meta.slug ?? (name === 'index' ? path.basename(path.dirname(file)) : name);
  if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug))
    throw new Error(file + ': slug non valido');
  // In locale /blog/editor è la pagina di lavoro: un articolo omonimo sarebbe irraggiungibile.
  if (slug === 'editor') throw new Error(file + ': slug editor riservato');
  if (listPath('blog') === '/blog/' + slug)
    throw new Error(file + ': slug riservato alla lista del blog');
  const language =
    meta.language ??
    file.split(path.sep).find((part) => ['it_IT', 'en_GB'].includes(part)) ??
    'it_IT';
  if (!['it_IT', 'en_GB'].includes(language))
    throw new Error(file + ': language deve essere it_IT o en_GB');
  const cover = {};
  for (const field of ['coverLabel', 'coverCaption'])
    if (meta[field] !== undefined) {
      if (typeof meta[field] !== 'string')
        throw new Error(file + ': ' + field + ' deve essere testo');
      cover[field] = meta[field].trim();
    }
  const extra = {};
  if (meta.dateModified !== undefined)
    extra.dateModified = validateIsoDate(meta.dateModified, 'dateModified', file);
  if (meta.image !== undefined) {
    if (typeof meta.image !== 'string' || !meta.image.trim())
      throw new Error(file + ': image deve essere un URL o percorso non vuoto');
    extra.image = meta.image.trim();
  }
  return {
    slug,
    title: meta.title.trim(),
    summary: meta.summary.trim(),
    date,
    language,
    ...cover,
    ...extra,
    published: meta.published,
    body: raw.slice(match[0].length),
  };
}

async function removeIfExists(file) {
  try {
    await unlink(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function articleFiles(directory) {
  const files = [];
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (entry.name.startsWith('.') || ['draft', 'trash'].includes(entry.name.toLowerCase()))
      continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await articleFiles(file)));
    else if (entry.isFile() && /\.(md|html)$/.test(entry.name)) files.push(file);
  }
  return files;
}

export async function buildBlog(source, destination) {
  const posts = [];
  const slugs = new Set();
  for (const file of await articleFiles(source)) {
    const article = parseArticle(await readFile(file, 'utf8'), file);
    if (slugs.has(article.slug)) throw new Error('Slug duplicato: ' + article.slug);
    slugs.add(article.slug);
    if (!article.published) continue;
    const { published, body, ...meta } = article;
    const html = renderMarkdown(body);
    posts.push({ ...meta, ...readingStats(html), html });
  }
  posts.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.slug.localeCompare(b.slug));
  // Validazione completa prima di aggiornare gli artefatti. Pulisce SOLO i file
  // generati elencati dal precedente indice, mai i sorgenti editoriali.
  await mkdir(destination, { recursive: true });
  let previous = [];
  try {
    previous = JSON.parse(await readFile(path.join(destination, 'index.json'), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (const post of previous) {
    if (typeof post.slug !== 'string' || !/^[a-z0-9-]+$/.test(post.slug))
      throw new Error('Indice precedente non valido');
  }
  const contentDirectory = path.join(destination, 'content');
  await mkdir(contentDirectory, { recursive: true });
  const index = posts.map(({ html, ...meta }) => meta);
  for (const post of posts)
    await writeFile(
      path.join(contentDirectory, post.slug + '.html'),
      '<!-- GENERATO: scrivere gli articoli Markdown in content/blog/articles/. -->\n' + post.html,
    );
  await writeFile(path.join(destination, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  const current = new Set(posts.map((post) => post.slug));
  for (const post of previous) {
    // Gli HTML stanno in content/ per non oscurare la route SPA /blog/:slug.
    // Rimuove anche i vecchi artefatti .json/.html nella radice e gli articoli ritirati.
    await removeIfExists(path.join(destination, post.slug + '.json'));
    if (!current.has(post.slug)) {
      await removeIfExists(path.join(contentDirectory, post.slug + '.html'));
    }
  }
  for (const entry of await readdir(destination, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.html')) {
      await removeIfExists(path.join(destination, entry.name));
    }
  }
  return index;
}
