import { Format, type Accepted } from '@fougere/schema';
import { Sources } from '@fougere/core';
import { Driver } from './driver/Driver.js';
import { createSqliteSource } from './sqlite/SqliteSource.js';
import { createD1Source } from './d1/D1Source.js';
import { createKyselySource } from './source/SqlSource.js';
import { dialects } from './dialect/dialects.js';

const SQLITE = Format.object('source/sqlite')
  .key('type', Format.tokens(['sqlite']))
  .key('path', Format.text)
  .needs('type', 'path')
  .closed();

const server = <Name extends 'pg' | 'mysql' | 'mssql'>(name: Name) =>
  Format.object(`source/${name}`)
    .key('type', Format.tokens([name]))
    .key('url', Format.text)
    .needs('type', 'url')
    .closed();

const PG = server('pg');
const MYSQL = server('mysql');
const MSSQL = server('mssql');

const D1 = Format.object('source/d1')
  .key('type', Format.tokens(['d1']))
  .key('binding', Format.text)
  .needs('type', 'binding')
  .closed();

declare module '@fougere/core' {
  interface FougereSources {
    sqlite: Accepted<typeof SQLITE>;
    pg: Accepted<typeof PG>;
    mysql: Accepted<typeof MYSQL>;
    mssql: Accepted<typeof MSSQL>;
    d1: Accepted<typeof D1>;
  }
}

const isBun = 'Bun' in globalThis;

Sources.register('sqlite', {
  format: SQLITE,
  open: (entry) => createSqliteSource({ path: entry.path }),
  ...(isBun
    ? {}
    : {
        check: (directories) =>
          new Driver(dialects.sqlite, directories[0]).check(directories),
      }),
});
for (const [name, format] of [
  ['pg', PG],
  ['mysql', MYSQL],
  ['mssql', MSSQL],
] as const) {
  Sources.register(name, {
    format,
    open: (entry: { url: string }) =>
      createKyselySource(dialects[name].open(entry.url), name),
    check: (directories) => new Driver(dialects[name], directories[0]).check(directories),
  });
}
Sources.register('d1', { format: D1, open: (entry) => createD1Source(entry.binding) });
