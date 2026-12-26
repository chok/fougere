# @fougere/schema-sql

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- ffa0bc2: `fougere check` names the driver a database needs and nobody installed, where it said "Nothing to report" of a project that could not start. It still opens nothing, and asks for no variable of the environment.
- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Minor Changes

- a61cfb5: `file()` listed twice writes to both files, where the last one alone was written. Lines are in the order they were written, and an error in a line keeps its message, its stack and its cause, where it was `{}`.

  Two requests of one visitor that write at the same time both keep what they wrote in the session. Its cookie lasts as long as the session, 30 days when nothing says, where it went with the browser.

  A call kept for later that fails says so, and one process alone makes it. Two containers no longer drive the same release, both being process 1.

  `update(id, change)` runs on D1: the row is written if it is still what was read, and read again otherwise.

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Minor Changes

- 02a30fd: Signing in through Google, GitHub or any OpenID Connect provider works: it always came back on an error page. So does the list of one's sessions. better-auth is 1.7: a provider under `oidc` is started at `/auth/sign-in/social` and comes back on `/auth/callback/<name>`, so its address changes where it is registered.

  A forgotten password can be reset: extend `AuthMailer`, which says what to send, and hand the class to `betterAuth({ mailer })`.

  An empty `secret` stops the start (`auth-secret-missing`). A field of the user marked `readOnly` travels with whoever is signed in: every call of theirs was refused.

  One address is one account. `AuthUser.email` and the token of a session are unique, so `fougere migrate` creates an index, and names the rows to settle first when two share an address.

  A sign-up that breaks halfway leaves nothing behind. Whoever visits stays signed in: the cookie is extended with the session. Sessions that cannot be read answer `SERVICE_UNAVAILABLE`, where the visitor used to be nobody. Under Express, the app reads the cookie itself when no middleware said who calls.

- ffb6469: `unique` and `index` are one thing in a database, an index over one column or several, created on a table that holds rows as on a new one. Fields unique together, `unique: [['a', 'b']]`, used to be left out of a table that already existed, without a word: two rows went in where one only may.

  An app does not start when its database lets in what an entity says is unique (`enrolments.student + course — not unique`): run `fougere migrate`. It names what is in the way before it touches anything: rows that share the value, or a text too long to be in an index on MySQL and SQL Server, which it shortens the column for otherwise. An index already there is recognized by its columns, whatever its name, and a frozen version may gain a `unique`.

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Minor Changes

- cc5b6f5: **`fougere add frond billing --entity Invoice` and `fougere add app next`** put one more piece in a project that exists. `fougere new` refuses inside one, where it wrote a second project in the first.

  **A command says what to type next.**

  - Outside a project, every command refuses and exits 1. `explain`, `check`, `migrate` and `dev` answered as if the project were empty.
  - `call` to a process that is not started names it, its address and the command that starts it, where it printed thirty lines of stack. A bug prints where it went through your files.
  - `call` corrects a name, as `explain` does, and says that nothing is kept once it wrote something in a project with no `sources:`, instead of at every command.
  - `migrate` marks a dropped column apart, with how many rows hold something in it. `--json` has them under `losses`.
  - `--help` is one form for every command, with an example.

  **`fougere dev` starts again when `fougere.config.ts` or `fronds.ts` changes**, and, once a database held it back, as soon as `fougere migrate` has run.

  `logs` and `load-test` look where the project answers: 4100 for its fronds, 3000 when it has an app. `load-test --json` writes no file.

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Minor Changes

- efde83b: **A `ref()` is kept by the database or by Fougere, and never by nobody.**

  - **On MySQL no reference was kept**: a row could name one that does not exist, and `onDelete` did nothing. On SQL Server, a table with a `ref()` could not be created. The column now has the type of the key it names, and MySQL is given a constraint.
  - The boot reads what the tables really keep. A reference added to a table that was there, or one whose table says something else of a deletion, is checked and carried out by Fougere, and the boot says which: `reference-not-in-database`. **This holds for the MySQL databases you already have.**
  - What a foreign key refuses is told as anywhere else, `customerId "nope" — no customer holds it`, on its field, or `2 order row(s) still point to this one`. It was an `Internal error`.

  **An entity with no `primary()` keeps its rows everywhere, and none of them is ever named.** On SQL, `delete('x')` of such an entity deleted **every row** and `update('x', …)` changed them all, the statement having no `where`. Both are now refused, `row-unnamed`, as is all that names one row, and a list may be read by page. In memory and in files, such a row could not be created; it can.

  `Source` may state `references(view)`, what its tables keep; without it, `enforces` is still believed.

  **What the server writes is not a caller's.** A `created()` or `updated()` field sent by a caller is refused, `Read-only`, as the docs, the types and the OpenAPI document say; it was written as sent. Code still writes it, through a repository or a fact. `Create<Post>` and `Update<Post>` no longer offer them.

  **An editor proposes the options of a word**, `text({ min, max, pattern })`, and `tsc` refuses one it does not take: `text({ mx: 3 })` compiled.

  **`fougere migrate` refuses a required field the rows already there cannot hold**, before it runs anything and in the plan too, naming the field and what to write: the engine's own words sent back to the same command, in a loop. On an empty table it is added, on SQLite as elsewhere.

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/schema@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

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

- 3e37811: An engine is a class: `Sqlite`, `Postgres`, `MySql` and `SqlServer` each say what they do their own way, where the name was compared in the DDL, the migration, the storage and the driver. `dialects.pg` answers its class, whose `returnsRows` was `supportsReturning`; `columnTypeFor(dialect, column, keyed)` is `dialect.columnType(column, keyed)`, and `compiler(name)` is `dialects[name].compiler`.

### Patch Changes

- 0abcedf: `list(text(), { default: [] })` migrates: a list or an object as a default stopped `fougere migrate` with `invalid immediate value`, on every engine.
- 78b58d3: - `diff` sees a field added under the name another one had before it was renamed, and one named like a member every object has, `constructor`. `fougere migrate` then says when it is required and has no default, and a second run no longer renames again.
  - `rename()` refuses two fields that would carry one name, naming both, where one of them was lost.
  - A list is refused where a row is expected: an empty one was read as a row with no field.
  - A field given as `undefined` to `create` or `update` is filled like one left out: `create({ id: undefined })` generates its id.
- a85bc9d: Two repairs found while `SqlStorage` was cut into its subjects:

  - A value repeated in a filter, `findAllBy({ label: ['a', 'a'] })` or `findAllByKeys('label', ['a', 'a'])`, no longer brings the rows where the field is empty.
  - On SQL Server, a transaction the engine ends in a deadlock answers `CONFLICT`, where the `ROLLBACK` sent after it failed and hid why. The row lock of `update(id, change)` is now tested on MySQL and SQL Server.

  `@fougere/core` exports the type `SelectOption`.

- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0

## 0.34.0

### Patch Changes

- afed316: `createAll` keeps its word on a large page: past what one statement may bind, its inserts share a transaction, where a conflict on the last one left the first ones in the table. D1 has no transaction, so a page that large is refused there.
- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- f177e3e: An app that does not start always says why the same way: every reason found, each with a code, what it is about and where to look. An entry of `fougere.config.ts`, a missing driver, two GraphQL types of one name or a value nothing sets used to be a sentence of their own over a stack.

  - `BootError` replaces `BootRefusal`. `error.reasons` holds the reasons as data, and `error.message` reads `Fougere cannot start: 2 reasons.` where it read `Fougere boot refused: …`.
  - `refusalOf(diagnostics, what)` is `BootError.refuse(diagnostics)`.
  - `ProtocolType.built` answers `Reason[]` where it answered sentences.

- d9cd601: One declaration now migrates and reads the same on the four engines, each run against a real server.

  - **SQL Server**: `list({ limit })` and `findBy` answer, a second `migrate` no longer fails on an index that exists, and a text with a `min` or a `max` creates its table.
  - **MySQL**: `migrate` failed on any `unique()` or `indexed()` field. A text's `max` counts characters, where it counted bytes.
  - **`unique()` is held by one index**, `<table>_<column>_idx`, where a fresh table got two. `createTableSQL` alone no longer writes it: `generateSQL` gives both statements. A database that already has the two keeps them; `<table>_<column>_key` can be dropped.
  - **A group of `index:`** is created by `migrate`, which only created the indexes of single fields.
  - **`integer` → `number`** is widened by a frozen step instead of refused.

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
  - @fougere/schema@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- df73bcb: A column carries the type its projections read, and `ColumnShape` is gone.

  `ColumnShape` was `Shape` restated weaker — `type?: string`, `format?: string` — and its
  only readers were the four `columnType` switches, each re-deriving what `Shapes.typeOf`
  answers. `ColumnDef.type` is a `ShapeType` now, posed once by `toTable`.

  `codecFor` takes that type rather than a shape, and its table is exhaustive: a type left
  out no longer compiles, where the old `switch` re-tested `format === 'date-time'` on its
  own. The four dialects keep their `switch` — a `default:` there decides ("everything else
  is text") rather than forgetting, and no engine tells a date apart from a string.

  The SQL emitted is unchanged: `date` and `choice` land in the same `default` branch that
  `string` landed in.

- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- 07c6cdc: `this.client({ post: Post, author: Author })` in a repository is a read-only Kysely typed by those entities, all of the repository's own frond, for a join or a `group by`; `.$call(into(AuthorViews))` ends the query on a schema, dates and booleans converted. `this.client` is now a method: `this.client()` answers the raw instance. `this.output(PostCard)` answers rows typed as `PostCard`.
- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

- dc4d3ac: A span for what a call ran, not only for the call.

  An operation's duration says how long it took, never where it went. `selfMs` separates what the
  op did from what it waited for, and a statement is a span of its own — so an N+1 is a number a
  test can refuse rather than a shape someone has to notice.

  `@fougere/testing` answers it two ways: `statementsOf` for what a call asked the database,
  `spansOf` for the shape of the call itself. The first refuses when `@fougere/adapter-sql` is
  absent, where the tracer degrades quietly — zero is what a passing assertion looks like, so an
  app observing nothing would turn that into a test that cannot fail.

  `trace(takers)` is now `tracing(takers)`, and it answers a pair rather than a middleware: a
  statement is not dispatched, so nothing calls a middleware around a query, and both doors need
  the same table. **This is a rename, and the old name is gone.**

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.
- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- e0bba45: An auth provider is an extension, and its rows live in a frond.

  `betterAuth()` returns an `Extension` that brings a frond named `auth` — `session`,
  `account`, `verification`, and `user` when the app names none — and registers its runtime
  under `AUTH` in its `up`. Its writes now go through the frond's guarded storages, and its
  tables migrate with every other frond's.

  Gone with the slot: `CreateAppOptions.auth` and `.db`, `App.auth`, `AuthConfig`,
  `AuthContext`, `SourceView.auth`, and `AuthRuntime.entities`/`.storages` — a host reads the
  runtime with `authOf(app)` (`@fougere/app`) and a storage with `app.storageFor('session')`.
  `fougere.config.ts` keeps `auth: betterAuth({ … })`. The default user's class is now named
  `User`, so its table is `users` rather than `auth_users`.

  Under Nuxt the provider never reached the app: the config crosses into the generated plugin
  as JSON, and a provider made of functions was dropped there, so every `/auth/*` answered
  `Auth not configured`. The plugin now imports it from the config file (`configFileIn`,
  `@fougere/core/node`).

- a12e105: Every entry of `sources:` writes its `type`. An entry with none used to be SQLite once
  `@fougere/adapter-sql` was imported, and `{}` a SQLite file named `fougere.db` — a meaning that
  depended on what the config happened to import. It is refused now, naming the types the process
  answers: `sources.main has no \`type\`. This process answers sqlite, pg, mysql, mssql, d1.`

  Write `main: { type: 'sqlite', path: '.data/app.db' }`. The only default left is no `sources:` at
  all, which keeps the rows in memory and says so. `Sources.byConvention` is removed.

- b1b7ba4: Breaking: `primary()` generates a UUIDv7 — `cuid2` cost about 90 µs an id — stored as `uuid` on Postgres, as is every `ref()` to it. A table made before keeps its key as `text`, and the boot refuses it by name: convert the column, or keep `primary({ generate: 'cuid2' })`. A project that froze its schema freezes again. Table and route names share one pluralization (`categorys` is now `categories`), and a `bigint` column reads back as a number.
- a6ea665: `kysely` is a dependency of `@fougere/adapter-sql`, no longer a peer: an app installs the adapter and the driver of its engine, nothing else. The oclif and frond starters stop listing it, and the oclif starter no longer installs `better-sqlite3`.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
- 34fbd31: A criterion can compare. `where` knew equality and membership, while nearly everything
  worth filtering on is a range — land over 1 500, price under 400 000, built after 1900 —
  and the only way out was `storage.client`, the path with no judge and no codecs.

  `gte`, `lte`, `gt`, `lt`, `ne`, `between`, `contains`, `notIn` and `isNull`. `eq` and `in`
  are deliberately absent: a bare value already means equality and an array already means
  membership, and a second spelling would make one criterion sayable two ways.

  A comparison is told from a value that IS an object by the FIELD, never by the criterion:
  `json()` admits any shape, so reading the criterion would make a stored object
  unfilterable the day its keys happened to spell an operator. Both realizations compile it
  — SQL and the store the memory and file adapters derive from — and a misspelled comparison
  is refused rather than dropped.

- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- cc5048d: Under Bun, a `sqlite` source opens with `bun:sqlite`: `better-sqlite3`'s native binding crashes Bun.
- ae49d25: A migration says what it declined to change. The pass is additive by design — it creates
  what is missing and never touches a column that exists — which is a promise worth keeping
  and a silence worth breaking: relax a `required` field and the table keeps its NOT NULL,
  so the write fails on a row, in production, long after the boot that could have named it.
  Measured twice on a real app, once as `CHECK constraint failed` and once as `NOT NULL
constraint failed`, both with a green boot.

  `Source.migrate` may now answer with what it found, and the boot voices it — the shape
  `seeding(report)` already had. `SchemaState` stays a set of names on purpose: `done()`
  reads it to decide whether a frozen step was applied, and a wider one would make a
  replayed migration answer wrong.

- b1b7ba4: A row changed from what it holds: `update(id, (row) => …)` reads and writes it with no other write in between (`FOR UPDATE` on Postgres and MySQL), and `updateByKeys(ids, change)` holds a whole set at once, in key order, so two blocks taking the same rows cannot cross. Writers wait their turn per key in the process, which Postgres does not keep. `createAll(inputs)` writes a set in one statement, and so does `updateByKeys` on Postgres. A deadlock the engine breaks answers `CONFLICT`.

### Patch Changes

- dc92a2e: Following `endCursor` reads every row once: a page without `orderBy` comes out by key, in memory and in SQL, where rows came out as written and `after` skipped those whose key was smaller. A page `orderBy` sorts hands no `endCursor`, since `after` refuses to follow it, and neither does a list nothing pages.
- a55a925: `Format` writes the JSON Schema, so an axis states its keys and never a document.

  `Format.of('axis/lifecycle').key('create', …).closed()` produces the `$id`, the `$ref`, the
  `$defs` and the closing; `LIFECYCLE_FORMAT`, `ROLE_FORMAT`, `BOUNDARY_FORMAT` and the adapter's
  `adapter.schema.json` are gone with the literals they held. An object closes with
  `propertyNames`, so an unknown key is refused under its own name and the message lists the legal
  ones: `lifecycle.craete: Instance does not match any of ["create","update"]`.

- 4e7832e: What a handler writes is judged by the validator that judges what a caller sends (`InputValidator`, with `byServer: true`): `create`, `createAll`, `upsert` and `upsertAll` refuse a row missing a required field, naming it, and an `undefined` in `update` is no change. Memory and files used to keep the incomplete row, and to erase the field set to `undefined`, where a SQL engine refused the first and ignored the second. An `update` that changes nothing answers the row on SQL, where it was a syntax error. `Crud` holds its repository as `this.repository`, where it was `this.rows`.
- cf0fe1e: An adapter states in its `package.json` (`sideEffects`) the entry an app imports for its effect and
  the file that registers, so a bundler keeps `import '@fougere/adapter-sql'`. `@fougere/nuxt` no longer
  reads the config with TypeScript to keep it, and `packagesImportedBy` is gone. A third party's adapter
  states its own `sideEffects`.
- 5878426: A question to the rows answers alike in memory and in SQL, case in `contains` apart: `after` pages by the key in memory too, where it handed the first page again; `null` is read as a value by `ne`, `notIn`, an equality and a list; `%` and `_` are searched as characters; a date is compared by its instant, where `where: { at: date }` answered every row; `limit: 0` answers none. `after` with `orderBy`, and an `order` other than `asc` or `desc`, are refused.
- 32923e6: An axis answers questions, and keeps no member to answer for it.

  `Role`, `Lifecycle` and `Boundary` no longer declare `implements RoleRules` /
  `LifecycleRules` / `BoundaryRules`, which was what forced their members public. Nothing
  was annotating a `Role` as a `RoleRules`, but `readOnly()` and `writeOnly()` were writing
  a JUDGE into `field.boundary` through the structural match: `Boundary.with` becomes
  `Boundary.declaring` and returns the declaration, the dual of `Boundary.declared`.

  Two questions a caller was asking by hand now exist. `Role.isRelation` answers either
  kind — `@fougere/cli` and `@fougere/testing` were reading `.relation` for it — and
  `Role.onDelete` completes `target`. `Lifecycle.stampedAtCreate` is what `Visibility.input`
  and `applyCreate` were spelling as `create === 'now'`; `stampedOnce` now derives from it.

  `Schema.fields`, `.adapters` and `.opts` are gone. They were a second spelling of
  `getFields()` / `getAdapters()` / `getOpts()` that `SchemaConstructor` never declared, so
  no consumer could reach them in TypeScript. `SchemaView` is the contract, unchanged.

  `Bundle.fromSchemas` was building a whole card per entry to read one title; `Card.titleOf`
  answers it, and a derivation still reports the name it was cut from.

- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- b1b7ba4: Kysely 0.29.
- 830a007: An axis states its format as a JSON Schema, and one door onto the engine reads every one.

  `AdapterFieldValidator` is gone: `JsonSchemaValidator` judges a field's value, a declaration and
  an adapter's entries, and `JsonSchema` names the type a format has. `role`, `lifecycle`,
  `boundary` and `meta` state their format beside their type, so the validators written by hand
  are gone with the messages that copied the token lists. A card is refused at `new Field`, like
  a declaration, so `admitWire` and `oneOfTokens` are gone too. A refusal carries the engine's
  message, and a key an axis does not read is refused: `lifecycle: { craete: 'now' }` used to pass.

  `FIELD_FORMAT` composes the four keys into one document: each format carries its own `$id`, is
  held whole in `$defs` and cited by `$ref`, and `propertyNames` lists the legal keys — so a key
  nothing states is refused, where it used to be dropped in silence. A value JSON cannot hold, a
  function for instance, is refused with its path rather than thrown past the caller.

- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [4c0ebd2]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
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

## 0.31.0-alpha.1

### Patch Changes

- @fougere/core@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/core@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/core@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/core@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Minor Changes

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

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

## 0.29.0-alpha.3

### Minor Changes

- Breaking: `primary()` generates a UUIDv7 — `cuid2` cost about 90 µs an id — stored as `uuid` on Postgres, as is every `ref()` to it. A table made before keeps its key as `text`, and the boot refuses it by name: convert the column, or keep `primary({ generate: 'cuid2' })`. A project that froze its schema freezes again. Table and route names share one pluralization (`categorys` is now `categories`), and a `bigint` column reads back as a number.
- A row changed from what it holds: `update(id, (row) => …)` reads and writes it with no other write in between (`FOR UPDATE` on Postgres and MySQL), and `updateByKeys(ids, change)` holds a whole set at once, in key order, so two blocks taking the same rows cannot cross. Writers wait their turn per key in the process, which Postgres does not keep. `createAll(inputs)` writes a set in one statement, and so does `updateByKeys` on Postgres. A deadlock the engine breaks answers `CONFLICT`.

### Patch Changes

- Kysely 0.29.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/core@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- a6ea665: `kysely` is a dependency of `@fougere/adapter-sql`, no longer a peer: an app installs the adapter and the driver of its engine, nothing else. The oclif and frond starters stop listing it, and the oclif starter no longer installs `better-sqlite3`.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.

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
- Updated dependencies [d4eab03]
- Updated dependencies [6b84cec]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
  - @fougere/core@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1

## 0.8.4-alpha.0

### Minor Changes

- df73bcb: A column carries the type its projections read, and `ColumnShape` is gone.

  `ColumnShape` was `Shape` restated weaker — `type?: string`, `format?: string` — and its
  only readers were the four `columnType` switches, each re-deriving what `Shapes.typeOf`
  answers. `ColumnDef.type` is a `ShapeType` now, posed once by `toTable`.

  `codecFor` takes that type rather than a shape, and its table is exhaustive: a type left
  out no longer compiles, where the old `switch` re-tested `format === 'date-time'` on its
  own. The four dialects keep their `switch` — a `default:` there decides ("everything else
  is text") rather than forgetting, and no engine tells a date apart from a string.

  The SQL emitted is unchanged: `date` and `choice` land in the same `default` branch that
  `string` landed in.

### Patch Changes

- 32923e6: An axis answers questions, and keeps no member to answer for it.

  `Role`, `Lifecycle` and `Boundary` no longer declare `implements RoleRules` /
  `LifecycleRules` / `BoundaryRules`, which was what forced their members public. Nothing
  was annotating a `Role` as a `RoleRules`, but `readOnly()` and `writeOnly()` were writing
  a JUDGE into `field.boundary` through the structural match: `Boundary.with` becomes
  `Boundary.declaring` and returns the declaration, the dual of `Boundary.declared`.

  Two questions a caller was asking by hand now exist. `Role.isRelation` answers either
  kind — `@fougere/cli` and `@fougere/testing` were reading `.relation` for it — and
  `Role.onDelete` completes `target`. `Lifecycle.stampedAtCreate` is what `Visibility.input`
  and `applyCreate` were spelling as `create === 'now'`; `stampedOnce` now derives from it.

  `Schema.fields`, `.adapters` and `.opts` are gone. They were a second spelling of
  `getFields()` / `getAdapters()` / `getOpts()` that `SchemaConstructor` never declared, so
  no consumer could reach them in TypeScript. `SchemaView` is the contract, unchanged.

  `Bundle.fromSchemas` was building a whole card per entry to read one title; `Card.titleOf`
  answers it, and a derivation still reports the name it was cut from.

- Updated dependencies [26f7987]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/schema@0.9.0-alpha.1
  - @fougere/core@0.9.0-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/core@0.8.3-alpha.0
  - @fougere/schema@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/core@0.8.2-alpha.0
  - @fougere/schema@0.8.2-alpha.0

## 0.8.1-alpha.0

### Patch Changes

- Updated dependencies [9d24851]
  - @fougere/core@0.8.1-alpha.0

## 0.8.0-alpha.0

### Minor Changes

- 34fbd31: A criterion can compare. `where` knew equality and membership, while nearly everything
  worth filtering on is a range — land over 1 500, price under 400 000, built after 1900 —
  and the only way out was `storage.client`, the path with no judge and no codecs.

  `gte`, `lte`, `gt`, `lt`, `ne`, `between`, `contains`, `notIn` and `isNull`. `eq` and `in`
  are deliberately absent: a bare value already means equality and an array already means
  membership, and a second spelling would make one criterion sayable two ways.

  A comparison is told from a value that IS an object by the FIELD, never by the criterion:
  `json()` admits any shape, so reading the criterion would make a stored object
  unfilterable the day its keys happened to spell an operator. Both realizations compile it
  — SQL and the store the memory and file adapters derive from — and a misspelled comparison
  is refused rather than dropped.

- ae49d25: A migration says what it declined to change. The pass is additive by design — it creates
  what is missing and never touches a column that exists — which is a promise worth keeping
  and a silence worth breaking: relax a `required` field and the table keeps its NOT NULL,
  so the write fails on a row, in production, long after the boot that could have named it.
  Measured twice on a real app, once as `CHECK constraint failed` and once as `NOT NULL
constraint failed`, both with a green boot.

  `Source.migrate` may now answer with what it found, and the boot voices it — the shape
  `seeding(report)` already had. `SchemaState` stays a set of names on purpose: `done()`
  reads it to decide whether a frozen step was applied, and a wider one would make a
  replayed migration answer wrong.

### Patch Changes

- Updated dependencies [6ec8e59]
- Updated dependencies [2478927]
- Updated dependencies [525b53e]
- Updated dependencies [34fbd31]
- Updated dependencies [089ebb9]
- Updated dependencies [f9b5837]
- Updated dependencies [ae49d25]
- Updated dependencies [6d9034d]
- Updated dependencies [c5f5791]
- Updated dependencies [4287ac9]
  - @fougere/core@0.8.0-alpha.0

## 0.7.0-alpha.0

### Minor Changes

- An adapter states the format of its entry, as data.

  The level below a field name had no judge: `adapter/sql` read it with `?.` and degraded
  in silence on a typo. `adapter/sql/src/adapter.schema.json` is that format, imported with
  `with { type: 'json' }`, and `SqlField` is derived from it. `AdapterFieldValidator` takes
  a format and refuses what it does not admit, where the adapter READS — at `toTable`, not
  at `entity()`, which runs at its own module's evaluation. `EntityAdapterSet` owns the two
  levels an entry is addressed by, adapter name then field name, and always exists, so
  `getAdapters()` is never `undefined`.

### Patch Changes

- A descriptor is converted at the facade, and a schema circulates.

  `SchemaOrCard` had the four adapters announce they took either form, and `toTable`
  rebuilt the schema twice for the one nobody passed them — `boot/remote.ts` already
  converted at discovery, through `Card.fromDescriptor(…).toSchema()`. The adapters read
  `SchemaView`, and the union is gone from `@fougere/schema` with the two functions that
  only existed to collapse it, `schemaOf` and `fieldsOf`. The `schemaOf` of
  `@fougere/adapter-graphql`, which builds a `GraphQLSchema` from an app, is a different
  function and is untouched.

- 7376ae7: A composite unique constraint belongs to the schema it constrains, not to each of its
  members.

  `FieldGroup` and `Unique` are gone from the public surface. A field carries
  `role.unique` as a boolean, read through `Role.of(field).isUnique`; a group spanning
  several fields lives once in `SchemaConstraints`, answered by `getUnique()` as before.
  The wire format is unchanged in both directions, pinned byte for byte by the v1 fixtures.

  With the sentinel gone — `unique()` no longer writes an empty group waiting to learn its
  key — `FieldGroup.isSelf`, `resolvedOn`, `Role.resolvedOn` and `Field.rename` had nothing
  left to do.

- Six guarantees the code declared and did not hold.

  `output(schema)` filtered nothing on the memory frame — `storageOver` now applies the
  scope SQL puts in its SELECT, on both realizations. A composition read the DEFAULT
  source's transaction for every source; `transacts(source)` answers for the one the work
  runs in, so a frame whose own engine has transactions is no longer compensated. A refused
  ascent released nothing the boot had taken: `onDispose` is handed over before the ascent,
  since the caller never receives the app that would carry it back. `StorageGuard` skipped
  `upsert` and `upsertAll` and handed on the value it had not parsed. A migrated table
  promised less than a fresh one — `changeSQL` states `notNull()` whether or not a default
  fills the column, and `delta` proposes the UNIQUE index a live table never read. And the
  data layer travels as ONE subject, `FougereServerConfig.storage`, which naming a few of
  its members had left `transacted` and `close` behind, under Nuxt only.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [7376ae7]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1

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

- 5076973: One frond, five hosts — and the declarations that did not keep their promise are gone.

  **Five hosts, one frond, byte-identical.** The half of a Nuxt app that was never Nuxt now
  lives in `@fougere/app`, and each UI framework gets its own package: `@fougere/react`,
  `@fougere/svelte`, `@fougere/next`, plus `@fougere/vite` — one plugin serving three hosts.
  Express joins as an adapter, being the one host that is not Web-standard. The same frond
  runs under all of them without a line changed.

  **Breaking**

  - `@fougere/container-fougere` is gone. Its implementation moved into `@fougere/container`,
    which now exports `createContainer` alongside the `Container` type. The port never had a
    second adapter, and the scan knows the graph before boot, so what was left to bind late is
    a Map, a scope and a resolver of last resort. Update the import and drop the dependency.
  - `auto()` is now `created()`. Its dual `updated()` is literally built on it and names its
    moment; this one said "the server fills it" without saying when. Every template already
    spelled it `createdAt: auto()`.
  - `validateFields(fields, input, opts)` — the `pathPrefix` parameter is removed, so `opts`
    moves from the fourth position to the third. Every caller passed `''`: it was a parameter
    for a recursion nobody wrote, and it made the code read as if nested paths were handled.
  - A named boundary codec that no one registered now **throws** instead of converting as
    identity. A frond declaring `{ decode: 'celsius' }` against a consumer that never called
    `registerDecoder` used to receive the value unconverted while the card said otherwise. One
    axis, two spellings, one failure mode — the alias form already threw.
  - `OperationOverride.policy` is removed from `frond.config.ts`'s type. It had no reader at
    all, so setting it did nothing, silently.
  - `graphql` and `@pothos/core` are optional peers of `@fougere/app` rather than dependencies:
    an app that serves no GraphQL no longer installs them.
  - An adapter is published by the app, not mounted by the host.
  - Express surfaces are middlewares, because that is what an Express app speaks.

  **Fixed**

  - `@fougere/nuxt` declares the `h3` its runtime has always imported — seven imports across six
    server files, resolvable from nothing but Nitro's build.
  - `@fronds/<name>` resolves in the scan: two entry points were loading a neighbour's sources
    without the alias map.
  - A `list` op reaches GraphQL with its pagination arguments, and `required` no longer demands
    what the facade refuses.
  - `count` applies its own filter; the identity card reports an operation's overridden kind.
  - `presenterFor` is the dual `facadeFor` already had.
  - An operation's doc sentence now reaches both REST and GraphQL, instead of being dropped in
    each adapter's narrowed view of the same contract.
  - `dispose()` disposes: it used to clear the registry while its own doc promised to release
    the singletons it held, and `await using app` routed straight to it. Failures are collected
    rather than swallowed at the first one.

  **Also**

  Keywords so an adapter is found by the library it adapts; one id generator instead of two
  majors of it; and a mechanical floor in CI — oxlint, knip and v8 coverage, recorded rather
  than gated.

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.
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

- 8f21270: Nothing downloads or compiles when you install.

  `better-sqlite3` moves to 13, which carries its prebuilt binaries inside the tarball
  (`prebuilds/darwin-arm64.node`, `linux-x64`, `linuxmusl`, `win32-arm64`, …). Version 12
  fetched one at install time through `prebuild-install`, a package that is no longer
  maintained and that printed a deprecation warning on every `create fougere`.

  Measured on a bare install: no deprecation line, no `build/` directory, no `node-gyp`, no
  Python, 9.6 s — and it works offline, which the download never did.

  The scaffold templates move with it, since that is where a new app met the warning.

- Updated dependencies [8f390d0]
- Updated dependencies [b1e1133]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
  - @fougere/core@0.5.0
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

- Updated dependencies
- Updated dependencies [934d74d]
  - @fougere/core@0.5.0-alpha.1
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
  - @fougere/schema@0.2.0-alpha.2

## 0.2.0-alpha.1

### Patch Changes

- Nothing downloads or compiles when you install.

  `better-sqlite3` moves to 13, which carries its prebuilt binaries inside the tarball
  (`prebuilds/darwin-arm64.node`, `linux-x64`, `linuxmusl`, `win32-arm64`, …). Version 12
  fetched one at install time through `prebuild-install`, a package that is no longer
  maintained and that printed a deprecation warning on every `create fougere`.

  Measured on a bare install: no deprecation line, no `build/` directory, no `node-gyp`, no
  Python, 9.6 s — and it works offline, which the download never did.

  The scaffold templates move with it, since that is where a new app met the warning.

- Updated dependencies
  - @fougere/schema@0.2.0-alpha.1

## 0.2.0-alpha.0

### Minor Changes

- 5076973: One frond, five hosts — and the declarations that did not keep their promise are gone.

  **Five hosts, one frond, byte-identical.** The half of a Nuxt app that was never Nuxt now
  lives in `@fougere/app`, and each UI framework gets its own package: `@fougere/react`,
  `@fougere/svelte`, `@fougere/next`, plus `@fougere/vite` — one plugin serving three hosts.
  Express joins as an adapter, being the one host that is not Web-standard. The same frond
  runs under all of them without a line changed.

  **Breaking**

  - `@fougere/container-fougere` is gone. Its implementation moved into `@fougere/container`,
    which now exports `createContainer` alongside the `Container` type. The port never had a
    second adapter, and the scan knows the graph before boot, so what was left to bind late is
    a Map, a scope and a resolver of last resort. Update the import and drop the dependency.
  - `auto()` is now `created()`. Its dual `updated()` is literally built on it and names its
    moment; this one said "the server fills it" without saying when. Every template already
    spelled it `createdAt: auto()`.
  - `validateFields(fields, input, opts)` — the `pathPrefix` parameter is removed, so `opts`
    moves from the fourth position to the third. Every caller passed `''`: it was a parameter
    for a recursion nobody wrote, and it made the code read as if nested paths were handled.
  - A named boundary codec that no one registered now **throws** instead of converting as
    identity. A frond declaring `{ decode: 'celsius' }` against a consumer that never called
    `registerDecoder` used to receive the value unconverted while the card said otherwise. One
    axis, two spellings, one failure mode — the alias form already threw.
  - `OperationOverride.policy` is removed from `frond.config.ts`'s type. It had no reader at
    all, so setting it did nothing, silently.
  - `graphql` and `@pothos/core` are optional peers of `@fougere/app` rather than dependencies:
    an app that serves no GraphQL no longer installs them.
  - An adapter is published by the app, not mounted by the host.
  - Express surfaces are middlewares, because that is what an Express app speaks.

  **Fixed**

  - `@fougere/nuxt` declares the `h3` its runtime has always imported — seven imports across six
    server files, resolvable from nothing but Nitro's build.
  - `@fronds/<name>` resolves in the scan: two entry points were loading a neighbour's sources
    without the alias map.
  - A `list` op reaches GraphQL with its pagination arguments, and `required` no longer demands
    what the facade refuses.
  - `count` applies its own filter; the identity card reports an operation's overridden kind.
  - `presenterFor` is the dual `facadeFor` already had.
  - An operation's doc sentence now reaches both REST and GraphQL, instead of being dropped in
    each adapter's narrowed view of the same contract.
  - `dispose()` disposes: it used to clear the registry while its own doc promised to release
    the singletons it held, and `await using app` routed straight to it. Failures are collected
    rather than swallowed at the first one.

  **Also**

  Keywords so an adapter is found by the library it adapts; one id generator instead of two
  majors of it; and a mechanical floor in CI — oxlint, knip and v8 coverage, recorded rather
  than gated.

### Patch Changes

- Updated dependencies [5076973]
  - @fougere/schema@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/schema@0.1.0-alpha.0
