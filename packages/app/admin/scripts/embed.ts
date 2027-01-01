/** Writes the panel Vite built into the module the server reads it from. */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = join(import.meta.dirname, '..');
const built = join(root, 'panel-dist');
const assets = Object.fromEntries(
  readdirSync(built, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== 'index.html')
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => [
      relative(built, path).replaceAll('\\', '/'),
      gzipSync(readFileSync(path), { level: 9 }).toString('base64'),
    ]),
);
const html = readFileSync(join(built, 'index.html'), 'utf8');

writeFileSync(
  join(root, 'dist/server/panelFiles.js'),
  `export const html = ${JSON.stringify(html)};\nexport const assets = ${JSON.stringify(assets)};\n`,
);
rmSync(built, { recursive: true });
