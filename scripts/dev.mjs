import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { watchContent } from './watch-content.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
let generator,
  server,
  watcher,
  stopping = false;
function generate() {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--experimental-strip-types', 'scripts/build-content.mjs'],
      { cwd: root, stdio: 'inherit' },
    );
    generator = child;
    child.once('error', reject);
    child.once('close', (code) => {
      if (generator === child) generator = undefined;
      code === 0
        ? resolve()
        : reject(new Error('Generazione contenuti fallita (exit ' + code + ')'));
    });
  });
}
function stop() {
  if (stopping) return;
  stopping = true;
  watcher?.close();
  generator?.kill('SIGTERM');
  server?.kill('SIGTERM');
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
try {
  await generate();
  if (!stopping) {
    watcher = watchContent(new URL('../content/blog/articles/', import.meta.url), generate, {
      onError: (error) => console.error('Blog:', error.message),
    });
    await watcher.ready;
    console.log(
      'Blog: modifica i file Markdown in content/blog/articles/; rigenerazione automatica attiva.',
    );
    server = spawn(
      process.execPath,
      [
        'node_modules/@angular/cli/bin/ng.js',
        'serve',
        '--host',
        '127.0.0.1',
        ...process.argv.slice(2),
      ],
      { cwd: root, stdio: 'inherit' },
    );
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.once('close', (code) => {
        if (!stopping) process.exitCode = code ?? 1;
        resolve();
      });
    });
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  stop();
}
