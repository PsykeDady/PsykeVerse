// Dominio pubblico usato da robots.txt e sitemap.xml.
// Se cambia l'hosting aggiorna qui e rigenera con npm run content oppure npm run build.
export const SITE_URL = 'https://psykeverse.pages.dev';

const escapeXml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const baseUrl = (siteUrl) => String(siteUrl).replace(/\/+$/, '');

export function buildRobots(siteUrl = SITE_URL) {
  const base = baseUrl(siteUrl);
  return ['User-agent: *', 'Allow: /', '', 'Sitemap: ' + base + '/sitemap.xml', ''].join('\n');
}

// La navigazione è hash-based: le pagine interne vivono nel frammento (#/percorso).
// Le sezioni esterne (portfolio, linuxhub) restano fuori dalla sitemap del sito.
export function sitemapEntries({ sections = [], hobbies = [], posts = [] } = {}, siteUrl = SITE_URL) {
  const base = baseUrl(siteUrl);
  const entries = [{ loc: base + '/' }];

  for (const section of sections) {
    if (!section.path || section.url) continue;
    entries.push({ loc: base + '/#' + section.path });
  }

  for (const hobby of hobbies) {
    if (!Array.isArray(hobby.items)) continue;
    entries.push({ loc: base + '/#/hobby/' + hobby.id });
  }

  for (const post of posts) {
    entries.push({
      loc: base + '/#/blog/' + post.slug,
      ...(post.date ? { lastmod: post.date } : {}),
    });
  }

  return entries;
}

export function buildSitemap(options = {}, siteUrl = SITE_URL) {
  const entries = sitemapEntries(options, siteUrl);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const entry of entries) {
    lines.push('  <url>');
    lines.push('    <loc>' + escapeXml(entry.loc) + '</loc>');
    if (entry.lastmod) lines.push('    <lastmod>' + escapeXml(entry.lastmod) + '</lastmod>');
    lines.push('  </url>');
  }

  lines.push('</urlset>', '');
  return lines.join('\n');
}
