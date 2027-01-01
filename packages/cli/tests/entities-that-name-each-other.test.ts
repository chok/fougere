/** Two entities, `ref()` on one side and `many()` on the other, their files importing each other: each is one class, whatever reads them. */
import { afterEach, expect, it } from 'vitest';
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyOf, fougere } from './terminal.js';

let root: string;
afterEach(() => rm(root, { recursive: true, force: true }));

it('are migrated, then read, over a database', async () => {
  root = await copyOf('fixtures-cycle');
  const adapter = createRequire(
    fileURLToPath(import.meta.resolve('@fougere/adapter-sql')),
  );
  await mkdir(join(root, 'node_modules'));
  await symlink(
    dirname(adapter.resolve('better-sqlite3/package.json')),
    join(root, 'node_modules/better-sqlite3'),
  );
  await writeFile(
    join(root, 'fougere.config.ts'),
    `import '@fougere/adapter-sql';
export default { sources: { main: { type: 'sqlite', path: 'shop.db' } } };
`,
  );
  const migrated = await fougere(root, ['migrate', '--latest', '--apply']);
  const listed = await fougere(root, ['call', 'customer.list', '--json']);

  expect(migrated, migrated.stderr).toMatchObject({ code: 0 });
  expect(JSON.parse(listed.stdout)).toEqual({ items: [], hasMore: false });
}, 30_000);
