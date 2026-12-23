import type { Dialect } from './Dialect.js';
import type { DialectName } from './DialectName.js';
import { MySql } from './MySql.js';
import { Postgres } from './Postgres.js';
import { Sqlite } from './Sqlite.js';
import { SqlServer } from './SqlServer.js';

/** Each engine this adapter speaks, by the name a config and an entity call it. */
export const dialects = {
  sqlite: new Sqlite(),
  pg: new Postgres(),
  mysql: new MySql(),
  mssql: new SqlServer(),
} satisfies Record<DialectName, Dialect>;
