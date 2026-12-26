# @fougere/adapter-duckdb

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/adapter-sql@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Minor Changes

- 3d0fde8: A row in a file is replaced at once: who reads it while it is written gets the row before or the row after, where it got an error, and a process stopped halfway leaves the row whole. A file somebody named, `été.json` or `mon article.json`, is a row like another, where one of them failed the whole list. A row that does not say its key has the one its file is named after. A file that cannot be read is named.

  A row read from memory is the reader's own: changing a list or an object in it changes what is kept once `update` says so, as with a database.

  A link in front of REST may answer `304`. DuckDB opens a path with an apostrophe. A source that lists only `values:` sits beside the one that holds the rows, with no `rows: []` to write.

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/adapter-sql@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/adapter-sql@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
- Updated dependencies [ffb6469]
  - @fougere/adapter-sql@0.38.0
  - @fougere/core@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/adapter-sql@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/adapter-sql@0.36.0
  - @fougere/schema@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/adapter-sql@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/adapter-sql@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Patch Changes

- 1a6fc45: A database, a table and a migration are objects, and the engine is carried by the first: no call defaults to SQLite any more when it is left out.

  `createSqliteSource` and `createKyselySource` stay as they are written, their table names under `tableName` where it was `storageFactoryOptions: { tableName }`, and they answer a `database`:

  | before                                                                        | now                                                                                                  |
  | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
  | `migrate(view, db, { dialect })`, `autoMigrate(view, sink)`                   | `source.database.migrate(view)`                                                                      |
  | `pendingOf`, `drift`, `actualTypes`, `actualState`                            | `database.pending(view)`, `database.drift(view)`, `database.readSchema()`                            |
  | `planStep(step, tables, { actual, dialect })`, `applyStep(plan, db, dialect)` | `database.plan(step, view, schema)`, `database.apply(migration)`                                     |
  | `collapseChain(steps)`                                                        | `new StepChain(steps).collapse()`                                                                    |
  | `toTable(name, entity)`, `createTableSQL(table, 'pg')`                        | `new Table(name, entity)`, `table.createSQL(dialects.pg)`                                            |
  | `toTables(view, tableName)`, `generateSQL(view, { dialect: 'pg' })`           | `Tables.of(view, tableName).all`, `new MissingSchema(Tables.of(view).all, dialects.pg).statements()` |
  | `toSnakeCase`, `toTableName`                                                  | `SqlName.column`, `SqlName.table`                                                                    |
  | `createStorageFactory(db, options, dialect)`                                  | `source.storageFactory`                                                                              |

  `source.dialect` and `source.sink` are gone, and `storage.dbOf` with `storage.dialectOf` is `storage.databaseOf`. Two databases holding the same entity no longer share what was read of its column types.

- Updated dependencies [1a6fc45]
- Updated dependencies [0abcedf]
- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [3e37811]
  - @fougere/adapter-sql@0.35.0
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
- Updated dependencies [afed316]
  - @fougere/core@0.34.0
  - @fougere/adapter-sql@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [f177e3e]
- Updated dependencies [de09317]
- Updated dependencies [d92cc64]
- Updated dependencies [f25f575]
- Updated dependencies [4bcb80e]
- Updated dependencies [65216b3]
- Updated dependencies [71cba61]
- Updated dependencies [833e4ca]
- Updated dependencies [93fe6ba]
- Updated dependencies [34d9bd6]
- Updated dependencies [e6e3d65]
- Updated dependencies [efae65c]
- Updated dependencies [d9cd601]
- Updated dependencies [0c633ef]
- Updated dependencies [fac750a]
- Updated dependencies [aca6553]
- Updated dependencies [dd75015]
- Updated dependencies [310b2a8]
- Updated dependencies [43499a6]
- Updated dependencies [6375950]
- Updated dependencies [b23a505]
- Updated dependencies [a611dc2]
- Updated dependencies [d83e11e]
- Updated dependencies [8631b6b]
- Updated dependencies [2390750]
  - @fougere/core@0.33.0
  - @fougere/adapter-sql@0.33.0
  - @fougere/schema@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/adapter-sql@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.
- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.

### Patch Changes

- 07c6cdc: `this.client({ post: Post, author: Author })` in a repository is a read-only Kysely typed by those entities, all of the repository's own frond, for a join or a `group by`; `.$call(into(AuthorViews))` ends the query on a schema, dates and booleans converted. `this.client` is now a method: `this.client()` answers the raw instance. `this.output(PostCard)` answers rows typed as `PostCard`.
- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- a12e105: Every entry of `sources:` writes its `type`. An entry with none used to be SQLite once
  `@fougere/adapter-sql` was imported, and `{}` a SQLite file named `fougere.db` — a meaning that
  depended on what the config happened to import. It is refused now, naming the types the process
  answers: `sources.main has no \`type\`. This process answers sqlite, pg, mysql, mssql, d1.`

  Write `main: { type: 'sqlite', path: '.data/app.db' }`. The only default left is no `sources:` at
  all, which keeps the rows in memory and says so. `Sources.byConvention` is removed.

- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [4c0ebd2]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
- Updated dependencies [df73bcb]
- Updated dependencies [fde298a]
- Updated dependencies [5ccd265]
- Updated dependencies [dc92a2e]
- Updated dependencies [26f7987]
- Updated dependencies [aea7c71]
- Updated dependencies [5865037]
- Updated dependencies [faa1c8c]
- Updated dependencies [a55a925]
- Updated dependencies [5865037]
- Updated dependencies [ad92778]
- Updated dependencies [0afe4a9]
- Updated dependencies [54239a8]
- Updated dependencies [0550658]
- Updated dependencies [5f1c3ca]
- Updated dependencies [5b1ad11]
- Updated dependencies [5f1c3ca]
- Updated dependencies [a56d959]
- Updated dependencies [891a244]
- Updated dependencies [10df4b0]
- Updated dependencies [9d69fcd]
- Updated dependencies [fde298a]
- Updated dependencies [0275bea]
- Updated dependencies [4da370e]
- Updated dependencies [5f1c3ca]
- Updated dependencies [da26057]
- Updated dependencies [45cc8e5]
- Updated dependencies [4e7832e]
- Updated dependencies [e6b31be]
- Updated dependencies [aa2be0c]
- Updated dependencies [cf0fe1e]
- Updated dependencies [b4d449d]
- Updated dependencies [03ab24b]
- Updated dependencies [0a5871a]
- Updated dependencies [0361660]
- Updated dependencies [5865037]
- Updated dependencies [4e18215]
- Updated dependencies [31b9608]
- Updated dependencies [07c6cdc]
- Updated dependencies [5878426]
- Updated dependencies [4e18215]
- Updated dependencies [da26057]
- Updated dependencies [5865037]
- Updated dependencies [a281929]
- Updated dependencies [54239a8]
- Updated dependencies [dc4d3ac]
- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [3c28e93]
- Updated dependencies [85aff54]
- Updated dependencies [954f02e]
- Updated dependencies [dc4d3ac]
- Updated dependencies [d8c0f34]
- Updated dependencies [1f7d49b]
- Updated dependencies [97fbc58]
- Updated dependencies [08c7bc1]
- Updated dependencies [da26057]
- Updated dependencies [f22fcd4]
- Updated dependencies [6f0b370]
- Updated dependencies [8044dcd]
- Updated dependencies [e0666d0]
- Updated dependencies [6516404]
- Updated dependencies [2d67956]
- Updated dependencies [640b512]
- Updated dependencies [1ea472e]
- Updated dependencies [3b036de]
- Updated dependencies [fafb1a0]
- Updated dependencies [c2cc0fc]
- Updated dependencies [54239a8]
- Updated dependencies [6d694d1]
- Updated dependencies [4386639]
- Updated dependencies [5f1c3ca]
- Updated dependencies [3cbed8c]
- Updated dependencies [5ccd265]
- Updated dependencies [54239a8]
- Updated dependencies [f3226bb]
- Updated dependencies [475ee4f]
- Updated dependencies [bb84f1d]
- Updated dependencies [e0bba45]
- Updated dependencies [32923e6]
- Updated dependencies [6ec8e59]
- Updated dependencies [5865037]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [9cd7d45]
- Updated dependencies [a281929]
- Updated dependencies [4113cb3]
- Updated dependencies [5865037]
- Updated dependencies [460a5ff]
- Updated dependencies [59f4fff]
- Updated dependencies [a12e105]
- Updated dependencies [57ddbb7]
- Updated dependencies [e9a8641]
- Updated dependencies [9e17181]
- Updated dependencies [cc5048d]
- Updated dependencies [6743c50]
- Updated dependencies [999fe55]
- Updated dependencies [9d24851]
- Updated dependencies [b1b7ba4]
- Updated dependencies [b1b7ba4]
- Updated dependencies [a6ea665]
- Updated dependencies [2478927]
- Updated dependencies [d179658]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [28e9ba0]
- Updated dependencies [830a007]
- Updated dependencies [da26057]
- Updated dependencies [d4eab03]
- Updated dependencies [081f171]
- Updated dependencies [e6d62db]
- Updated dependencies [85aff54]
- Updated dependencies [34fbd31]
- Updated dependencies [089ebb9]
- Updated dependencies [4496a1f]
- Updated dependencies [4e18215]
- Updated dependencies [1835e30]
- Updated dependencies [cc5048d]
- Updated dependencies [6b84cec]
- Updated dependencies [f9b5837]
- Updated dependencies [0fff788]
- Updated dependencies [cc5048d]
- Updated dependencies [ae49d25]
- Updated dependencies [b3212a4]
- Updated dependencies [8ac4b4c]
- Updated dependencies [9ad8db7]
- Updated dependencies [891a244]
- Updated dependencies [ecc0021]
- Updated dependencies [da26057]
- Updated dependencies [67a8f84]
- Updated dependencies [7316e2f]
- Updated dependencies [771e703]
- Updated dependencies [b1b7ba4]
- Updated dependencies [6d9034d]
- Updated dependencies [c5f5791]
- Updated dependencies [dc4d3ac]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
- Updated dependencies [4287ac9]
- Updated dependencies [b1b7ba4]
  - @fougere/core@0.32.0
  - @fougere/schema@0.32.0
  - @fougere/adapter-sql@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/adapter-sql@0.31.0-alpha.1
- @fougere/core@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/adapter-sql@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-sql@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-sql@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/adapter-sql@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/adapter-sql@0.30.0-alpha.4
- @fougere/core@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/adapter-sql@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/adapter-sql@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/adapter-sql@0.30.0-alpha.1
- @fougere/core@0.30.0-alpha.1
- @fougere/schema@0.30.0-alpha.1

## 0.30.0-alpha.0

### Patch Changes

- Updated dependencies [4c0ebd2]
- Updated dependencies [aa2be0c]
- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [85aff54]
- Updated dependencies [2d67956]
- Updated dependencies [85aff54]
  - @fougere/schema@0.30.0-alpha.0
  - @fougere/core@0.30.0-alpha.0
  - @fougere/adapter-sql@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/adapter-sql@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/adapter-sql@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/adapter-sql@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.

### Patch Changes

- Updated dependencies [f1d2704]
- Updated dependencies [aea7c71]
- Updated dependencies [5f1c3ca]
- Updated dependencies [5b1ad11]
- Updated dependencies [5f1c3ca]
- Updated dependencies [10df4b0]
- Updated dependencies [9d69fcd]
- Updated dependencies [4da370e]
- Updated dependencies [5f1c3ca]
- Updated dependencies [97fbc58]
- Updated dependencies [08c7bc1]
- Updated dependencies [1ea472e]
- Updated dependencies [6d694d1]
- Updated dependencies [5f1c3ca]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [57ddbb7]
- Updated dependencies [9e17181]
- Updated dependencies [a6ea665]
- Updated dependencies [d4eab03]
- Updated dependencies [6b84cec]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
  - @fougere/core@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/adapter-sql@0.28.0-alpha.1

## 0.8.4-alpha.0

### Patch Changes

- Updated dependencies [df73bcb]
- Updated dependencies [26f7987]
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/adapter-sql@0.9.0-alpha.1
  - @fougere/schema@0.9.0-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/schema@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/schema@0.8.2-alpha.0

## 0.8.1-alpha.0

### Patch Changes

- @fougere/adapter-sql@0.8.1-alpha.0

## 0.8.0-alpha.0

### Patch Changes

- Updated dependencies [34fbd31]
- Updated dependencies [ae49d25]
  - @fougere/adapter-sql@0.8.0-alpha.0

## 0.7.0-alpha.0

### Patch Changes

- A descriptor is converted at the facade, and a schema circulates.

  `SchemaOrCard` had the four adapters announce they took either form, and `toTable`
  rebuilt the schema twice for the one nobody passed them — `boot/remote.ts` already
  converted at discovery, through `Card.fromDescriptor(…).toSchema()`. The adapters read
  `SchemaView`, and the union is gone from `@fougere/schema` with the two functions that
  only existed to collapse it, `schemaOf` and `fieldsOf`. The `schemaOf` of
  `@fougere/adapter-graphql`, which builds a `GraphQLSchema` from an app, is a different
  function and is untouched.

- Updated dependencies
- Updated dependencies
- Updated dependencies [7376ae7]
- Updated dependencies
- Updated dependencies
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1
  - @fougere/adapter-sql@0.6.0-alpha.1

## 0.6.0-alpha.0

### Minor Changes

- 8f390d0: A place rows live is a `Source`, and what realizes it is named in the config.

  **Four gestures, and the absence answers.** A `Source` states `storageFactory` (required),
  `migrate?`, `transacted?` and `close?`. What it is MADE OF is not there: `adapter/sql` keeps
  `dialect`, `db` and `sink` on its own `SqlSource`, reached by narrowing — the rule
  `Storage.client` already obeyed one level down. A source that hands out no transaction makes a
  `Together<[…]>` compensate instead of transacting, and the boot says which of the two it built,
  per frame.

  **The migration is the source's own gesture.** The router hands each source what lives there
  plus the names of what does not; a source knows its own engine. This fixes a real defect: every
  source was migrated as `'sqlite'`, the documented Postgres case included, because the router
  passed no dialect.

  **`source:` names the adapter.** `dialect` stays SQL's property, read by the only package that
  knows what it is worth — the shape `adapters:` already has on an entity. An adapter answers a
  name by registering at import, so nothing central lists them, and a name nothing answers is
  refused saying what this process does answer. The refusal "only `sqlite` resolves from a name"
  moved to `@fougere/adapter-sql`, where the reason is true.

  **Thirteen gestures from four.** `storageOver` derives the whole storage port from a `Rows`
  (`get`/`has`/`set`/`delete`/`all`/`client`). Measured on the Map realization: 14 lines of 140
  touched the store; the rest — pages, criteria, lifecycle stamps, the two refusals a `create`
  owes its caller — is the same wherever rows live. Writing a source is now four gestures, not
  thirteen.

  **Two new adapters.** `@fougere/adapter-memory` (rows in a Map, 37 lines, and the fallback an
  app with no `db` already ran on) and `@fougere/adapter-file` (one JSON per row, a directory per
  entity, `migrate` being a `mkdir`). They replace three divergent hand-written copies in the
  demos, each of which answered six of the thirteen gestures, forced the field name `id` and
  minted a uuid whatever the entity declared.

  **Renamed.** The cross-source reader a handler injects is `Reads`, not `Sources` — it is
  declared by `reads:` and reads over sources rather than being them. `ResolvedStorage.raw` and
  `.dialect` are gone: zero and one reader respectively.

- 6f08e19: An entity's rows live where the app says, and reading across those places is one query.

  **Several sources.** `sources:` names the places that are not the default one, and the
  entities that live there. An app with one database declares nothing and behaves exactly as
  before. A source may also be an engine the caller built, so a pool Fougere did not open is
  still a place rows can live.

  **Reading across them.** `@fougere/adapter-duckdb` is new: a frond that declares `reads:`
  receives a cross-source reader, and one SQL query spans what can be attached. Measured
  before it was written — attaching Postgres pushes the filter down over 100 000 rows, so a
  real database is queried where it is and never copied. It is not a query builder and never
  sits on the ordinary read path: at page size it is ~100× slower than two indexed reads.

  **Reading a set, not a row at a time.** `findByKeys` answers a Map, and its dual answers
  the rows that point at each key — both directions of a relation, each in one query. A
  GraphQL relation is now read once per page instead of once per row.

  **Writing a page.** `upsert` and `upsertAll` write the row or make the existing one look
  like this, in one statement. `Mirror(Shape)` builds on both: a local copy of rows that live
  somewhere this app cannot query, where the subclass supplies only the pull. A shape with no
  `updated()` field is refused at the declaration — a copy that cannot say when it was pulled
  reads exactly like live rows.

  **Breaking**

  - `shapeTypeOf` is no longer exported from `@fougere/schema`. It is internal machinery
    above the judge; `entitySourceOf` is what a consumer calls.
  - A field declaration is judged on all five axes rather than the shape alone, so a
    malformed `lifecycle`, `role` or `boundary` is refused at `entity()` instead of at the
    first call that trips over it. Declarations that were already correct are unaffected.
  - A named `format` predicate that no one registered is refused by name.

- 934d74d: Go to definition lands on the code, not on a `.d.ts`.

  Every package compiles with `declarationMap`, so each `.d.ts` shipped a map pointing at
  `../../src/…` — and `"files": ["dist"]` left that target behind. The map resolved to
  nothing, in every editor, for every consumer. `src` is published now.

  Measured on `@fougere/core`: 233 → 334 kB packed, 854 kB → 1.3 MB unpacked. That is still
  below `kysely` (1.7 MB), which the same install pulls in anyway. What it buys is that a
  reader who follows a symbol arrives in the commented source rather than in a stripped
  signature — and in this codebase the comments carry the reasoning.

### Patch Changes

- Updated dependencies [8f390d0]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
  - @fougere/adapter-sql@0.5.0
  - @fougere/schema@0.5.0

## 0.5.0-alpha.1

### Minor Changes

- 934d74d: Go to definition lands on the code, not on a `.d.ts`.

  Every package compiles with `declarationMap`, so each `.d.ts` shipped a map pointing at
  `../../src/…` — and `"files": ["dist"]` left that target behind. The map resolved to
  nothing, in every editor, for every consumer. `src` is published now.

  Measured on `@fougere/core`: 233 → 334 kB packed, 854 kB → 1.3 MB unpacked. That is still
  below `kysely` (1.7 MB), which the same install pulls in anyway. What it buys is that a
  reader who follows a symbol arrives in the commented source rather than in a stripped
  signature — and in this codebase the comments carry the reasoning.

### Patch Changes

- Updated dependencies [934d74d]
  - @fougere/adapter-sql@0.5.0-alpha.1
  - @fougere/schema@0.5.0-alpha.1

## 0.2.0-alpha.2

### Minor Changes

- 6f08e19: An entity's rows live where the app says, and reading across those places is one query.

  **Several sources.** `sources:` names the places that are not the default one, and the
  entities that live there. An app with one database declares nothing and behaves exactly as
  before. A source may also be an engine the caller built, so a pool Fougere did not open is
  still a place rows can live.

  **Reading across them.** `@fougere/adapter-duckdb` is new: a frond that declares `reads:`
  receives a cross-source reader, and one SQL query spans what can be attached. Measured
  before it was written — attaching Postgres pushes the filter down over 100 000 rows, so a
  real database is queried where it is and never copied. It is not a query builder and never
  sits on the ordinary read path: at page size it is ~100× slower than two indexed reads.

  **Reading a set, not a row at a time.** `findByKeys` answers a Map, and its dual answers
  the rows that point at each key — both directions of a relation, each in one query. A
  GraphQL relation is now read once per page instead of once per row.

  **Writing a page.** `upsert` and `upsertAll` write the row or make the existing one look
  like this, in one statement. `Mirror(Shape)` builds on both: a local copy of rows that live
  somewhere this app cannot query, where the subclass supplies only the pull. A shape with no
  `updated()` field is refused at the declaration — a copy that cannot say when it was pulled
  reads exactly like live rows.

  **Breaking**

  - TypeScript generation belongs to `EntityTypeSource` and `FacadeTypeSource`; the shape
    renderer stays private to the entity source.
  - A field declaration is judged on all five axes rather than the shape alone, so a
    malformed `lifecycle`, `role` or `boundary` is refused at `entity()` instead of at the
    first call that trips over it. Declarations that were already correct are unaffected.
  - A named `format` predicate that no one registered is refused by name.

### Patch Changes

- Updated dependencies [6f08e19]
  - @fougere/adapter-sql@0.2.0-alpha.2
  - @fougere/schema@0.2.0-alpha.2
