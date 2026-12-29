import { SECTIONS } from '../src/app/data/sections.ts';
import { parseHobbies } from '../src/app/data/hobbies.ts';
import { validateCatalogs } from '../src/app/i18n/catalog-loader.ts';
import { readFile, readdir, access } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const TRANSLATIONS = validateCatalogs(
  JSON.parse(await read('public/i18n/it_IT.json')),
  JSON.parse(await read('public/i18n/en_GB.json')),
);
for (const file of ['package.json', 'angular.json', 'tsconfig.json', 'tsconfig.app.json'])
  JSON.parse(await read(file));
const projects = JSON.parse(await read('public/data/projects.json'));
assert.match(projects.baseUrl, /^https:\/\/github\.com\/[a-zA-Z0-9-]+\/?$/);
assert.ok(Array.isArray(projects.names));
assert.equal(new Set(projects.names).size, projects.names.length, 'Nomi repository duplicati');
for (const name of projects.names) assert.match(name, /^[a-zA-Z0-9_.-]+$/);
// Le descrizioni possono mancare per nuovi nomi: in quel caso la UI usa il fallback.
for (const name of projects.names) {
  const key = 'projects.description.' + name;
  for (const language of ['it_IT', 'en_GB'])
    if (key in TRANSLATIONS[language]) assert.ok(TRANSLATIONS[language][key].trim());
}
const sources = await read('src/app/data/sources.ts');
assert.ok(sources.includes('https://raw.githubusercontent.com/PsykeDady'));
for (const f of ['techPills.json', 'otherPills.json', 'battute.json', 'funnyLaws.json']) {
  assert.ok(sources.includes(f), 'Manca la sorgente remota ' + f);
  await assert.rejects(
    access(new URL('public/data/' + f, root)),
    'I JSON remoti non devono essere copiati',
  );
}
const iconNames = new Set([
  'dashboard',
  'arrows-shuffle',
  'list',
  'brand-github',
  'chevron-down',
  'search',
  ...SECTIONS.map((section) => section.icon),
]);
for (const { titleKey, descriptionKey, categoryKey } of SECTIONS) {
  for (const key of [titleKey, descriptionKey, categoryKey]) {
    for (const language of ['it_IT', 'en_GB']) {
      assert.equal(
        typeof TRANSLATIONS[language][key],
        'string',
        `Traduzione mancante ${language}:${key}`,
      );
    }
  }
}
const hobbies = parseHobbies(JSON.parse(await read('public/data/hobbies.json')));
for (const hobby of hobbies) {
  iconNames.add(hobby.icon);
  for (const item of hobby.items ?? []) if (item.icon) iconNames.add(item.icon);
}
iconNames.add('arrow-right');
iconNames.add('coffee');
for (const icon of [
  'book',
  'arrow-left',
  'minus',
  'plus',
  'chevron-left',
  'chevron-right',
  'menu-2',
  'pencil',
  'trash',
  'x',
  'clock',
])
  iconNames.add(icon);
const iconCss = await read('node_modules/@tabler/icons-webfont/dist/tabler-icons.css');
for (const icon of iconNames) {
  assert.match(icon, /^[a-z0-9-]+$/);
  assert.ok(
    iconCss.includes('.ti-' + icon + ':before') || iconCss.includes('.ti-' + icon + '::before'),
    'Icona Tabler inesistente: ' + icon,
  );
}
const css = await read('public/themes/themes.css');
const service = await read('src/app/theme.service.ts');
const init = await read('public/theme-init.js');
const ids = [...service.matchAll(/\{\s*id\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
assert.ok(ids.length >= 8);
for (const id of ids) {
  assert.ok(css.includes(id + '.css'), 'Tema non importato ' + id);
  for (const language of ['it_IT', 'en_GB'])
    assert.ok(TRANSLATIONS[language]['theme.' + id], 'Traduzione tema mancante ' + id);
  assert.ok(init.includes("'" + id + "'"), 'Tema assente dal bootstrap ' + id);
  const theme = await read('public/themes/' + id + '.css');
  assert.ok(theme.includes('[data-theme="' + id + '"]'));
  for (const token of [
    'bg',
    'surface',
    'surface-hover',
    'border',
    'text',
    'muted',
    'accent',
    'purple',
    'yellow',
    'green',
    'orange',
    'inset',
  ])
    assert.ok(theme.includes('--' + token + ':'), 'Manca token ' + token + ' in ' + id);
}
const blog = JSON.parse(await read('public/blog/index.json'));

assert.equal(new Set(blog.map((p) => p.slug)).size, blog.length);
for (const p of blog) {
  assert.match(p.slug, /^[a-z0-9-]+$/);
  assert.ok(await read('public/blog/content/' + p.slug + '.html'));
  assert.ok(!Number.isNaN(Date.parse(p.date)));
  assert.ok(['it_IT', 'en_GB'].includes(p.language));
  if (p.dateModified !== undefined)
    assert.ok(!Number.isNaN(Date.parse(p.dateModified)), 'dateModified non valida: ' + p.slug);
  if (p.image !== undefined)
    assert.ok(typeof p.image === 'string' && p.image.trim(), 'image non valida: ' + p.slug);
}
console.log(
  `OK: ${projects.names.length} progetti, ${ids.length} temi, ${blog.length} articoli, ${iconNames.size} icone Tabler; sorgenti remote senza copie locali.`,
);
