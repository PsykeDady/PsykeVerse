// Identità stabili del sito e dell'autore, condivise da build e test.
// Se cambia l'hosting aggiorna SITE_URL e rigenera con `npm run build`.
export const SITE_URL = 'https://psykeverse.pages.dev';

export const SITE_IDENTITY = Object.freeze({
  name: 'PsykeVerse',
  alternateName: 'A universe of questionable ideas',
  url: SITE_URL + '/',
});

export const AUTHOR_IDENTITY = Object.freeze({
  name: 'Davide Galati',
  alternateName: 'PsykeDady',
  jobTitle: 'Software Developer',
  description: 'Software developer, open source enthusiast and technical writer.',
  sameAs: Object.freeze(['https://github.com/PsykeDady', 'https://psykefolio.surge.sh','https://it.linkedin.com/in/davide-galati-15b5a5293', 'https://www.html.it/author/davide-galati/']),
  knowsAbout: Object.freeze(['Linux', 'Open Source', 'Software Development', 'Java', 'Bash']),
});

export const SITE_LANGUAGE_TAGS = Object.freeze({
  it_IT: 'it-IT',
  en_GB: 'en-GB',
});

export interface BlogPostingMetadata {
  slug: string;
  title: string;
  summary: string;
  date: string;
  language?: string;
  dateModified?: string;
  image?: string;
}

export type JsonLdObject = Record<string, unknown>;

export function normalizeSiteUrl(siteUrl = SITE_URL) {
  return String(siteUrl).replace(/\/+$/, '');
}

export function personId(siteUrl = SITE_URL) {
  return normalizeSiteUrl(siteUrl) + '/#person';
}

export function websiteId(siteUrl = SITE_URL) {
  return normalizeSiteUrl(siteUrl) + '/#website';
}

export const PERSON_ID = personId();
export const WEBSITE_ID = websiteId();

export function articleUrl(slug: string, siteUrl = SITE_URL) {
  return normalizeSiteUrl(siteUrl) + '/blog/' + slug;
}

export function absoluteSiteUrl(value: string, siteUrl = SITE_URL) {
  if (/^https?:\/\//i.test(value)) return value;
  return normalizeSiteUrl(siteUrl) + '/' + value.replace(/^\/+/, '');
}

export function buildPersonJsonLd(siteUrl = SITE_URL): JsonLdObject {
  return {
    '@type': 'Person',
    '@id': personId(siteUrl),
    name: AUTHOR_IDENTITY.name,
    alternateName: AUTHOR_IDENTITY.alternateName,
    jobTitle: AUTHOR_IDENTITY.jobTitle,
    description: AUTHOR_IDENTITY.description,
    sameAs: [...AUTHOR_IDENTITY.sameAs],
    knowsAbout: [...AUTHOR_IDENTITY.knowsAbout],
  };
}

export function buildWebSiteJsonLd(description: string, siteUrl = SITE_URL): JsonLdObject {
  return {
    '@type': 'WebSite',
    '@id': websiteId(siteUrl),
    name: SITE_IDENTITY.name,
    alternateName: SITE_IDENTITY.alternateName,
    url: normalizeSiteUrl(siteUrl) + '/',
    description,
    creator: { '@id': personId(siteUrl) },
  };
}

export function buildBlogPostingJsonLd(
  post: BlogPostingMetadata,
  siteUrl = SITE_URL,
): JsonLdObject {
  const url = articleUrl(post.slug, siteUrl);
  const language = post.language ?? 'it_IT';
  return {
    '@type': 'BlogPosting',
    '@id': url + '#article',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    ...(post.dateModified ? { dateModified: post.dateModified } : {}),
    inLanguage: SITE_LANGUAGE_TAGS[language as keyof typeof SITE_LANGUAGE_TAGS] ?? 'it-IT',
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: { '@id': personId(siteUrl) },
    isPartOf: { '@id': websiteId(siteUrl) },
    ...(post.image ? { image: absoluteSiteUrl(post.image, siteUrl) } : {}),
  };
}

export function buildHomeStructuredData(description: string, siteUrl = SITE_URL): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [buildPersonJsonLd(siteUrl), buildWebSiteJsonLd(description, siteUrl)],
  };
}

export function buildArticleStructuredData(
  post: BlogPostingMetadata,
  websiteDescription: string,
  siteUrl = SITE_URL,
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildPersonJsonLd(siteUrl),
      buildWebSiteJsonLd(websiteDescription, siteUrl),
      buildBlogPostingJsonLd(post, siteUrl),
    ],
  };
}

// Evita la chiusura anticipata del tag <script> e problemi con U+2028/U+2029.
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
