import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  SITE_URL,
  articleUrl,
  buildArticleStructuredData,
  serializeJsonLd,
} from '../src/app/data/structured-data.ts';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function replaceRequired(source, pattern, replacement, label) {
  if (!pattern.test(source)) throw new Error('Shell senza ' + label);
  return source.replace(pattern, replacement);
}

// Genera una copia della shell con metadati e JSON-LD specifici dell'articolo.
// Cloudflare Pages serve /blog/{slug} da blog/{slug}.html senza cambiare routing.
export function renderArticleShell(
  shell,
  post,
  { titleTemplate, websiteDescription, siteUrl = SITE_URL } = {},
) {
  if (!post || typeof post.slug !== 'string' || !/^[a-z0-9-]+$/.test(post.slug))
    throw new Error('Articolo senza slug valido per il prerendering');
  if (typeof post.title !== 'string' || typeof post.summary !== 'string')
    throw new Error('Metadati mancanti per ' + post.slug);
  if (typeof websiteDescription !== 'string' || !websiteDescription.trim())
    throw new Error('Descrizione SEO del sito mancante');
  const title = (titleTemplate ?? '{title}').replace('{title}', () => post.title);
  const url = articleUrl(post.slug, siteUrl);
  const structuredData = serializeJsonLd(
    buildArticleStructuredData(post, websiteDescription, siteUrl),
  );

  let result = replaceRequired(
    shell,
    /<title>[\s\S]*?<\/title>/,
    '<title>' + escapeHtml(title) + '</title>',
    'title',
  );
  result = replaceRequired(
    result,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    '<meta name="description" content="' + escapeHtml(post.summary) + '" />',
    'meta description',
  );
  result = replaceRequired(
    result,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    '<link rel="canonical" href="' + escapeHtml(url) + '" />',
    'link canonical',
  );
  result = replaceRequired(
    result,
    /<script\b[^>]*\bid="structured-data"[^>]*>[\s\S]*?<\/script>/,
    '<script type="application/ld+json" id="structured-data">' +
      structuredData +
      '</script>',
    'JSON-LD structured-data',
  );
  return result;
}

export async function prerenderArticles(
  outputDirectory = fileURLToPath(new URL('../dist/psykeverse/browser/', import.meta.url)),
  siteUrl = SITE_URL,
) {
  const shell = await readFile(path.join(outputDirectory, 'index.html'), 'utf8');
  const catalogs = {};
  for (const language of ['it_IT', 'en_GB']) {
    catalogs[language] = JSON.parse(
      await readFile(path.join(outputDirectory, 'i18n', language + '.json'), 'utf8'),
    );
  }
  const posts = JSON.parse(
    await readFile(path.join(outputDirectory, 'blog', 'index.json'), 'utf8'),
  );
  if (!Array.isArray(posts)) throw new Error('Indice blog non valido per il prerendering');

  const blogDirectory = path.join(outputDirectory, 'blog');
  await mkdir(blogDirectory, { recursive: true });
  const generated = new Set();
  for (const post of posts) {
    const language = post.language ?? 'it_IT';
    const catalog = catalogs[language] ?? catalogs.it_IT;
    const websiteDescription =
      catalog['meta.description'] ?? catalogs.it_IT['meta.description'];
    const titleTemplate = catalog['meta.title'] ?? catalogs.it_IT['meta.title'];
    const html = renderArticleShell(shell, post, {
      titleTemplate,
      websiteDescription,
      siteUrl,
    });
    await writeFile(path.join(blogDirectory, post.slug + '.html'), html);
    generated.add(post.slug + '.html');
  }

  for (const entry of await readdir(blogDirectory, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.html') && !generated.has(entry.name))
      await unlink(path.join(blogDirectory, entry.name));
  }
  return posts.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = await prerenderArticles();
  console.log('JSON-LD: ' + count + ' shell articoli generate');
}
