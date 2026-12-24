/**
 * The DDL, derived and printed — because APPLYING it belongs to the platform.
 *
 * D1 has no connection to open and no migration runner Fougere could drive: schema
 * changes go through `wrangler d1 execute`. So this prints what the entities say the
 * tables are, and wrangler puts it there. The derivation is still single-source — the
 * same `MissingSchema` every other engine migrates with.
 *
 *   pnpm schema && wrangler d1 execute fougere-catalog --local --file .fougere/schema.sql
 *
 * A FILE and not stdout: the boot writes its own lines there, and a pipe carrying both
 * the log and the DDL is a schema that fails at the driver on line one.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { createApp, sourceViewOf, type Storage } from '@fougere/core';
import { appOptionsOf } from '@fougere/defaults';
import { frondAliases, setModuleLoader } from '@fougere/core/node';
import { createContainer } from '@fougere/container';
import { MissingSchema, dialects, Tables } from '@fougere/adapter-sql';
import { createJiti } from 'jiti';

const root = new URL('..', import.meta.url).pathname;
const jiti = createJiti(import.meta.url, { interopDefault: false, alias: await frondAliases(root) });
setModuleLoader((filePath) => jiti.import(filePath));

// No storage: generating DDL reads the entities and nothing else, so the app never
// needs a connection. `storageFactory` is required, and a handler is never called here.
const app = await createApp({
  ...(await appOptionsOf(root)),
  createContainer,
  storageFactory: () => ({}) as unknown as Storage,
});

const statements = new MissingSchema(Tables.of(sourceViewOf(app.fronds)).all, dialects.sqlite).statements();
const out = new URL('../.fougere/schema.sql', import.meta.url).pathname;
await mkdir(new URL('../.fougere/', import.meta.url).pathname, { recursive: true });
await writeFile(out, statements.map((statement) => `${statement};\n`).join(''));
console.log(`\n  .fougere/schema.sql — ${statements.length} statement(s), derived from the entities\n`);
