import { dirname, join } from 'node:path';
import { realpathSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RegisteringFiles } from '../src/build/RegisteringFiles.js';

const transport = join(
  dirname(
    realpathSync(join(import.meta.dirname, '../../../transport/http/package.json')),
  ),
  'dist',
);

it('keeps the files a package says it registers with, and leaves the others to Nitro', () => {
  const files = new RegisteringFiles();

  expect(files.has(join(transport, 'index.js'))).toBe(true);
  expect(files.has(join(transport, 'transports.js'))).toBe(true);
  expect(files.has(join(transport, 'client.js'))).toBe(false);
  expect(files.has('\0virtual:nothing')).toBe(false);
});
