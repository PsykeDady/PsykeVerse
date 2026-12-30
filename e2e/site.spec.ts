import { listPath } from '../src/app/data/list-paths';
import { test, expect } from '@playwright/test';
import { SECTIONS, getSection } from '../src/app/data/sections';
import { readFileSync } from 'node:fs';
const TRANSLATIONS = {
  it: JSON.parse(readFileSync(new URL('../public/i18n/it_IT.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../public/i18n/en_GB.json', import.meta.url), 'utf8')),
};
const raw = 'https://raw.githubusercontent.com/PsykeDady/';
const fixtures: Record<string, unknown> = {
  'techPills.json': {
    techPills: Array.from({ length: 25 }, (_, i) => ({
      text: `Pillola ${i} su ${i === 0 ? 'Angular' : 'Linux'}`,
      tags: [i === 0 ? 'angular' : 'linux'],
    })),
  },
  'otherPills.json': { facts: [{ text: 'Una curiosità sul mare', tags: ['mare'] }] },
  'battute.json': { jokes: ['Una risata di prova'], itProverbs: ['Mai fare deploy il venerdì'] },
  'funnyLaws.json': {
    foodLaws: [
      {
        title: 'La legge della pasta',
        short: 'La pasta non basta',
        description: 'Un corollario di prova',
        tag: ['pasta'],
        latexFormula: 'P < F',
      },
    ],
  },
};
test.beforeEach(async ({ page }) => {
  await page.route(raw + '**', (route) =>
    route.fulfill({ json: fixtures[route.request().url().split('/').pop()!] ?? {} }),
  );
});
test('dashboard, ricerca, tag, paginazione e cambio raccolta', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.dashboard-card')).toHaveCount(SECTIONS.length);
  await page
    .getByRole('link', { name: TRANSLATIONS.it[getSection('tech').titleKey], exact: true })
    .click();
  await expect(page.locator('.entry')).toHaveCount(20);
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.next'] }).click();
  await expect(page.locator('.entry')).toHaveCount(5);
  await page.getByRole('searchbox').fill('Angular');
  await expect(page.locator('.entry')).toHaveCount(1);
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.reset'] }).click();
  await page
    .getByRole('combobox', { name: TRANSLATIONS.it['collection.tagLabel'] })
    .selectOption('angular');
  await expect(page.locator('.entry')).toHaveCount(1);
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.surprise'] }).click();
  await expect(page.locator('.surprise')).toContainText('Angular');
  await page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] }).click();
  await page
    .getByRole('navigation', { name: TRANSLATIONS.it['nav.label'] })
    .getByRole('link', { name: TRANSLATIONS.it[getSection('proverbi').titleKey] })
    .click();
  await page
    .locator('.mode-choice')
    .filter({ hasText: TRANSLATIONS.it['collection.list'] })
    .click();
  await expect(page.locator('.entry')).toContainText('Mai fare deploy');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('errore remoto e riprova', async ({ page }) => {
  let calls = 0;
  await page.route(raw + '**/battute.json', (route) =>
    ++calls === 1
      ? route.fulfill({ status: 503, body: 'Unavailable' })
      : route.fulfill({ json: fixtures['battute.json'] }),
  );
  await page.goto('/raccolte/battute?mode=list');
  await expect(page.getByRole('alert')).toContainText(TRANSLATIONS.it['collection.error']);
  await page.getByRole('button', { name: TRANSLATIONS.it['common.retry'] }).click();
  await expect(page.locator('.entry')).toContainText('Una risata di prova');
});
test('temi automatici, tutte le palette, persistenza e menu accessibile', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'polar-night');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'solarized');
  await page.goto('/blog');
  await page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] }).click();
  for (const theme of [
    'snow-storm',
    'simple-light',
    'high-contrast',
    'dracula',
    'simple-dark',
    'high-darkstrast',
    'polar-night',
    'solarized',
  ]) {
    await page.getByLabel(TRANSLATIONS.it['theme.select']).selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
  await page.getByLabel(TRANSLATIONS.it['theme.select']).selectOption('dracula');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dracula');
  await page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] }).click();
  await page.getByRole('button', { name: TRANSLATIONS.it['theme.useSystem'] }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'solarized');
  await page.getByRole('switch', { name: TRANSLATIONS.it['theme.darkSwitch'] }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'polar-night');
});
test('blog, progetti, Food Laws e nessuno scroll orizzontale', async ({ page }) => {
  await page.goto('/blog');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    TRANSLATIONS.it[getSection('blog').titleKey],
  );
  await expect(page).toHaveTitle(TRANSLATIONS.it[getSection('blog').titleKey] + ' · PsykeVerse');
  await page.goto('/blog/hello-world');
  await expect(page.locator('.prose')).toContainText('Ciao, universo!');
  await expect(page.locator('.prose strong').filter({ hasText: 'CIAO' })).toHaveText('CIAO');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('.prose .hljs-keyword')).toContainText('const');
  await expect(page.locator('.article-heading time')).toHaveAttribute(
    'datetime',
    '2026-12-11T09:00:00+01:00',
  );
  await expect(page.locator('.prose details')).toHaveCount(1);
  await expect(page).toHaveTitle('Hello world · PsykeVerse');
  await page.goto('/github?mode=list');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    TRANSLATIONS.it[getSection('github').titleKey],
  );
  await expect(page).toHaveTitle(TRANSLATIONS.it[getSection('github').titleKey] + ' · PsykeVerse');
  await expect(page.locator('.project-card')).toHaveCount(12);
  await expect(
    page.locator('.project-card').filter({ hasText: 'NHexCafe' }).getByRole('link'),
  ).toHaveAttribute('href', 'https://github.com/PsykeDady/NHexCafe');
  await page.goto('/raccolte/food?mode=list');
  await expect(page.locator('.entry h2')).toHaveText('La legge della pasta');
  await page.getByText(TRANSLATIONS.it['collection.formula']).click();
  await expect(page.locator('.entry .katex-mathml math')).toHaveCount(1);
  await expect(page.locator('.entry annotation')).toHaveText('P < F');
  for (const url of ['/', '/github', '/blog', '/raccolte/food']) {
    await page.goto(url);
    await page.locator('h1').waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});

test('home senza hamburger, tema dedicato e scelta prima del fetch', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith(raw)) requests.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] })).toHaveCount(0);
  const languageBox = await page.locator('.language-button').boundingBox();
  const themeBox = await page.locator('.home-theme summary').boundingBox();
  expect(languageBox).not.toBeNull();
  expect(themeBox).not.toBeNull();
  expect(Math.abs(languageBox!.y - themeBox!.y)).toBeLessThanOrEqual(1);
  await page.locator('.home-theme summary').click();
  await expect(page.locator('.home-theme')).toHaveJSProperty('open', true);
  await page.locator('h1').click();
  await expect(page.locator('.home-theme')).toHaveJSProperty('open', false);
  await page.locator('.home-theme summary').click();
  await expect(page.locator('.home-theme')).toHaveJSProperty('open', true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.home-theme')).toHaveJSProperty('open', false);
  await page.locator('.home-theme summary').click();
  await page
    .locator('.home-theme-panel')
    .getByLabel(TRANSLATIONS.it['theme.select'])
    .selectOption('dracula');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dracula');
  await page.goto('/raccolte/tech');
  await expect(
    page.getByRole('heading', { name: TRANSLATIONS.it['collection.chooseTitle'] }),
  ).toBeVisible();
  expect(requests).toHaveLength(0);
  await page
    .locator('.mode-choice')
    .filter({ hasText: TRANSLATIONS.it['collection.random'] })
    .click();
  await expect(page.locator('.random-entry')).toHaveCount(1);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  const first = await page.locator('.random-entry .entry-text').textContent();
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.another'] }).click();
  await expect(page.locator('.random-entry .entry-text')).not.toHaveText(first!);
  await expect(page.locator('.reading-modes')).toHaveCount(0);
  await page.evaluate(() => {
    history.pushState(null, '', '/raccolte/tech?mode=list');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('.entry')).toHaveCount(20);
  await page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] }).click();
  await expect(
    page.getByRole('heading', { name: TRANSLATIONS.it['nav.title'] + '.' }),
  ).toBeVisible();
  const icons = [...new Set(['dashboard', ...SECTIONS.map((section) => section.icon)])];
  for (const icon of icons)
    await expect(page.locator('.drawer nav .ti-' + icon).first()).toBeVisible();
  await page
    .getByRole('navigation', { name: TRANSLATIONS.it['nav.label'] })
    .getByRole('link', { name: TRANSLATIONS.it['nav.dashboard'] })
    .click();
  await expect(page.getByRole('button', { name: TRANSLATIONS.it['nav.open'] })).toHaveCount(0);
});

test('IT/EN: UI e titoli reattivi, persistenza e dati conservati', async ({ page }) => {
  let calls = 0;
  page.on('request', (request) => {
    if (request.url().startsWith(raw)) calls++;
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it-IT');
  await page.getByRole('button', { name: TRANSLATIONS.it['language.switch'] }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await expect(
    page.locator('.dashboard-card h3').filter({ hasText: TRANSLATIONS.en['section.others.title'] }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: TRANSLATIONS.en['section.proverbi.title'], exact: true })
    .click();
  await expect(page.locator('.entry')).toContainText('Mai fare deploy');
  await expect(page).toHaveTitle(TRANSLATIONS.en['section.proverbi.title'] + ' · PsykeVerse');
  const count = calls;
  const url = page.url();
  await page.getByRole('button', { name: TRANSLATIONS.en['language.switch'] }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    TRANSLATIONS.it['section.proverbi.title'],
  );
  await expect(page).toHaveTitle(TRANSLATIONS.it['section.proverbi.title'] + ' · PsykeVerse');
  expect(page.url()).toBe(url);
  expect(calls).toBe(count);
  await page.getByRole('button', { name: TRANSLATIONS.it['language.switch'] }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await expect(
    page.getByRole('searchbox', { name: TRANSLATIONS.en['collection.searchLabel'] }),
  ).toBeVisible();
  await page.goto('/blog');
  await expect(page).toHaveTitle(TRANSLATIONS.en['section.blog.title'] + ' · PsykeVerse');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    TRANSLATIONS.en['section.blog.title'],
  );
});

test('traduzioni via fetch: errore iniziale, riprova e valori realmente letti dai JSON', async ({
  page,
}) => {
  let fail = true;
  await page.route('**/i18n/en_GB.json', (route) =>
    fail
      ? route.fulfill({ status: 503, body: 'Unavailable' })
      : route.fulfill({ json: { ...TRANSLATIONS.en, 'section.blog.title': 'A title from JSON' } }),
  );
  await page.goto('/');
  await expect(page.locator('#translation-error')).toBeVisible();
  await expect(page.locator('#translation-error')).toContainText(TRANSLATIONS.it['i18n.loadError']);
  await expect(page.locator('.dashboard-card')).toHaveCount(0);
  fail = false;
  await page.locator('#translation-retry').click();
  await expect(page.locator('.dashboard-card')).toHaveCount(SECTIONS.length);
  await page.getByRole('button', { name: TRANSLATIONS.it['language.switch'] }).click();
  await expect(
    page.locator('.dashboard-card h3').filter({ hasText: 'A title from JSON' }),
  ).toBeVisible();
});

test('progetti: scelta prima della fetch, descrizioni al click e random senza ripetizioni', async ({
  page,
}) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/data/projects.json')) requests++;
  });
  await page.goto('/github');
  await expect(page.locator('.mode-choice')).toHaveCount(2);
  expect(requests).toBe(0);
  await page
    .locator('.mode-choice')
    .filter({ hasText: TRANSLATIONS.it['collection.list'] })
    .click();
  await expect(page.locator('.project-card')).toHaveCount(12);
  const project = page.locator('.project-card').filter({ hasText: 'NHexCafe' });
  await expect(project.locator('.project-description')).toBeHidden();
  await project.click({ position: { x: 8, y: 8 } });
  await expect(project.locator('.project-description')).toHaveText(
    TRANSLATIONS.it['projects.description.NHexCafe'],
  );
  const second = page.locator('.project-card').filter({ hasText: 'Battute.json' });
  await second.click({ position: { x: 8, y: 8 } });
  await expect(second.locator('.project-description')).toBeVisible();
  await expect(project.locator('.project-description')).toBeHidden();
  await expect(second.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await expect(second.locator('.project-bottom .ti-brand-github')).toBeVisible();
  await second.getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(second.locator('.project-description')).toBeHidden();
  await page.getByRole('searchbox').fill('SongRec');
  await expect(page.locator('.project-card')).toHaveCount(1);
  await expect(page.locator('.project-name')).toHaveText('Bautoven');
  await expect(page.locator('.reading-modes')).toHaveCount(0);
  await page.evaluate(() => {
    history.pushState(null, '', '/github?mode=random');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('.project-card')).toHaveCount(1);
  const first = await page.locator('.project-name').textContent();
  await page.getByRole('button', { name: TRANSLATIONS.it['projects.another'] }).click();
  await expect(page.locator('.project-name')).not.toHaveText(first!);
  expect(requests).toBe(1);
});

test('home: card apre la lista e mantiene solo il collegamento Random', async ({ page }) => {
  await page.goto('/');
  for (const section of SECTIONS.filter((section) => section.chooseMode)) {
    const card = page
      .locator('.dashboard-card')
      .filter({ has: page.locator('#' + section.id + '-title') });
    await expect(card.locator('.card-main-link')).toHaveAttribute(
      'href',
      listPath(section.id) ?? section.path + '?mode=list',
    );
    await expect(card.locator('.mode-actions a')).toHaveCount(1);
    await expect(card.locator('.mode-actions a')).toHaveAttribute(
      'href',
      new RegExp(section.path + '\\?mode=random$'),
    );
  }
  await page
    .locator('.dashboard-card')
    .filter({ has: page.locator('#github-title') })
    .getByRole('link', { name: TRANSLATIONS.it['section.github.title'], exact: true })
    .click();
  await expect(page.locator('.project-card')).toHaveCount(12);
});

test('blog: scelta prima della fetch, random completo e casi zero/uno/più articoli', async ({
  page,
}) => {
  let count = 0;
  let rows: Array<{ slug: string; title: string; summary: string; date: string }> = [];
  await page.route('**/blog/index.json', (route) => {
    count++;
    return route.fulfill({ json: rows });
  });
  await page.route('**/blog/content/*.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Corpo completo di prova</p>' }),
  );
  await page.goto('/blog');
  await expect(page.locator('.mode-choice')).toHaveCount(2);
  expect(count).toBe(0);
  await page
    .locator('.mode-choice')
    .filter({ hasText: TRANSLATIONS.it['collection.random'] })
    .click();
  await expect(page.locator('.empty-state')).toHaveText(TRANSLATIONS.it['blog.empty']);
  rows = [
    {
      slug: 'primo',
      title: 'Primo articolo',
      summary: 'Una lettura',
      date: '2026-01-01T10:00:00+01:00',
    },
  ];
  await page.reload();
  await expect(page.locator('.prose')).toHaveText('Corpo completo di prova');
  await expect(page.getByRole('button', { name: TRANSLATIONS.it['blog.another'] })).toBeDisabled();
  await expect(page.locator('.blog-permalink')).toHaveAttribute('href', /\/blog\/primo$/);
  rows.push({
    slug: 'secondo',
    title: 'Secondo articolo',
    summary: 'Un altro pensiero',
    date: '2026-01-02T10:00:00+01:00',
  });
  await page.reload();
  await expect(page.getByRole('button', { name: TRANSLATIONS.it['blog.another'] })).toBeEnabled();
  const first = await page.locator('.article-heading h1').textContent();
  await page.getByRole('button', { name: TRANSLATIONS.it['blog.another'] }).click();
  await expect(page.locator('.article-heading h1')).not.toHaveText(first!);
  await expect(page.locator('.prose')).toHaveText('Corpo completo di prova');
  await expect(page.locator('.reading-modes')).toHaveCount(0);
  await page.getByRole('link', { name: TRANSLATIONS.it['blog.all'] }).click();
  await expect(page.locator('.blog-card')).toHaveCount(2);
});

test('blog: modalità lettura a pagine, temi, pagine naturali, dimensione testo e concentrazione', async ({
  page,
}) => {
  const rows = [
    {
      slug: 'lungo',
      title: 'Articolo lungo',
      summary: 'Una prova di lettura',
      language: 'it_IT',
      date: '2026-01-01T10:00:00+01:00',
    },
  ];
  const sections =
    '<p>parola a minuscola <code>codice_inline</code> ' +
    '<span class="katex">formula</span></p>' +
    '<p><strong>forte</strong> <em>corsivo</em> <u>sottolineato</u> ' +
    '<s>barrato</s> <del>cancellato</del> <a href="#link">collegamento</a></p>' +
    '<pre><code>blocco di codice</code></pre>' +
    Array.from(
      { length: 40 },
      (_, index) => `<h2>Sezione ${index + 1}</h2><p>${'Parola '.repeat(80)}</p>`,
    ).join('');
  await page.route('**/blog/index.json', (route) => route.fulfill({ json: rows }));
  await page.route('**/blog/content/lungo.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: sections }),
  );
  await page.goto('/blog/lungo');
  const open = page.getByRole('button', { name: TRANSLATIONS.it['blog.readingMode'] });
  await expect(open.locator('.ti-book')).toHaveCount(1);
  await open.click();
  const reader = page.getByRole('dialog', { name: TRANSLATIONS.it['reader.title'] });
  await expect(reader).toBeVisible();
  await expect(reader).toHaveAttribute('data-appearance', 'theme');
  await expect(reader.locator('.reader-content')).toContainText('Sezione 40');
  await expect(reader.locator('.reader-document-header h1')).toHaveText('Articolo lungo');
  const status = reader.locator('.reader-page-status');
  const previous = reader.getByRole('button', { name: TRANSLATIONS.it['reader.previous'] });
  const next = reader.getByRole('button', { name: TRANSLATIONS.it['reader.next'] });
  await expect(status).toContainText('Pagina 1 di');
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await expect(reader.locator('.reader-viewport')).toHaveCSS('overflow', 'hidden');
  await next.click();
  await expect(status).toContainText('Pagina 2 di');
  const viewportBox = await reader.locator('.reader-viewport').boundingBox();
  const flowBox = await reader.locator('.reader-flow').boundingBox();
  expect(viewportBox).not.toBeNull();
  expect(flowBox).not.toBeNull();
  expect(Math.abs(flowBox!.x - (viewportBox!.x - viewportBox!.width))).toBeLessThanOrEqual(1);
  await expect(previous).toBeEnabled();
  await previous.click();
  await expect(status).toContainText('Pagina 1 di');
  await page.keyboard.press('ArrowRight');
  await expect(status).toContainText('Pagina 2 di');
  const fontValue = reader.locator('.reader-font-value');
  await expect(fontValue).toHaveText('100%');
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.increaseFont'] }).click();
  await expect(fontValue).toHaveText('108%');
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.decreaseFont'] }).click();
  await expect(fontValue).toHaveText('100%');
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.natural'] }).click();
  await expect(reader).toHaveAttribute('data-appearance', 'natural');
  await expect(reader.locator('.reader-frame')).toHaveCSS('background-color', 'rgb(244, 239, 226)');
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.theme'] }).click();
  await expect(reader).toHaveAttribute('data-appearance', 'theme');
  const focusGroup = reader.getByRole('group', { name: TRANSLATIONS.it['reader.focusTitle'] });
  const menuButton = reader.getByRole('button', { name: TRANSLATIONS.it['reader.focusTitle'] });
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(focusGroup).toHaveCount(0);
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(focusGroup).toBeVisible();
  const bionicButton = focusGroup.getByRole('button', {
    name: TRANSLATIONS.it['reader.bionic'],
  });
  const upcaseButton = focusGroup.getByRole('button', {
    name: TRANSLATIONS.it['reader.upcase'],
  });
  const neutralizeButton = focusGroup.getByRole('button', {
    name: TRANSLATIONS.it['reader.neutralize'],
  });
  await expect(bionicButton).toHaveAttribute('aria-pressed', 'false');
  await expect(upcaseButton).toHaveAttribute('aria-pressed', 'false');
  await expect(neutralizeButton).toHaveAttribute('aria-pressed', 'false');
  await expect(reader.locator('.reader-bionic')).toHaveCount(0);
  await expect(reader.locator('.reader-upcase')).toHaveCount(0);
  const sample = reader.locator('.reader-content p').first();
  const pageNumber = async () =>
    Number((await status.textContent())?.match(/Pagina (\d+)/)?.[1] ?? 1);
  const positionBefore = await pageNumber();
  expect(positionBefore).toBeGreaterThanOrEqual(2);
  await bionicButton.click();
  await expect(bionicButton).toHaveAttribute('aria-pressed', 'true');
  await expect(reader.locator('.reader-bionic').first()).toBeVisible();
  await expect(sample).toHaveText('parola a minuscola codice_inline formula');
  expect(await sample.locator('.reader-bionic').allTextContents()).toEqual(['p', 'a', 'mi']);
  await expect(
    reader.locator('.reader-content :is(code,pre,.katex,math) .reader-bionic'),
  ).toHaveCount(0);
  expect(await pageNumber()).toBeGreaterThanOrEqual(positionBefore);
  await upcaseButton.click();
  await expect(upcaseButton).toHaveAttribute('aria-pressed', 'true');
  const upcaseParts = sample.locator('.reader-upcase');
  await expect(upcaseParts).toHaveCount(3);
  await expect(upcaseParts.first()).toHaveText('p');
  await expect(upcaseParts.first()).toHaveCSS('text-transform', 'uppercase');
  await expect(
    reader.locator('.reader-content :is(code,pre,.katex,math) .reader-upcase'),
  ).toHaveCount(0);
  const styled = reader.locator('.reader-content p').nth(1);
  await expect(styled.locator('strong')).toHaveCSS('font-weight', '700');
  await expect(styled.locator('em')).toHaveCSS('font-style', 'italic');
  await expect(styled.locator('u')).toHaveCSS('text-decoration-line', 'underline');
  await expect(styled.locator('s')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(styled.locator('del')).toHaveCSS('text-decoration-line', 'line-through');
  await neutralizeButton.click();
  await expect(neutralizeButton).toHaveAttribute('aria-pressed', 'true');
  await expect(styled.locator('strong')).toHaveCSS('font-weight', '400');
  await expect(styled.locator('em')).toHaveCSS('font-style', 'normal');
  await expect(styled.locator('u')).toHaveCSS('text-decoration-line', 'none');
  await expect(styled.locator('s')).toHaveCSS('text-decoration-line', 'none');
  await expect(styled.locator('del')).toHaveCSS('text-decoration-line', 'none');
  await expect(styled.locator('a')).toHaveCSS('text-decoration-line', 'underline');
  await expect(styled.locator('strong .reader-bionic').first()).toHaveCSS('font-weight', '700');
  await expect(styled.locator('em .reader-upcase').first()).toHaveCSS(
    'text-transform',
    'uppercase',
  );
  expect(await pageNumber()).toBeGreaterThanOrEqual(positionBefore);
  await neutralizeButton.click();
  await expect(neutralizeButton).toHaveAttribute('aria-pressed', 'false');
  await expect(styled.locator('strong')).toHaveCSS('font-weight', '700');
  await expect(styled.locator('em')).toHaveCSS('font-style', 'italic');
  await expect(styled.locator('u')).toHaveCSS('text-decoration-line', 'underline');
  await expect(styled.locator('s')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(styled.locator('del')).toHaveCSS('text-decoration-line', 'line-through');
  await bionicButton.click();
  await expect(bionicButton).toHaveAttribute('aria-pressed', 'false');
  await expect(reader.locator('.reader-bionic')).toHaveCount(0);
  await expect(upcaseParts).toHaveCount(3);
  await upcaseButton.click();
  await expect(reader.locator('.reader-upcase')).toHaveCount(0);
  await expect(sample).toHaveText('parola a minuscola codice_inline formula');
  await bionicButton.click();
  await expect(bionicButton).toHaveAttribute('aria-pressed', 'true');
  await neutralizeButton.click();
  await expect(neutralizeButton).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('psykeverse-reader-bionic'))).toBe('true');
  expect(await page.evaluate(() => localStorage.getItem('psykeverse-reader-upcase'))).toBe('false');
  expect(await page.evaluate(() => localStorage.getItem('psykeverse-reader-neutralize'))).toBe(
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(focusGroup).toHaveCount(0);
  await expect(reader).toBeVisible();
  const themesButton = reader.getByRole('button', { name: TRANSLATIONS.it['reader.themes'] });
  await expect(themesButton).toHaveAttribute('aria-expanded', 'false');
  await themesButton.click();
  await expect(themesButton).toHaveAttribute('aria-expanded', 'true');
  const themeSelect = reader.locator('#reader-theme-select');
  await expect(themeSelect.locator('option')).toHaveCount(8);
  await themeSelect.selectOption('dracula');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dracula');
  await expect(reader.locator('.reader-theme-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(themesButton).toHaveAttribute('aria-expanded', 'false');
  await expect(reader).toBeVisible();
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.back'] }).click();
  await expect(reader).toHaveCount(0);
  await expect(open).toBeFocused();
  await page.reload();
  await open.click();
  const reopened = page.getByRole('dialog', { name: TRANSLATIONS.it['reader.title'] });
  await expect(reopened).toBeVisible();
  await reopened.getByRole('button', { name: TRANSLATIONS.it['reader.focusTitle'] }).click();
  await expect(
    reopened.getByRole('button', { name: TRANSLATIONS.it['reader.bionic'] }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    reopened.getByRole('button', { name: TRANSLATIONS.it['reader.upcase'] }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(
    reopened.getByRole('button', { name: TRANSLATIONS.it['reader.neutralize'] }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(reopened.locator('.reader-content p').nth(1).locator('strong')).toHaveCSS(
    'font-weight',
    '400',
  );
  await expect(reopened.locator('.reader-bionic').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    reopened.getByRole('group', { name: TRANSLATIONS.it['reader.focusTitle'] }),
  ).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: TRANSLATIONS.it['reader.title'] })).toHaveCount(0);
});

test('hobby: categorie, piattaforme e preferiti senza collegamenti', async ({ page }) => {
  await page.goto('/hobby');
  await expect(page.locator('.hobby-category')).toHaveCount(5);
  await expect(page.locator('a.hobby-category')).toHaveCount(3);
  await expect(page.locator('article.hobby-category')).toHaveCount(2);
  await expect(page.locator('.hobby-category .ti')).toHaveCount(8);
  await page
    .locator('a.hobby-category')
    .filter({ hasText: TRANSLATIONS.it['hobby.gaming.title'] })
    .click();
  await expect(page.locator('.hobby-item')).toHaveCount(13);
  await expect(page.locator('.hobby-platform')).toHaveCount(3);
  await expect(page.locator('.hobby-game')).toHaveCount(7);
  await expect(page.locator('.hobby-gaming .hobby-card .card-icon')).toHaveCount(13);
  await expect(page.locator('.hobby-gaming .hobby-pill')).toHaveCount(0);
  await expect(page.locator('.hobby-item h2').nth(0)).toHaveText('Steam Deck');
  await expect(page.locator('.hobby-item h2').nth(1)).toHaveText('Nintendo Switch');
  await expect(page.locator('.hobby-item h2').nth(2)).toHaveText('PC gaming');
  await expect(
    page.locator('.hobby-game').filter({ hasText: 'Expedition 33' }).locator('.hobby-platforms'),
  ).toContainText('Steam');
  await expect(page.locator('.hobby-item a,.hobby-item button')).toHaveCount(0);
  await page.goto('/hobby/anime');
  await expect(page.locator('.hobby-item')).toHaveCount(4);
  await expect(page.locator('.hobby-platforms')).toHaveCount(0);
  await expect(page.locator('.hobby-items')).toContainText('Beastars');
  await expect(page.locator('.hobby-items .ti,.hobby-items .hobby-kind')).toHaveCount(0);
  await expect(page.locator('.hobby-pill')).toHaveCount(4);
  await page.goto('/hobby/tv');
  await expect(page.locator('.hobby-item')).toHaveCount(6);
  await expect(page.locator('.hobby-items .ti,.hobby-items .hobby-kind')).toHaveCount(0);
  await expect(page.locator('.hobby-platforms')).toHaveCount(0);
  await page.goto('/hobby/non-esiste');
  await expect(page.locator('.empty-state')).toHaveText(TRANSLATIONS.it['hobby.notFound']);
});

test('blog: liste IT/EN indipendenti e comparsa alla scadenza senza reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
  let indexCalls = 0;
  const rows = [
    {
      slug: 'italiano',
      title: 'Un pensiero italiano',
      summary: 'Primo testo',
      language: 'it_IT',
      date: '2025-01-01T00:00:00Z',
      coverLabel: 'code_',
      coverCaption: 'La mia copertina',
    },
    {
      slug: 'english-only',
      title: 'An unrelated English thought',
      summary: 'A different article',
      language: 'en_GB',
      date: '2025-01-01T00:00:00Z',
    },
    {
      slug: 'programmato',
      title: 'Articolo programmato',
      summary: 'In arrivo',
      language: 'it_IT',
      date: '2026-01-01T11:00:02+01:00',
    },
  ];
  await page.route('**/blog/index.json', (route) => {
    indexCalls++;
    return route.fulfill({ json: rows });
  });
  await page.goto('/blog?mode=list');
  await expect(page.locator('.blog-card')).toHaveCount(1);
  await expect(page.locator('.blog-card')).toContainText('Un pensiero italiano');
  await expect(page.locator('.blog-badge-new')).toHaveCount(0);
  await expect(page.locator('.blog-badge-latest')).toHaveText(
    TRANSLATIONS.it['blog.badge.latest'],
  );
  await expect(page.getByText('An unrelated English thought', { exact: true })).toHaveCount(0);
  await expect(page.locator('.blog-illustration')).toContainText('code_');
  await expect(page.locator('.blog-illustration')).toContainText('La mia copertina');
  await expect(page.getByText('Articolo programmato', { exact: true })).toHaveCount(0);
  await page.clock.fastForward(2500);
  await expect(page.locator('.blog-card')).toHaveCount(2);
  const scheduledCard = page.locator('.blog-card').filter({ hasText: 'Articolo programmato' });
  await expect(scheduledCard.locator('.blog-badge-new')).toHaveCount(1);
  await expect(scheduledCard.locator('.blog-badge-latest')).toHaveCount(1);
  await expect(
    page.locator('.blog-card').filter({ hasText: 'Un pensiero italiano' }).locator('.blog-badge'),
  ).toHaveCount(0);
  await page.getByRole('button', { name: TRANSLATIONS.it['language.switch'] }).click();
  await expect(page.locator('.blog-card')).toHaveCount(1);
  await expect(page.locator('.blog-card')).toContainText('An unrelated English thought');
  await expect(page.locator('.blog-badge-new')).toHaveCount(0);
  await expect(page.locator('.blog-badge-latest')).toHaveText(
    TRANSLATIONS.en['blog.badge.latest'],
  );
  await expect(page.getByText('Un pensiero italiano', { exact: true })).toHaveCount(0);
  expect(indexCalls).toBe(1);
  await expect(page).toHaveURL(/\/blog\/list$/);
});

test('liste: pagine proprie, vecchi link e lingua dell’indirizzo', async ({ page }) => {
  await page.goto('/blog?mode=list');
  await expect(page).toHaveURL(/\/blog\/list$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'it-IT');
  await expect(page.locator('.blog-card').first()).toBeVisible();
  await page.goto('/github?mode=list');
  await expect(page).toHaveURL(/\/github\/list$/);
  await page.goto('/blog/list/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await expect(page).toHaveURL(/\/blog\/list\/en$/);
  await page.getByRole('button', { name: TRANSLATIONS.en['language.switch'] }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it-IT');
  await expect(page).toHaveURL(/\/blog\/list$/);
  await page.getByRole('link', { name: TRANSLATIONS.it['blog.otherLanguage'] }).click();
  await expect(page).toHaveURL(/\/blog\/list\/en$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await page.getByRole('link', { name: TRANSLATIONS.en['blog.otherLanguage'] }).click();
  await expect(page).toHaveURL(/\/blog\/list\/it$/);
  // La lingua iniziale dell'HTML è già it-IT: attende la lista resa dall'app.
  await expect(page.getByRole('link', { name: TRANSLATIONS.it['blog.otherLanguage'] })).toBeVisible();
  await page.goto('/blog/list/fr');
  await expect(page.locator('.blog-list')).toHaveCount(0);
  await expect(page).toHaveTitle(TRANSLATIONS.it['meta.notFound'] + ' · PsykeVerse');
});

test('blog: badge Nuovo entro 72 ore e Ultima uscita sempre sul più recente', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-10T12:00:00Z') });
  const rows = [
    {
      slug: 'vecchio',
      title: 'Articolo vecchio',
      summary: 'Fuori finestra',
      language: 'it_IT',
      date: '2026-09-01T09:00:00Z',
    },
    {
      slug: 'nuovo-1',
      title: 'Primo nuovo',
      summary: 'Circa due giorni fa',
      language: 'it_IT',
      date: '2026-01-08T12:00:00Z',
    },
    {
      slug: 'nuovo-3',
      title: 'Ultimo nuovo',
      summary: 'Il più recente',
      language: 'it_IT',
      date: '2026-01-10T10:00:00Z',
    },
    {
      slug: 'nuovo-2',
      title: 'Secondo nuovo',
      summary: 'Un giorno fa',
      language: 'it_IT',
      date: '2026-01-09T10:00:00Z',
    },
  ];
  await page.route('**/blog/index.json', (route) => route.fulfill({ json: rows }));
  await page.goto('/blog?mode=list');
  await expect(page.locator('.blog-card h2')).toHaveText([
    'Ultimo nuovo',
    'Secondo nuovo',
    'Primo nuovo',
    'Articolo vecchio',
  ]);
  await expect(page.locator('.blog-badge-new')).toHaveCount(3);
  await expect(
    page.locator('.blog-card').filter({ hasText: 'Articolo vecchio' }).locator('.blog-badge'),
  ).toHaveCount(0);
  const latestCard = page.locator('.blog-card').filter({ hasText: 'Ultimo nuovo' });
  await expect(latestCard.locator('.blog-badge-new')).toHaveText(
    TRANSLATIONS.it['blog.badge.new'],
  );
  await expect(latestCard.locator('.blog-badge-latest')).toHaveText(
    TRANSLATIONS.it['blog.badge.latest'],
  );
  await expect(page.locator('.blog-badge-latest')).toHaveCount(1);
  await expect(latestCard.locator('.blog-card-footer .blog-badges')).toHaveCount(1);
  await expect(latestCard.locator('.blog-card-footer > .text-link')).toHaveCount(1);
  const newBox = await latestCard.locator('.blog-badge-new').boundingBox();
  const latestBox = await latestCard.locator('.blog-badge-latest').boundingBox();
  expect(newBox).not.toBeNull();
  expect(latestBox).not.toBeNull();
  expect(latestBox!.y).toBeGreaterThan(newBox!.y);
  await page.clock.setSystemTime(new Date('2026-04-10T12:00:00Z'));
  await page.reload();
  await expect(page.locator('.blog-badge-new')).toHaveCount(0);
  await expect(page.locator('.blog-badge-latest')).toHaveCount(1);
  await expect(
    page.locator('.blog-card').filter({ hasText: 'Ultimo nuovo' }).locator('.blog-badge-latest'),
  ).toHaveText(TRANSLATIONS.it['blog.badge.latest']);
});

test('blog: link diretto e Random attendono l’orario di pubblicazione', async ({ page }) => {
  const start = new Date('2026-01-01T10:00:00Z');
  await page.clock.install({ time: start });
  const rows = [
    {
      slug: 'futuro',
      title: 'Solo alla scadenza',
      summary: 'Un articolo futuro',
      language: 'it_IT',
      date: '2026-01-01T10:00:02Z',
    },
  ];
  let htmlCalls = 0;
  await page.route('**/blog/index.json', (route) => route.fulfill({ json: rows }));
  await page.route('**/blog/content/futuro.html', (route) => {
    htmlCalls++;
    return route.fulfill({ contentType: 'text/html', body: '<p>Contenuto programmato</p>' });
  });
  await page.goto('/blog/futuro');
  await expect(page.getByRole('status')).toContainText(TRANSLATIONS.it['blog.scheduled']);
  expect(htmlCalls).toBe(0);
  await page.clock.fastForward(2500);
  await expect(page.locator('.prose')).toHaveText('Contenuto programmato');
  expect(htmlCalls).toBe(1);
  await page.clock.setSystemTime(start);
  await page.goto('/blog?mode=random');
  await expect(page.locator('.empty-state')).toHaveText(TRANSLATIONS.it['blog.empty']);
  await page.clock.fastForward(2500);
  await expect(page.locator('.prose')).toHaveText('Contenuto programmato');
  expect(htmlCalls).toBe(2);
});


test('blog: indice automatico nelle due viste e dopo reimpaginazione', async ({ page }) => {
  const rows = [{
    slug: 'indice',
    title: 'Prova indice',
    summary: 'Navigazione delle sezioni',
    language: 'it_IT',
    date: '2026-01-01T10:00:00+01:00',
  }];
  const body = Array.from({ length: 20 }, (_, index) =>
    `<h2>Sezione ${index + 1}</h2><p>${'Testo di prova. '.repeat(100)}</p>` +
    `<h3>Dettaglio ${index + 1}</h3><p>Approfondimento</p>`,
  ).join('');
  await page.route('**/blog/index.json', (route) => route.fulfill({ json: rows }));
  await page.route('**/blog/content/indice.html', (route) =>
    route.fulfill({ contentType: 'text/html', body }),
  );
  await page.goto('/blog/indice');
  const trigger = page.getByRole('button', { name: TRANSLATIONS.it['blog.openContents'] });
  const normal = page.locator('.blog-outline-sidebar');
  const narrow = page.locator('.blog-outline-dialog');
  const viewportSize = page.viewportSize()!;
  if (viewportSize.width >= 1280) {
    await expect(normal).toBeVisible();
    await expect(trigger).toBeHidden();
    const sidebar = await normal.boundingBox();
    const prose = await page.locator('.prose').boundingBox();
    expect(sidebar!.x + sidebar!.width).toBeLessThan(prose!.x);
    await expect(normal.getByRole('link')).toHaveCount(40);
    await normal.getByRole('link', { name: 'Dettaglio 20', exact: true }).click();
  } else {
    await expect(normal).toBeHidden();
    await expect(trigger.locator('.ti-chevron-right')).toHaveCount(1);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => {
      const button = await trigger.boundingBox();
      const title = await page.locator('.article-heading h1').boundingBox();
      return Math.abs(button!.y + button!.height / 2 - title!.y - title!.height / 2);
    }).toBeLessThan(3);
    const initialTop = (await trigger.boundingBox())!.y;
    await page.locator('.prose h3').last().scrollIntoViewIfNeeded();
    await expect(trigger).toBeInViewport();
    expect(Math.abs((await trigger.boundingBox())!.y - initialTop)).toBeLessThan(2);
    await trigger.click();
    await expect(narrow).toBeVisible();
    expect(await narrow.evaluate((element) => element.matches(':modal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(narrow).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(narrow.getByRole('link')).toHaveCount(40);
    await narrow.getByRole('link', { name: 'Dettaglio 20', exact: true }).click();
    await expect(narrow).not.toBeVisible();
  }
  await expect(page.locator('.prose h3').last()).toBeFocused();
  await expect(page).toHaveURL(/\/blog\/indice$/);
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(narrow).toBeVisible();
  await narrow.getByRole('button', { name: TRANSLATIONS.it['blog.closeContents'] }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.mouse.click(990, 400);
  await expect(narrow).not.toBeVisible();
  await trigger.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(narrow).not.toBeVisible();
  await expect(normal).toBeVisible();
  await page.setViewportSize(viewportSize);
  await page.getByRole('button', { name: TRANSLATIONS.it['blog.readingMode'] }).click();
  const reader = page.locator('dialog.reader');
  const progress = reader.getByRole('progressbar', { name: TRANSLATIONS.it['reader.progress'] });
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  const progressBox = await progress.boundingBox();
  const footerBox = await reader.locator('.reader-footer').boundingBox();
  expect(progressBox!.height).toBe(3);
  expect(Math.abs(progressBox!.y + progressBox!.height - footerBox!.y)).toBeLessThan(1);
  await expect(reader.locator('.reader-toolbar app-article-outline')).toHaveCount(0);
  const chapter = reader.locator('.reader-footer .reader-outline summary');
  await expect(chapter).toBeVisible();
  await expect(chapter).toHaveCSS('text-decoration-line', 'underline');
  for (const resize of [false, true]) {
    if (resize) {
      await reader.getByRole('button', { name: TRANSLATIONS.it['reader.increaseFont'] }).click();
      await reader.getByRole('button', { name: TRANSLATIONS.it['reader.focusTitle'] }).click();
      await reader.getByRole('button', { name: TRANSLATIONS.it['reader.bionic'] }).click();
    }
    await reader.locator('.reader-outline summary').click();
    await reader.getByRole('link', { name: 'Sezione 20', exact: true }).click();
    const heading = reader.locator('.reader-content h2').last();
    await expect(heading).toBeFocused();
    await expect(chapter).toHaveText('Sezione 20');
    expect(Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
    const headingBox = await heading.boundingBox();
    const viewport = await reader.locator('.reader-viewport').boundingBox();
    expect(headingBox!.x).toBeGreaterThanOrEqual(viewport!.x - 1);
    expect(headingBox!.x).toBeLessThan(viewport!.x + viewport!.width);
  }
  const reachedProgress = Number(await progress.getAttribute('aria-valuenow'));
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.previous'] }).click();
  await expect(chapter).not.toHaveText('Sezione 20');
  expect(Number(await progress.getAttribute('aria-valuenow'))).toBeLessThan(reachedProgress);
  await reader.getByRole('button', { name: TRANSLATIONS.it['reader.next'] }).click();
  await expect(chapter).toHaveText('Sezione 20');
  await expect(progress).toHaveAttribute('aria-valuenow', String(reachedProgress));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(reader.locator('.reader-progress-fill')).toHaveCSS('transition-duration', '0s');
  await reader.locator('.reader-outline summary').click();
  await page.keyboard.press('Escape');
  await expect(reader).toBeVisible();
  await expect(reader.locator('.article-outline')).not.toHaveAttribute('open', '');
});


test('cucina: Random mantiene titolo, sottotesto e formula apribile', async ({ page }) => {
  await page.goto('/raccolte/food?mode=random');
  const entry = page.locator('.random-entry');
  await expect(entry.getByRole('heading', { level: 2 })).toHaveText('La legge della pasta');
  await expect(entry.locator('.entry-text')).toHaveText('La pasta non basta');
  await expect(entry.locator('.mono-enphasis')).toHaveText('Un corollario di prova');
  const formula = entry.locator('details');
  const summary = formula.locator('summary');
  await expect(summary).toHaveText(TRANSLATIONS.it['collection.formula']);
  await expect(formula).not.toHaveAttribute('open', '');
  await expect(formula.locator('.katex')).not.toBeVisible();
  await summary.click();
  await expect(formula.locator('.katex')).toBeVisible();
  await expect(formula.locator('.katex-mathml math')).toHaveCount(1);
  await expect(formula.locator('annotation')).toHaveText('P < F');
  await summary.click();
  await expect(formula.locator('.katex')).not.toBeVisible();
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.another'] }).click();
  await expect(entry.locator('.mono-enphasis')).toHaveText('Un corollario di prova');
  await page.goto('/raccolte/food?mode=list');
  await page.getByRole('button', { name: TRANSLATIONS.it['collection.surprise'] }).click();
  const surprise = page.locator('.surprise');
  await expect(surprise.locator('.mono-enphasis')).toHaveText('Un corollario di prova');
  await expect(surprise.locator('details')).not.toHaveAttribute('open', '');
  await expect(surprise.locator('.katex')).not.toBeVisible();
  await surprise.locator('summary').click();
  await expect(surprise.locator('.katex')).toBeVisible();
  await expect(surprise.locator('annotation')).toHaveText('P < F');
});

test('editor locale: stati, bozza incompleta e apertura per file', async ({ page }) => {
  const post = (file: string, state: string, extra = {}) => ({
    slug: 'prova',
    title: 'Titolo ' + state,
    summary: 'Appunto',
    date: '2026-01-01T10:00:00Z',
    language: 'it_IT',
    wordCount: 1,
    readingMinutes: 1,
    file,
    state,
    html: '<h2>Capitolo</h2><p>Testo ' + state + '</p>',
    ...extra,
  });
  await page.route('**/blog-editor/articles.json', (route) =>
    route.fulfill({
      json: [
        post('articles/uno.md', 'published'),
        post('articles/futuro.md', 'published', { date: '2099-01-01T10:00:00Z' }),
        post('articles/due.md', 'unpublished'),
        post('draft/uno.md', 'draft', { date: '', error: 'summary obbligatorio' }),
        post('trash/uno.md', 'trash'),
      ],
    }),
  );
  await page.goto('/blog/editor');
  await expect(page.locator('.blog-card')).toHaveCount(5);
  await expect(page.locator('.ti-pencil')).toHaveCount(2);
  await expect(page.locator('.ti-trash')).toHaveCount(1);
  await expect(page.locator('.blog-card .ti-clock')).toHaveCount(1);
  await expect(page.locator('.editor-badge-scheduled')).toHaveCount(1);
  await expect(page.locator('.editor-badge-draft')).toHaveCount(2);
  await expect(page.locator('.editor-badge-trash')).toHaveCount(1);
  await expect(page.locator('.blog-badge-latest')).toHaveCount(1);
  await expect(page.locator('.editor-error')).toContainText('summary obbligatorio');

  await page.locator('.blog-card', { has: page.locator('.ti-trash') }).click();
  await expect(page.locator('.prose')).toContainText('Testo trash');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Titolo trash');
});

test('informativa privacy raggiungibile da home e footer, senza cookie', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.home-privacy')).toBeInViewport();
  await expect(page.locator('.home-privacy a')).toHaveCount(3);
  await page.locator('.home-privacy a[href="/privacy"]').click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator('h1')).toContainText(TRANSLATIONS.it['privacy.title']);
  await expect(page.locator('.privacy-text section')).toHaveCount(7);
  await expect(page.locator('.privacy-text section').first().locator('a').first()).toHaveAttribute(
    'href',
    'mailto:psdady@msn.com',
  );
  await page.goto('/hobby');
  await page.locator('.site-footer a[href="/privacy"]').click();
  await expect(page.locator('.privacy-text')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('privacy_informative'))).toBe('true');
  await page.goto('/');
  await expect(page.locator('.hero')).toBeVisible();
  await expect(page.locator('.home-privacy')).toBeHidden();
  expect(await context.cookies()).toEqual([]);
});

test('avviso privacy: assente, true e false', async ({ page }) => {
  const notice = page.locator('.home-privacy');
  const close = page.getByRole('button', { name: TRANSLATIONS.it['privacy.close'] });
  const value = () => page.evaluate(() => localStorage.getItem('privacy_informative'));

  // Assente: visibile per questa visita, già segnato per la prossima.
  await page.goto('/');
  await expect(notice).toBeVisible();
  expect(await value()).toBe('true');
  await page.reload();
  await expect(page.locator('.hero')).toBeVisible();
  await expect(notice).toBeHidden();

  // False: resta visibile dopo ricarica e navigazione.
  await page.evaluate(() => localStorage.setItem('privacy_informative', 'false'));
  await page.reload();
  await expect(notice).toBeVisible();
  await page.locator('.site-footer a[href="/privacy"]').click();
  await page.locator('.breadcrumb').click();
  await expect(notice).toBeVisible();
  expect(await value()).toBe('false');

  // Solo la X lo chiude.
  await close.click();
  await expect(notice).toBeHidden();
  expect(await value()).toBe('true');
  await page.reload();
  await expect(page.locator('.hero')).toBeVisible();
  await expect(notice).toBeHidden();
});

test('terze parti: pagina dal footer e licenze scaricabili', async ({ page }) => {
  await page.goto('/hobby');
  await page.locator('.site-footer a[href="/third-party"]').click();
  await expect(page.locator('h1')).toHaveText('Componenti e risorse di terze parti');
  await expect(page.locator('.third-party table')).toHaveCount(2);
  const href = await page.getByRole('link', { name: TRANSLATIONS.it['thirdParty.licenses'] }).getAttribute('href');
  const licenses = await page.request.get('/' + href);
  expect(await licenses.text()).toContain('MIT License');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});
