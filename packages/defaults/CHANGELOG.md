# @fougere/runtime

## 0.41.0

### Minor Changes

- cf37b3c: `Fact<T>` is `Event<T>`: what `Emit<T>` announces is read under the word everybody uses. Replace `Fact` by `Event` in the imports and in the signatures; a file that also imports an entity named `Event` renames one of the two at the import.

  The word moves everywhere it was written: `facts` on the identity card is `events`, a binding is `{ kind: 'event', eventName }`, the refusal is `event-contract-ambiguous`. A card is written in format `1.0`, so a process of an earlier version and one of this version refuse each other: deploy them together, and run `fougere sync` again.

  What `app.observe` hands over is a `DispatchTransition` or a `DoorTransition`, where it was a `DispatchEvent` or a `DoorEvent`.

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/compiler@0.41.0
  - @fougere/adapter-memory@0.41.0
  - @fougere/transport-http@0.41.0
  - @fougere/container@0.41.0

## 0.40.0

### Patch Changes

- ffa0bc2: `fougere check` names the driver a database needs and nobody installed, where it said "Nothing to report" of a project that could not start. It still opens nothing, and asks for no variable of the environment.
- 3d0fde8: A row in a file is replaced at once: who reads it while it is written gets the row before or the row after, where it got an error, and a process stopped halfway leaves the row whole. A file somebody named, `été.json` or `mon article.json`, is a row like another, where one of them failed the whole list. A row that does not say its key has the one its file is named after. A file that cannot be read is named.

  A row read from memory is the reader's own: changing a list or an object in it changes what is kept once `update` says so, as with a database.

  A link in front of REST may answer `304`. DuckDB opens a path with an apostrophe. A source that lists only `values:` sits beside the one that holds the rows, with no `rows: []` to write.

- Updated dependencies [ffa0bc2]
- Updated dependencies [3d0fde8]
  - @fougere/core@0.40.0
  - @fougere/adapter-memory@0.40.0
  - @fougere/compiler@0.40.0
  - @fougere/transport-http@0.40.0
  - @fougere/container@0.40.0

## 0.39.0

### Minor Changes

- 84a1870: Sources that opened are closed when another does not, and when one refuses to close the others still do: a host retrying its start at each request no longer leaves a connection behind each time.

  The terminal, the hosts and `fougere check` hand `createApp` the same options, written once (`ProcessOptions`). `declaresStorage` is gone, nothing called it.

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/compiler@0.39.0
  - @fougere/core@0.39.0
  - @fougere/transport-http@0.39.0
  - @fougere/adapter-memory@0.39.0
  - @fougere/container@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/adapter-memory@0.38.0
  - @fougere/compiler@0.38.0
  - @fougere/transport-http@0.38.0
  - @fougere/container@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/adapter-memory@0.37.0
  - @fougere/compiler@0.37.0
  - @fougere/transport-http@0.37.0
  - @fougere/container@0.37.0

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

- 1bc0272: **`fougere check` says everything the app would refuse to start on.** It said `Nothing to report` of a project `fougere dev` refused. It starts nothing and opens no database, so it runs in a CI with no variable set. Expect it to report on projects where it was silent. `bootRefusals(options)` is the same reading for a boot of your own.

  **The admin panel, for whoever uses it a whole week:**

  - A date typed in a form is saved. It was refused for having no zone; it is now the one of whoever types, here and in `useFormFor`.
  - What a project adds to its `User`, a `role`, comes back with the session, so the `check` of the docs lets an administrator in. A sign-up may never send it.
  - Somebody signed in who may not enter reads who they are signed in as, and may sign in as someone else. The form stayed there, without a word.
  - A session that ends while somebody types opens the sign-in over the page, and what was typed is kept.
  - Deleting several rows asks first, then says how many were refused and why.
  - A `writeOnly()` field says, where it is edited, that its value is not shown and would be replaced.
  - **A name in `resources` that the app does not have refuses the start**, `admin-name-unknown`. It changed nothing, in silence.
  - Without a class that extends `Admin`, the start says which one to write and where.

  **`fougere call order.create --help` lists the references**, `--customer-id`: they were required and unnamed.

  **A word that admits nothing is refused**: `text({ min: 120, max: 1 })`.

### Patch Changes

- bdf1e82: **`observability()` is the whole of it**: where it sends is the environment's, by the variables OpenTelemetry names.

  ```bash
  OTEL_EXPORTER_OTLP_ENDPOINT=https://ingest.eu.signoz.cloud
  OTEL_EXPORTER_OTLP_HEADERS=signoz-ingestion-key=…
  ```

  - `service`, `otlp`, `onError` and `flushMs` are gone. A collector that asks for a key can be reached, which none could; each process is called by its own name, where every one was `fougere`; and a collector that is lost is told once, with what to check, then once when it is back.
  - The order of `platform:` says nothing any more: with `log()` first, as the docs wrote it, the lines of a call lost their trace.
  - A trace carries the message and the stack of what broke, and `fougere.self_ms`; a log line carries them too. The code of an error is `fougere.error.code` in a trace as in a metric.

  **The figures it is read for were wrong, and it could hold up the app it watches.**

  - **`selfMs` leaves out the operations an operation called**, and not its statements alone: one that only waits for others now reads almost none, and two calls made together are waited for once. `fougere.operation.self` drops on a dashboard you already have.
  - **`sample` sends what it keeps.** Every trace left, whatever the share. The metrics still count every call.
  - **A call between two processes tells its two ends apart**, `fougere.crossing` being `sent` or `received`: both counted it, so a total over processes was too high. Leave `sent` out of it.
  - A release no longer waits for a collector that never answers, beyond 5 seconds, and a batch is not sent while the one before is on its way.
  - Two apps of one process no longer receive each other's statements, and a frond an extension brought is no longer reported as running elsewhere.

  `tracing`, `metrics`, `otlp`, `logs`, `currentSpan` and `registerFlush` are no longer exported. A package that measures finds `Tracer` under `@fougere/observability/tracing`.

  `@fougere/core`: `app.within(context)` runs every call inside what an extension opens, whatever the order of the others, and `app.name` is what a process is called, given by its host (`createApp({ name })`).

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/adapter-memory@0.36.0
  - @fougere/compiler@0.36.0
  - @fougere/transport-http@0.36.0
  - @fougere/container@0.36.0

## 0.35.2

### Patch Changes

- 9f2bcf9: **Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/compiler@0.35.2
  - @fougere/adapter-memory@0.35.2
  - @fougere/transport-http@0.35.2
  - @fougere/container@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/transport-http@0.35.1
  - @fougere/core@0.35.1
  - @fougere/adapter-memory@0.35.1
  - @fougere/compiler@0.35.1
  - @fougere/container@0.35.1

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

### Patch Changes

- 0e29cf9: **The admin panel is served by the app.** `fronds: { admin: { extends: '@fougere/admin' } }` and a class extending `Admin`, which says who may enter, are the whole of it: `/admin` answers in every host, and the project installs neither React nor a bundler. The lists have a search and filters, name a row where they printed its key, and an operation is asked every parameter it takes, on the row or above the list.

  - `<FougereAdmin>` stays, from `@fougere/admin/react`: `extensions` is `resources`, `resourceComponents` is `pages`. The facets, the editorial dashboard and its widgets, the topology page, `@fougere/admin/frond` and `AdminAccess` are gone; the `Shape` tab of `@fougere/calls` draws the fronds.
  - `fougere new --app admin` is gone with the app it wrote.
  - **An extension may answer under a path** in every host, `mount: { path, answer }`. The sign-in of `@fougere/auth-better` is one, so `/auth` answers under `fougere dev`, Express and Vite, where only Nuxt served it.
  - **A page's call reads its session under `fougere dev` and `serve`**, as under any other host. A process that takes signed calls only still refuses the rest.
  - **The card a page reads holds the fronds another process runs**; it left them empty. A parameter that names a row says which, `identifies`.
  - A request beside the calls that fails is a `500`; it stopped the process.
  - `new FieldLabel(…).label` is `Deliver at`, not `DeliverAt`, and a form field carries its `description` and `list` when it holds several values.
  - **A Nuxt app built with its packages bundled starts again when a frond runs elsewhere**: the build dropped the `http` transport, `Unknown transport 'http'`.

- Updated dependencies [a8e673c]
- Updated dependencies [47fcbf1]
- Updated dependencies [3090439]
- Updated dependencies [e5c43bc]
- Updated dependencies [bf88f0c]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [93200b3]
  - @fougere/transport-http@0.35.0
  - @fougere/core@0.35.0
  - @fougere/compiler@0.35.0
  - @fougere/adapter-memory@0.35.0
  - @fougere/container@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/adapter-memory@0.34.0
  - @fougere/compiler@0.34.0
  - @fougere/transport-http@0.34.0
  - @fougere/container@0.34.0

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

- fac750a: What makes a write naming a row and the deletion of that row wait for each other, when two sources hold them, is a package: `platform: [lock()]` of `@fougere/lock`. Every app with two sources had it, its `fougere_targets` table and its cost.

  Without it a reference across two sources is still checked before the write and a deletion still refused; the boot says that the two at the same instant are not (`reference-not-locked`). An app that had it and keeps it adds the line. One that does not may drop its `fougere_targets` table.

  An extension may bring locks of its own: `Extension.targetLocks`.

- 6375950: What goes wrong is read the same way in the log, in the terminal and at the start of an app.

  - A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
  - `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
  - A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
  - What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
  - A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
  - `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.

### Patch Changes

- 34d9bd6: Four rules core wrote in several places are written once: which gestures of a `Storage` write (`StorageWrite`), whether an answer is a row, a list or a page, what a source can do (`SourceRouting`), and how a container key is spelled.

  - `Key` replaces the key functions: `transactionKeyOf(…)` is `Key.transaction(…)`, `storageKeyOf(…)` is `Key.storage(…)`, and `new Key('Emit<PostPublished>')` reads one.
  - `PartialInvocation` is `Partial<InvocationContext>`, and `APPS` is no longer exported.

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
- Updated dependencies [21cc1fd]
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
  - @fougere/compiler@0.33.0
  - @fougere/transport-http@0.33.0
  - @fougere/container@0.33.0
  - @fougere/adapter-memory@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/adapter-memory@0.32.1
  - @fougere/compiler@0.32.1
  - @fougere/transport-http@0.32.1
  - @fougere/container@0.32.1

## 0.32.0

### Minor Changes

- fc35144: A Vite or Next build writes `.fougere/fronds.generated.ts` beside its facade, and a server whose
  install left the compiler out — a production install, the starters list it as a dev dependency —
  boots from it instead of scanning. Measured on `demos/react-router-blog`: built, compiler removed,
  `react-router-serve` answers.
- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.
- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.
- 640b512: An app is named by its directory under `apps/`, and carries its own list with `apps: { web: { platform: [...] } }`. The Nuxt module reads the name off its `rootDir`; a terminal passes `appNameOf(root, import.meta.dirname)` to `bootApp`. An entry naming no directory refuses the boot. The `calls` and `observability` options of the Nuxt module are gone: write them in `apps.<name>.platform`.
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

- 4113cb3: `createApp` takes `fronds:` and nothing else — `scan:` is gone, and `emitScan` with it: every app boots
  from a statement. `writeStatement(root)` and `writtenStatement(root, { only })` (`@fougere/compiler`)
  write it from the sources and read it back; `statementIn(file, only)` (`@fougere/core/node`) reads one
  with no compiler. An operation contract the scan could not decide refuses to be written. A statement
  names an entity whose name is not its class's — `{ entity: Guest, name: 'guest' }`.
- 5865037: `fougere serve` and `bootApp` now sign the calls they send to another process when `FOUGERE_KEY` is set, as Nuxt and Vite already did. Before, a receiver that required a signature refused them.
- 59f4fff: Every host boots from a statement: the `fronds.ts` a project wrote, or the one the scan writes for
  it at `.fougere/fronds.generated.ts` (`statementOf(root)`, `@fougere/defaults`). `boot()`,
  `bootApp()`, `testApp()` and the web hosts no longer hand `createApp` a scan. The statement is the
  project's, whole — `only:` filters it — and it carries `files:`, the file each value is declared
  in, so a boot refusal still names one. Measured on `demos/ports-swap`: about 20 ms more per boot
  that scans, the price of writing the file and importing it.
- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.
- cc5048d: `fougere serve` starts what `fougere build` wrote in `.fougere/build/`, with Node alone — no loader, no
  TypeScript — and refuses without a build. `fougere dev` is what `serve --watch` was, and watches the
  fronds again: since boots read a statement, `--watch` watched nothing. `bootApp(root, { built })` boots a
  compiled project. Needs Node 22.15, or Bun.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- b3212a4: The conventional boot moved from `@fougere/compiler` to `@fougere/defaults`, and it scans only when
  the project writes no `fronds.ts`.

  `import { boot } from '@fougere/defaults'` replaces `'@fougere/compiler'`. `@fougere/compiler` is
  now an optional peer of `@fougere/defaults`: a project that scans installs it, a project that writes
  its fronds by hand never loads it — nor TypeScript. `statementFileIn` (`@fougere/core/node`) is the
  one place that knows the file names a statement takes.

- 6d9034d: Three small ones, each a silence.

  A relative `db.path` is counted from the config that named it, not from whoever is
  running. `apps/nuxt` runs from its own directory and made a SECOND, empty database beside
  itself while the workspace held the real one — nothing said, every table created, the
  seeds run, an empty domain served with a green boot. `resolveStorage` takes a root;
  `:memory:` and absolute paths pass through untouched, and the one case where the two
  disagree is named rather than acted on silently.

  A fresh project pins the version that scaffolded it. `latest` reads as "whatever is
  current" and is not: pnpm answers from a metadata cache, and a fresh project installed
  0.6 while the registry said 0.7.

  And a convention directory that refuses a file says where it belongs — measured twice on
  one project, both times a shared contract that had to move and nothing to say where.

### Patch Changes

- 0b09280: `next start` no longer scans: `withFougere` is a function of Next's phase and writes nothing when a
  production server starts, and a production boot (`NODE_ENV=production`) reads the statement its build
  wrote, whether the compiler is installed or not. `@fougere/next` and `@fougere/vite` take the compiler as
  an optional peer. Measured on an installed app: no module of the compiler or of TypeScript loads.
- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- e9a8641: A global `fougere` runs the project's own CLI when there is one, and a message naming a command says how to run it without a global install (`WITHOUT_GLOBAL_INSTALL`).
- b1b7ba4: Kysely 0.29.
- 9e6a63e: The memory fallback says so in one line: `No sources: rows are kept in memory and lost on exit.`
- 4e18215: Refusals name a frond in quotes, and the path to write in as the project spells it: `createApp` takes the `conventions` of `fougere.config.ts`, so `Add a class named Mailer in fronds/shop/services/` follows a renamed directory.
- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
- Updated dependencies [863d883]
- Updated dependencies [fde298a]
- Updated dependencies [5ccd265]
- Updated dependencies [dc92a2e]
- Updated dependencies [aea7c71]
- Updated dependencies [5865037]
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
- Updated dependencies [cf0fe1e]
- Updated dependencies [b4d449d]
- Updated dependencies [0a5871a]
- Updated dependencies [0361660]
- Updated dependencies [5865037]
- Updated dependencies [4e18215]
- Updated dependencies [31b9608]
- Updated dependencies [00b592c]
- Updated dependencies [b754a83]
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
- Updated dependencies [8044dcd]
- Updated dependencies [e0666d0]
- Updated dependencies [6516404]
- Updated dependencies [2d67956]
- Updated dependencies [640b512]
- Updated dependencies [1ea472e]
- Updated dependencies [49cbfde]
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
- Updated dependencies [2a6116c]
- Updated dependencies [6ec8e59]
- Updated dependencies [5865037]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [9cd7d45]
- Updated dependencies [a281929]
- Updated dependencies [4113cb3]
- Updated dependencies [460a5ff]
- Updated dependencies [59f4fff]
- Updated dependencies [a12e105]
- Updated dependencies [57ddbb7]
- Updated dependencies [7459228]
- Updated dependencies [e9a8641]
- Updated dependencies [9e17181]
- Updated dependencies [cc5048d]
- Updated dependencies [6743c50]
- Updated dependencies [999fe55]
- Updated dependencies [9d24851]
- Updated dependencies [2478927]
- Updated dependencies [d179658]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [28e9ba0]
- Updated dependencies [c5c3105]
- Updated dependencies [2d67956]
- Updated dependencies [da26057]
- Updated dependencies [d4eab03]
- Updated dependencies [081f171]
- Updated dependencies [85aff54]
- Updated dependencies [34fbd31]
- Updated dependencies [089ebb9]
- Updated dependencies [4496a1f]
- Updated dependencies [4e18215]
- Updated dependencies [1835e30]
- Updated dependencies [ce47dae]
- Updated dependencies [cc5048d]
- Updated dependencies [6b84cec]
- Updated dependencies [f9b5837]
- Updated dependencies [0fff788]
- Updated dependencies [ae49d25]
- Updated dependencies [b3212a4]
- Updated dependencies [8ac4b4c]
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
  - @fougere/compiler@0.32.0
  - @fougere/transport-http@0.32.0
  - @fougere/container@0.32.0
  - @fougere/adapter-memory@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/transport-http@0.31.0-alpha.1
  - @fougere/adapter-memory@0.31.0-alpha.1
  - @fougere/container@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1

## 0.31.0-alpha.0

### Minor Changes

- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- 640b512: An app is named by its directory under `apps/`, and carries its own list with `apps: { web: { platform: [...] } }`. The Nuxt module reads the name off its `rootDir`; a terminal passes `appNameOf(root, import.meta.dirname)` to `bootApp`. An entry naming no directory refuses the boot. The `calls` and `observability` options of the Nuxt module are gone: write them in `apps.<name>.platform`.

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0
  - @fougere/adapter-memory@0.31.0-alpha.0
  - @fougere/transport-http@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/transport-http@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-memory@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6
  - @fougere/transport-http@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.5
- @fougere/container@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/transport-http@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.4
- @fougere/container@0.30.0-alpha.4
- @fougere/core@0.30.0-alpha.4
- @fougere/transport-http@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- e9a8641: A global `fougere` runs the project's own CLI when there is one, and a message naming a command says how to run it without a global install (`WITHOUT_GLOBAL_INSTALL`).
- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/adapter-memory@0.30.0-alpha.3
  - @fougere/transport-http@0.30.0-alpha.3
  - @fougere/container@0.30.0-alpha.3

## 0.30.0-alpha.2

### Minor Changes

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.
- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/transport-http@0.30.0-alpha.2
  - @fougere/adapter-memory@0.30.0-alpha.2
  - @fougere/container@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.1
- @fougere/container@0.30.0-alpha.1
- @fougere/core@0.30.0-alpha.1
- @fougere/transport-http@0.30.0-alpha.1

## 0.30.0-alpha.0

### Patch Changes

- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [85aff54]
- Updated dependencies [2d67956]
- Updated dependencies [85aff54]
  - @fougere/core@0.30.0-alpha.0
  - @fougere/adapter-memory@0.30.0-alpha.0
  - @fougere/transport-http@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Kysely 0.29.
- Updated dependencies
- Updated dependencies
  - @fougere/core@0.29.0-alpha.3
  - @fougere/adapter-memory@0.29.0-alpha.3
  - @fougere/transport-http@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/adapter-memory@0.29.0-alpha.2
- @fougere/container@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/transport-http@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/adapter-memory@0.29.0-alpha.1
  - @fougere/transport-http@0.29.0-alpha.1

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
- Updated dependencies [00b592c]
- Updated dependencies [97fbc58]
- Updated dependencies [08c7bc1]
- Updated dependencies [1ea472e]
- Updated dependencies [49cbfde]
- Updated dependencies [6d694d1]
- Updated dependencies [5f1c3ca]
- Updated dependencies [2a6116c]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [57ddbb7]
- Updated dependencies [9e17181]
- Updated dependencies [d4eab03]
- Updated dependencies [6b84cec]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
  - @fougere/core@1.0.0-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/transport-http@0.28.0-alpha.1
  - @fougere/adapter-memory@0.28.0-alpha.1

## 0.8.4-alpha.0

### Patch Changes

- Updated dependencies [df73bcb]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/adapter-sql@0.9.0-alpha.1
  - @fougere/core@0.9.0-alpha.1
  - @fougere/container@0.8.3-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/transport-http@0.8.3-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/core@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/core@0.8.2-alpha.0

## 0.8.1-alpha.0

### Patch Changes

- Updated dependencies [9d24851]
  - @fougere/core@0.8.1-alpha.0
  - @fougere/adapter-sql@0.8.1-alpha.0
  - @fougere/transport-http@0.8.1-alpha.0

## 0.8.0-alpha.0

### Minor Changes

- 6d9034d: Three small ones, each a silence.

  A relative `db.path` is counted from the config that named it, not from whoever is
  running. `apps/nuxt` runs from its own directory and made a SECOND, empty database beside
  itself while the workspace held the real one — nothing said, every table created, the
  seeds run, an empty domain served with a green boot. `resolveStorage` takes a root;
  `:memory:` and absolute paths pass through untouched, and the one case where the two
  disagree is named rather than acted on silently.

  A fresh project pins the version that scaffolded it. `latest` reads as "whatever is
  current" and is not: pnpm answers from a metadata cache, and a fresh project installed
  0.6 while the registry said 0.7.

  And a convention directory that refuses a file says where it belongs — measured twice on
  one project, both times a shared contract that had to move and nothing to say where.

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
  - @fougere/adapter-sql@0.8.0-alpha.0
  - @fougere/transport-http@0.8.0-alpha.0

## 0.7.0-alpha.0

### Patch Changes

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
  - @fougere/adapter-sql@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1
  - @fougere/transport-http@0.6.0-alpha.1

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
  - @fougere/adapter-sql@0.5.0
  - @fougere/container@0.5.0
  - @fougere/transport-http@0.5.0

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
  - @fougere/adapter-sql@0.5.0-alpha.1
  - @fougere/container@0.5.0-alpha.1
  - @fougere/transport-http@0.5.0-alpha.1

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
  - @fougere/container@0.2.0-alpha.2
  - @fougere/core@0.2.0-alpha.2
  - @fougere/transport-http@0.2.0-alpha.2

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
  - @fougere/container@0.2.0-alpha.1
  - @fougere/core@0.2.0-alpha.1
  - @fougere/schema-sql@0.2.0-alpha.1
  - @fougere/transport-http@0.2.0-alpha.1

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
  - @fougere/container@0.2.0-alpha.0
  - @fougere/core@0.2.0-alpha.0
  - @fougere/schema-sql@0.2.0-alpha.0
  - @fougere/transport-http@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/container-fougere@0.1.0-alpha.0
  - @fougere/core@0.1.0-alpha.0
  - @fougere/schema-sql@0.1.0-alpha.0
  - @fougere/transport-http@0.1.0-alpha.0
