import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { renderMarkdown } from './blog.mjs';

// I pacchetti distribuiti con il sito chiedono di allegare la propria licenza.
// Testi identici (per esempio i pacchetti Angular) compaiono una volta sola.
async function licenseTexts(root) {
  const { dependencies } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const packages = new Map();

  for (const name of Object.keys(dependencies)) {
    const directory = path.join(root, 'node_modules', name);
    const file = (await readdir(directory)).find((entry) => /^licen[sc]e/i.test(entry));
    if (!file) throw new Error('Licenza mancante: ' + name);
    const text = (await readFile(path.join(directory, file), 'utf8')).trim();
    packages.set(text, [...(packages.get(text) ?? []), name]);
  }

  return [...packages]
    .map(([text, names]) => names.join(', ') + '\n\n' + text + '\n')
    .join('\n' + '-'.repeat(80) + '\n\n');
}

// THIRD_PARTY.md resta l'unica fonte: qui diventa l'HTML della pagina /third-party.
export async function buildThirdParty(root, destination) {
  const html = renderMarkdown(await readFile(path.join(root, 'THIRD_PARTY.md'), 'utf8'));
  const licenses = await licenseTexts(root);

  await mkdir(destination, { recursive: true });
  await writeFile(
    path.join(destination, 'third-party.html'),
    '<!-- GENERATO da THIRD_PARTY.md: modificare quel file. -->\n' + html,
  );
  await writeFile(path.join(destination, 'licenses.txt'), licenses);
}
