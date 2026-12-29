import {
  MONOGRAM_P,
  MONOGRAM_SLASH,
  MONOGRAM_V,
  MONOGRAM_VIEWBOX,
} from '../src/app/brand/monogram.ts';
import { validateCatalogs } from '../src/app/i18n/catalog-loader.ts';
import { translate } from '../src/app/i18n/translate.ts';
import { SECTIONS } from '../src/app/data/sections.ts';
import { parseHobbies } from '../src/app/data/hobbies.ts';
import {
  SITE_URL,
  buildHomeStructuredData,
  serializeJsonLd,
} from '../src/app/data/structured-data.ts';
import { readFile, writeFile } from 'node:fs/promises';
import { buildBlog } from './blog.mjs';
import { buildEditor } from './editor.mjs';
import { buildThirdParty } from './third-party.mjs';
import { buildRobots, buildSitemap } from './seo.mjs';
import { fileURLToPath } from 'node:url';
const [it, en] = await Promise.all(
  ['it_IT', 'en_GB'].map(async (locale) =>
    JSON.parse(
      await readFile(new URL('../public/i18n/' + locale + '.json', import.meta.url), 'utf8'),
    ),
  ),
);
const catalogs = validateCatalogs(it, en, []);
await writeFile(
  new URL('../src/app/i18n/translation-keys.ts', import.meta.url),
  '// GENERATO da public/i18n/it_IT.json durante start/build. Non contiene testi.\nexport const TRANSLATION_KEYS = ' +
    JSON.stringify(Object.keys(it), null, 2) +
    ' as const;\nexport type TranslationKey = typeof TRANSLATION_KEYS[number];\n',
);

// Solo npm start: prima del blog, così un articolo incompleto si vede comunque nell'editor.
if (process.argv.includes('--editor')) {
  const all = await buildEditor(
    fileURLToPath(new URL('../content/blog/', import.meta.url)),
    fileURLToPath(new URL('../.blog-editor/', import.meta.url)),
  );
  for (const { file, error } of all) if (error) console.warn('Editor: ' + file + ': ' + error);
  console.log('Editor: ' + all.length + ' articoli in /blog/editor');
}

const posts = await buildBlog(
  fileURLToPath(new URL('../content/blog/articles/', import.meta.url)),
  fileURLToPath(new URL('../public/blog/', import.meta.url)),
);
console.log('Blog: ' + posts.length + ' articoli pubblicati');

await buildThirdParty(
  fileURLToPath(new URL('../', import.meta.url)),
  fileURLToPath(new URL('../public/legal/', import.meta.url)),
);

// Sitemap e robots seguono lo stesso indice: ogni articolo pubblicato viene aggiunto da solo.
const hobbyConfig = JSON.parse(
  await readFile(new URL('../public/data/hobbies.json', import.meta.url), 'utf8'),
);
const hobbies = parseHobbies(hobbyConfig);
await writeFile(
  new URL('../public/sitemap.xml', import.meta.url),
  buildSitemap({ sections: SECTIONS, hobbies, posts }),
);
await writeFile(new URL('../public/robots.txt', import.meta.url), buildRobots());

// Metadata e fallback senza JavaScript condividono il catalogo UI.
const escapeHtml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
const shell = await readFile(new URL('../src/index.template.html', import.meta.url), 'utf8');
const homeStructuredData = serializeJsonLd(
  buildHomeStructuredData(translate(catalogs.it_IT, 'meta.description')),
);
const index = shell
  .replace(/\[\[(it_IT|en_GB):([a-zA-Z0-9.-]+)\]\]/g, (_, language, key) =>
    escapeHtml(
      translate(catalogs[language], key, { title: translate(catalogs[language], 'meta.home') }),
    ),
  )
  .replace('[[site.url]]', () => escapeHtml(SITE_URL + '/'))
  .replace('[[structured-data]]', () => homeStructuredData);
await writeFile(new URL('../src/index.html', import.meta.url), index);

// Asset standalone e favicon dalla stessa geometria dei componenti Angular.
const monogram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MONOGRAM_VIEWBOX}" role="img" aria-label="P/v"><style>.p{fill:#15151b}@media(prefers-color-scheme:dark){.p{fill:#eceff4}}</style><path class="p" d="${MONOGRAM_P}" fill-rule="evenodd"/><g fill="#a000f5"><path d="${MONOGRAM_SLASH}"/><path d="${MONOGRAM_V}"/></g></svg>\n`;
await writeFile(new URL('../public/monogram.svg', import.meta.url), monogram);
await writeFile(new URL('../public/favicon.svg', import.meta.url), monogram);
