/** Builds the page of the panel and writes it, script and styles in it, into the module the server reads it from. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, type Rolldown } from 'vite';

const root = join(import.meta.dirname, '..');
const { output } = (await build({
  root: join(root, 'src/panel/page'),
  base: './',
  logLevel: 'warn',
  build: { write: false },
})) as Rolldown.RolldownOutput;
const page = output.reduce(
  (html, file) => {
    if (file.type === 'chunk')
      return html
        .replace(/<script[^>]*><\/script>/, '')
        .replace('</body>', () => `<script type="module">${file.code}</script></body>`);
    if (file.fileName.endsWith('.css'))
      return html.replace(
        /<link[^>]*rel="stylesheet"[^>]*>/,
        () => `<style>${String(file.source)}</style>`,
      );

    return html;
  },
  String(
    (output.find(({ fileName }) => fileName === 'index.html') as Rolldown.OutputAsset)
      .source,
  ),
);

writeFileSync(
  join(root, 'dist/panel/pageFile.js'),
  `export const page = ${JSON.stringify(page)};\n`,
);
