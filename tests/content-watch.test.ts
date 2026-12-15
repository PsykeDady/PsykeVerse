import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildBlog } from '../scripts/blog.mjs';
import { watchContent } from '../scripts/watch-content.mjs';
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check: () => Promise<boolean> | boolean) {
  const end = Date.now() + 5000;
  while (Date.now() < end) {
    try {
      if (await check()) return;
    } catch {}
    await pause(20);
  }
  assert.fail('Rigenerazione contenuti non completata entro il timeout');
}
const article = (text: string) =>
  `---\ntitle: Prova\nsummary: Appunto\ndate: 2026-01-01T10:00:00Z\npublished: true\n---\n${text}`;

test('watch Markdown: aggiornamento, salvataggio atomico, cartelle nuove e recupero errori', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'psykeverse-watch-'));
  const source = path.join(root, 'articles'),
    output = path.join(root, 'output');
  await mkdir(source);
  const file = path.join(source, 'prova.md');
  await writeFile(file, article('Primo'));
  await buildBlog(source, output);
  let running = 0,
    maxRunning = 0,
    errors = 0;
  const watcher = watchContent(
    source,
    async () => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      try {
        await pause(30);
        await buildBlog(source, output);
      } finally {
        running--;
      }
    },
    { interval: 25, onError: () => errors++ },
  );
  await watcher.ready;
  const html = () => readFile(path.join(output, 'content', 'prova.html'), 'utf8');
  try {
    await writeFile(file, article('**CIAO**'));
    await until(async () => (await html()).includes('<strong>CIAO</strong>'));
    const temporary = path.join(source, 'prova.md.tmp');
    await writeFile(temporary, article('**Salvataggio atomico**'));
    await rename(temporary, file);
    await until(async () => (await html()).includes('<strong>Salvataggio atomico</strong>'));
    // Sposta una cartella già completa: l’evento rename non ha estensione .md.
    const staged = path.join(root, 'staged');
    await mkdir(staged);
    await writeFile(path.join(staged, 'index.md'), article('**Nuovo articolo**'));
    await rename(staged, path.join(source, 'nuovo'));
    await until(async () =>
      (await readFile(path.join(output, 'content', 'nuovo.html'), 'utf8')).includes(
        '<strong>Nuovo articolo</strong>',
      ),
    );
    await writeFile(file, 'Metadati temporaneamente non validi');
    await until(() => errors > 0);
    assert.match(await html(), /<strong>Salvataggio atomico<\/strong>/);
    await writeFile(file, article('**Ripreso**'));
    await until(async () => (await html()).includes('<strong>Ripreso</strong>'));
    assert.equal(maxRunning, 1);
  } finally {
    watcher.close();
    await until(() => running === 0);
    await rm(root, { recursive: true, force: true });
  }
});
