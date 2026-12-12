import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Snapshot ricorsivi: rilevano anche salvataggi atomici, spostamenti di cartelle
// e filesystem condivisi senza dipendere dai watcher legati al vecchio inode.
async function snapshot(directory) {
  const files = [];
  async function visit(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const file = path.join(folder, entry.name);
      try {
        if (entry.isDirectory()) await visit(file);
        else if (entry.isFile() && /\.(md|html)$/i.test(entry.name)) {
          const info = await stat(file, { bigint: true });
          files.push([
            file,
            String(info.ino),
            String(info.size),
            String(info.mtimeNs),
            String(info.ctimeNs),
          ]);
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
  }
  await visit(directory);
  return JSON.stringify(files.sort((a, b) => a[0].localeCompare(b[0])));
}

export function watchContent(
  directory,
  rebuild,
  { interval = 500, onError = (error) => console.error(error) } = {},
) {
  const folder = directory instanceof URL ? fileURLToPath(directory) : directory;
  let timer,
    running = false,
    scanning = false,
    dirty = false,
    closed = false,
    previous;
  async function drain() {
    if (running || closed) return;
    running = true;
    try {
      while (dirty && !closed) {
        dirty = false;
        try {
          await rebuild();
        } catch (error) {
          onError(error);
        }
      }
    } finally {
      running = false;
    }
  }
  async function poll() {
    if (scanning || closed) return;
    scanning = true;
    try {
      const current = await snapshot(folder);
      if (current !== previous) {
        previous = current;
        dirty = true;
        void drain();
      }
    } catch (error) {
      onError(error);
    } finally {
      scanning = false;
    }
  }
  const ready = snapshot(folder).then((value) => {
    previous = value;
    if (!closed) timer = setInterval(() => void poll(), interval);
  });
  return {
    ready,
    close() {
      closed = true;
      clearInterval(timer);
    },
  };
}
