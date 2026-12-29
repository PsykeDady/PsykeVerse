import { access, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { blogLists, canonicalPath, isBlogList, listPath } from '../src/app/data/list-paths.ts';
import { isPostVisible } from '../src/app/data/publication.ts';
import {
  SITE_URL,
  articleUrl,
  buildArticleStructuredData,
  normalizeSiteUrl,
  serializeJsonLd,
} from '../src/app/data/structured-data.ts';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const CANONICAL = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/;
const canonicalLink = (url) => '<link rel="canonical" href="' + escapeHtml(url) + '" />';

// Le liste del blog dichiarano ai motori di ricerca le versioni in ogni lingua.
const alternateLinks = (route, base) =>
  isBlogList(route)
    ? blogLists()
        .map(
          ({ lang, path }) =>
            '<link rel="alternate" hreflang="' + lang + '" href="' + escapeHtml(base + path) + '" />',
        )
        .join('')
    : '';

function replaceRequired(source, pattern, replacement, label) {
  if (!pattern.test(source)) throw new Error('Shell senza ' + label);
  return source.replace(pattern, replacement);
}

// Completa la pagina prerenderizzata con metadati e JSON-LD specifici dell'articolo.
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
    () => '<title>' + escapeHtml(title) + '</title>',
    'title',
  );
  result = replaceRequired(
    result,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    () => '<meta name="description" content="' + escapeHtml(post.summary) + '" />',
    'meta description',
  );
  result = replaceRequired(
    result,
    CANONICAL,
    () => canonicalLink(url),
    'link canonical',
  );
  result = replaceRequired(
    result,
    /<script\b[^>]*\bid="structured-data"[^>]*>[\s\S]*?<\/script>/,
    () =>
      '<script type="application/ld+json" id="structured-data">' +
      structuredData +
      '</script>',
    'JSON-LD structured-data',
  );
  return result;
}

// Angular scrive percorso/index.html: Cloudflare Pages lo servirebbe con uno slash
// finale, diverso da canonical e sitemap. percorso.html conserva gli URL del sito.
export async function flattenPages(outputDirectory, routes, siteUrl = SITE_URL) {
  // I percorsi più profondi per primi, così le cartelle svuotate si possono rimuovere.
  const base = normalizeSiteUrl(siteUrl);
  const nested = routes
    .filter((route) => route !== '/')
    .sort((a, b) => b.split('/').length - a.split('/').length);
  for (const route of nested) {
    const directory = path.join(outputDirectory, route);
    const page = directory + '.html';
    await rename(path.join(directory, 'index.html'), page);
    if (!(await readdir(directory)).length) await rmdir(directory);
    const html = replaceRequired(
      await readFile(page, 'utf8'),
      CANONICAL,
      () => canonicalLink(base + canonicalPath(route)) + alternateLinks(route, base),
      'link canonical',
    );
    await writeFile(page, html);
  }

  // Shell senza contenuto: per i percorsi inesistenti il router mostra il suo 404.
  await rename(
    path.join(outputDirectory, 'index.csr.html'),
    path.join(outputDirectory, '404.html'),
  );
  return routes.length;
}

// Ogni URL della sitemap deve avere la propria pagina, altrimenti la build fallisce.
export async function checkSitemapPages(outputDirectory, siteUrl = SITE_URL) {
  const sitemap = await readFile(path.join(outputDirectory, 'sitemap.xml'), 'utf8');
  const base = normalizeSiteUrl(siteUrl);
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const route = url.slice(base.length);
    const page = route === '/' ? 'index.html' : route + '.html';
    await access(path.join(outputDirectory, page)).catch(() => {
      throw new Error('Route senza pagina prerenderizzata: ' + route);
    });
  }
}

// L'editor locale e i testi non pubblicati non devono mai arrivare nel sito.
export async function checkNoEditor(outputDirectory) {
  const files = await readdir(outputDirectory, { recursive: true });
  for (const file of files) {
    const name = file.split(path.sep).join('/');
    const found =
      /(^|\/)\.?blog-editor(\/|$)/.test(name) ||
      /^blog\/editor(\.html|\/|$)/.test(name) ||
      (name.endsWith('.js') &&
        /blog-editor|blog\/editor/.test(await readFile(path.join(outputDirectory, file), 'utf8')));
    if (found) throw new Error('Editor locale presente nella build: ' + name);
  }
}

export async function prerenderArticles(
  outputDirectory = fileURLToPath(new URL('../dist/psykeverse/browser/', import.meta.url)),
  siteUrl = SITE_URL,
) {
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
  const generated = new Set([path.basename(listPath('blog')) + '.html']);
  let articles = 0;
  for (const post of posts) {
    // La pagina di un articolo programmato resta un avviso, senza titolo né riassunto.
    if (!isPostVisible(post)) {
      generated.add(post.slug + '.html');
      continue;
    }
    const language = post.language ?? 'it_IT';
    const catalog = catalogs[language] ?? catalogs.it_IT;
    const websiteDescription =
      catalog['meta.description'] ?? catalogs.it_IT['meta.description'];
    const titleTemplate = catalog['meta.title'] ?? catalogs.it_IT['meta.title'];
    const page = path.join(blogDirectory, post.slug + '.html');
    const html = renderArticleShell(await readFile(page, 'utf8'), post, {
      titleTemplate,
      websiteDescription,
      siteUrl,
    });
    await writeFile(page, html);
    generated.add(post.slug + '.html');
    articles++;
  }

  for (const entry of await readdir(blogDirectory, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.html') && !generated.has(entry.name))
      await unlink(path.join(blogDirectory, entry.name));
  }
  return articles;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = new URL('../dist/psykeverse/', import.meta.url);
  const output = fileURLToPath(new URL('browser/', dist));
  const { routes } = JSON.parse(await readFile(new URL('prerendered-routes.json', dist), 'utf8'));
  const pages = await flattenPages(output, Object.keys(routes));
  const articles = await prerenderArticles(output);
  await checkSitemapPages(output);
  await checkNoEditor(output);
  console.log('Prerendering: ' + pages + ' pagine, di cui ' + articles + ' articoli con JSON-LD');
}
