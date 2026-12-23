---
'@fougere/adapter-sql': minor
'@fougere/defaults': minor
'@fougere/cli': patch
'@fougere/adapter-duckdb': patch
---

A database, a table and a migration are objects, and the engine is carried by the first: no call defaults to SQLite any more when it is left out.

`createSqliteSource` and `createKyselySource` stay as they are written, their table names under `tableName` where it was `storageFactoryOptions: { tableName }`, and they answer a `database`:

| before | now |
| --- | --- |
| `migrate(view, db, { dialect })`, `autoMigrate(view, sink)` | `source.database.migrate(view)` |
| `pendingOf`, `drift`, `actualTypes`, `actualState` | `database.pending(view)`, `database.drift(view)`, `database.readSchema()` |
| `planStep(step, tables, { actual, dialect })`, `applyStep(plan, db, dialect)` | `database.plan(step, view, schema)`, `database.apply(migration)` |
| `collapseChain(steps)` | `new StepChain(steps).collapse()` |
| `toTable(name, entity)`, `createTableSQL(table, 'pg')` | `new Table(name, entity)`, `table.createSQL(dialects.pg)` |
| `toTables(view, tableName)`, `generateSQL(view, { dialect: 'pg' })` | `Tables.of(view, tableName).all`, `new MissingSchema(Tables.of(view).all, dialects.pg).statements()` |
| `toSnakeCase`, `toTableName` | `SqlName.column`, `SqlName.table` |
| `createStorageFactory(db, options, dialect)` | `source.storageFactory` |

`source.dialect` and `source.sink` are gone, and `storage.dbOf` with `storage.dialectOf` is `storage.databaseOf`. Two databases holding the same entity no longer share what was read of its column types.
