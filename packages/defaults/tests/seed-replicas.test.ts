/**
 * Replicas booting together on one database plant each seed once, a referrer included. SQLite always
 * runs; Postgres when `FOUGERE_TEST_PG` names a database the test may empty, with the driver in
 * `FOUGERE_TEST_PG_APP`.
 */
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { PostgresDialect, sql } from 'kysely';
import { createApp, frond, Seeds, SourceTables } from '@fougere/core';
import {
  createKyselySource,
  createSqliteSource,
  type SqlSource,
} from '@fougere/adapter-sql';
import { entity, primary, ref, text } from '@fougere/schema';

class Depot extends entity({ id: primary(), name: text() }) {}
class Crate extends entity({ id: primary(), title: text(), depotId: ref(Depot) }) {}

const directory = mkdtempSync(join(tmpdir(), 'fougere-replicas-'));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

const postgres = process.env.FOUGERE_TEST_PG;
const engines: [string, () => SqlSource][] = [
  ['sqlite', () => createSqliteSource({ path: join(directory, 'app.db') })],
];
if (postgres) {
  const { Pool } = createRequire(
    join(process.env.FOUGERE_TEST_PG_APP ?? process.cwd(), 'package.json'),
  )('pg');
  engines.push([
    'pg',
    () =>
      createKyselySource(
        new PostgresDialect({ pool: new Pool({ connectionString: postgres }) }),
        'pg',
      ),
  ]);
}

const id = (place: string) => `${place.repeat(8)}-0000-4000-8000-000000000000`;
const seeds = [
  {
    entityName: 'depot',
    data: ['a', 'b', 'c'].map((name) => ({ id: id(name), name })),
    filePath: 'Depot.seed.ts',
  },
  {
    entityName: 'crate',
    data: ['c', 'b', 'a'].map((name) => ({ title: `on ${name}`, depotId: id(name) })),
    filePath: 'Crate.seed.ts',
  },
];

describe.each(engines)('four replicas on %s', (_, open) => {
  it('plant each seed once', async () => {
    const fronds = [frond('library', { entities: [Depot, Crate] })];
    const replicas = await Promise.all(
      [1, 2, 3, 4].map(async () => {
        const source = open();

        return {
          source,
          app: await createApp({ fronds, storageFactory: source.storageFactory }),
        };
      }),
    );
    const { source: first } = replicas[0]!;
    await sql`drop table if exists crates`.execute(first.db);
    await sql`drop table if exists depots`.execute(first.db);
    await first.migrate!(new SourceTables(fronds).view());

    await Promise.all(replicas.map(({ app }) => new Seeds(seeds).plant(app)));

    expect(
      (await replicas[0]!.app.storageFor('crate')!.list()).map((crate) => crate.title),
    ).toEqual(['on c', 'on b', 'on a']);
    for (const { app, source } of replicas) {
      await app.dispose();
      await source.close!();
    }
  });
});
