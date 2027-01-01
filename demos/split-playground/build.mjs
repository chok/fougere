import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const sources = Object.fromEntries(
  [
    'fronds/cart.ts',
    'fronds/pricing.ts',
    'fronds/catalog.ts',
    'fronds/preferences.ts',
    'platform/retryReads.ts',
    'platform/localStorage.ts',
    'platform/transports/client.ts',
  ].map((file) => [file, readFileSync(`src/${file}`, 'utf8')]),
);
const result = await build({
  entryPoints: { main: 'src/main.ts', 'process.worker': 'src/process.worker.ts' },
  outdir: 'out',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  keepNames: true,
  define: { __SOURCES__: JSON.stringify(sources) },
  metafile: true,
  logLevel: 'warning',
});
for (const [file, { bytes }] of Object.entries(result.metafile.outputs))
  console.log(file, (bytes / 1024).toFixed(0) + ' KB');
