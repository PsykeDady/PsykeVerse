import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildThirdParty } from '../scripts/third-party.mjs';

test('terze parti: pagina da THIRD_PARTY.md e licenze di ogni dipendenza', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const output = await mkdtemp(path.join(tmpdir(), 'psykeverse-legal-'));
  try {
    await buildThirdParty(root, output);
    const html = await readFile(path.join(output, 'third-party.html'), 'utf8');
    assert.match(html, /<h1>Componenti e risorse di terze parti<\/h1>/);
    assert.match(html, /<table>/);

    const licenses = await readFile(path.join(output, 'licenses.txt'), 'utf8');
    const { dependencies } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
    for (const name of Object.keys(dependencies)) assert.ok(licenses.includes(name), name);
    assert.match(licenses, /Paweł Kuna/);
    assert.match(licenses, /Khan Academy/);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});
