import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Surge (e altri host statici) usano 200.html come fallback per le route della SPA.
// Cloudflare Pages non ne ha bisogno, ma ignora il file senza effetti collaterali.
const output = new URL('../dist/psykeverse/browser/', import.meta.url);
await copyFile(
  fileURLToPath(new URL('index.html', output)),
  fileURLToPath(new URL('200.html', output)),
);
