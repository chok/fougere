# @fougere/cli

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
  - @fougere/defaults@0.41.0
  - @fougere/testing@0.41.0
  - @fougere/adapter-sql@0.41.0
  - @fougere/app@0.41.0
  - @fougere/transport-http@0.41.0
  - @fougere/container@0.41.0
  - @fougere/registry@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- ffa0bc2: `fougere check` names the driver a database needs and nobody installed, where it said "Nothing to report" of a project that could not start. It still opens nothing, and asks for no variable of the environment.
- Updated dependencies [ffa0bc2]
- Updated dependencies [3d0fde8]
  - @fougere/defaults@0.40.0
  - @fougere/core@0.40.0
  - @fougere/adapter-sql@0.40.0
  - @fougere/app@0.40.0
  - @fougere/testing@0.40.0
  - @fougere/compiler@0.40.0
  - @fougere/transport-http@0.40.0
  - @fougere/container@0.40.0
  - @fougere/registry@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- 2774920: Next 16: a production page that uses a form loads, and its form submits. The first failed on `canonicalRecord is not defined`, the second called `cX.create`, the name the build had given to `Post`. `next build` passes with a page that calls `invoke`, which runs for each visitor. A session nothing can read is refused as an outage, where the visitor was taken for nobody. Next 15 finds the fronds of the project in development.

  In development, Next, React, SvelteKit and every host on Vite serve what a changed file says and a frond written since, without a restart. A React app on Vite alone answers REST and GraphQL there.

  The terminal of `@fougere/oclif` updates a row (`product:update <id> --cents 950`), prints an operation that answers a text, takes a parameter named `user`, a list (`--tags a --tags b`), a `--no-` for what is on by default, a reference, and how a list is paged, sorted and filtered. `fougere call --help` shows these too. A choice is now a flag: `item:sort --by date`.

  `entityNamesIn` of `@fougere/vite` is gone: `new HostedProject(root).entityNames(conventions)` of `@fougere/app/project`. `nextConfigOf` of `@fougere/next/config` is gone too.

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [84a1870]
- Updated dependencies [a61cfb5]
  - @fougere/app@0.39.0
  - @fougere/compiler@0.39.0
  - @fougere/core@0.39.0
  - @fougere/defaults@0.39.0
  - @fougere/adapter-sql@0.39.0
  - @fougere/testing@0.39.0
  - @fougere/transport-http@0.39.0
  - @fougere/container@0.39.0
  - @fougere/registry@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
- Updated dependencies [ffb6469]
  - @fougere/app@0.38.0
  - @fougere/adapter-sql@0.38.0
  - @fougere/core@0.38.0
  - @fougere/testing@0.38.0
  - @fougere/defaults@0.38.0
  - @fougere/compiler@0.38.0
  - @fougere/transport-http@0.38.0
  - @fougere/container@0.38.0
  - @fougere/registry@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Minor Changes

- c8cb3a3: **The dev panel answers why.** A line is a call made from outside, and picking it shows all it set off: the operations it called, the statements it waited for, a repeated one as one line, the lines it wrote, and the time that is its own. A refusal names its fields, and a failure the line of your project it comes from. `Refused` and `Activity` are filters of `Calls` now, and `Served` says where each operation really answers.

  **A new project has it**, at `http://127.0.0.1:4400`.

  **What was wrong:**

  - When `fougere dev` started again, the panel moved to another port and an open tab was lost. It stays, and goes on with the new app.
  - A call that lasts was not shown before its end, and stayed `running` for ever in `fougere logs`.
  - **The panel answered whatever name it was reached under, so a site you visit could read your statements and your lines.** It answers this machine by its own names.
  - `fougere check` refused every project with `calls()`, since 0.36.0.
  - `fougere call`, `ports` and `migrate` opened the panel, and wrote its address in the JSON of `call`.
  - A failure was counted twice, and a refusal as one.
  - `explain` named the entity where an operation answers a `string`.

  `fougere logs` prints the calls a call made under it, with its refusal, its line and its number.

  `Facade<PostHandler>.list()` is typed as the page it answers, `{ items, hasMore }`: it was typed as an array, and `posts.length` was `undefined`. **`tsc` now shows the code that read it so.**

  `@fougere/core`: `runningCall.current()` is the call the code runs inside, `DispatchEvent.parent` the one a call was made in, and an extension replaced by its name brings its fronds no more. A `CallRecord` has an `id`, a `parent` and `refused` beside `failed`; `calls({ panel })` takes a port and no object.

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
  - @fougere/adapter-sql@0.37.0
  - @fougere/app@0.37.0
  - @fougere/compiler@0.37.0
  - @fougere/defaults@0.37.0
  - @fougere/testing@0.37.0
  - @fougere/transport-http@0.37.0
  - @fougere/container@0.37.0
  - @fougere/registry@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Minor Changes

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

- 8f65bbc: **A test that passes has proved something.**

  - A fault, or an answer given for an operation, that no call would meet refuses the test as it starts: `faults: { 'price.total': down() }` did nothing when `price` ran in the same process, or when the name was mistyped. **A test that relied on it in silence now fails, naming the operation.**
  - A load test counts a refusal as a failure: it travels in a `200`, which was all the script looked at. It sends the parameters an operation requires, leaves out one about a row until you write its id, and no longer calls what an announcement calls.
  - `fougereTest()` runs the tests of the fronds where `conventions:` puts them, and keeps an `alias`, a `provide` and a `reporters` of yours beside its own.

  `checkAll`, `checkContract`, `checkOutput` and `checkDoors` no longer fail an entity that holds: one with a unique or an immutable field, a key not named `id`, a `json(Line)`, a name ending like another's (`AltAuthor`, `Author`), or an operation that refuses with an error of its own.

  - A neighbour answers a page as a page, and asks for the answer of an operation that gives no row, where it made one up.
  - `refused(new SoldOut('No seat left'))` sends an error of your own; `refused('SOLD_OUT')` became an `INTERNAL_ERROR`, and no longer compiles.
  - `reachableOps(app, given, remotes)` is `reachableOps(app, { given, remotes })`; `at` and `frondOf` are no longer exported.
  - **GraphQL answers an operation returning `Promise<void>`**: it was published as always answering a row of its entity, so each call failed. `rootFieldOf(app, { address: 'post', op: 'list' })` names the root field of an operation, and `schemaOf(app)` takes an app without a cast.

- Updated dependencies [bdf1e82]
- Updated dependencies [8f65bbc]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/defaults@0.36.0
  - @fougere/app@0.36.0
  - @fougere/testing@0.36.0
  - @fougere/adapter-sql@0.36.0
  - @fougere/schema@0.36.0
  - @fougere/compiler@0.36.0
  - @fougere/transport-http@0.36.0
  - @fougere/container@0.36.0
  - @fougere/registry@0.36.0

## 0.35.2

### Patch Changes

- 9f2bcf9: **Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/defaults@0.35.2
  - @fougere/compiler@0.35.2
  - @fougere/app@0.35.2
  - @fougere/adapter-sql@0.35.2
  - @fougere/testing@0.35.2
  - @fougere/transport-http@0.35.2
  - @fougere/container@0.35.2
  - @fougere/registry@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- 93fa8b3: **Two faults of a process that others call. Update if one of yours is reachable from another machine.**

  - **A caller that left in the middle of its request stopped the process.** So did an operation whose answer cannot be written as JSON, a `BigInt` for one: it is now an `INTERNAL_ERROR`.
  - **`verify` alone let unsigned calls through**, with the `state` they claimed. It now refuses them, and `requireIdentity` is gone: a receiver that verifies takes signed calls only. `fougere serve` was not concerned.

  And smaller ones:

  - `serve()` no longer takes a browser for a process when nothing stands `beside` its calls.
  - A member of a call that is not what it should be, `state: 'root'`, is refused by name.
  - An answer that comes too late, or stops halfway, is `GATEWAY_TIMEOUT` or `SERVICE_UNAVAILABLE`, where it was "non-JSON". An error no Fougere app writes keeps its message.
  - Under Bun, a call that could not leave is tried again.
  - `new PageDoor(…)` and `new PeerDoor(…)` are what `pageDoor(…)` and `peerDoor(…)` were, and `CALL_PATH` what `CALL_ENDPOINT` was.

- Updated dependencies [93fa8b3]
  - @fougere/transport-http@0.35.1
  - @fougere/core@0.35.1
  - @fougere/app@0.35.1
  - @fougere/defaults@0.35.1
  - @fougere/testing@0.35.1
  - @fougere/adapter-sql@0.35.1
  - @fougere/compiler@0.35.1
  - @fougere/container@0.35.1
  - @fougere/registry@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

- 4ecd6b7: `fougere call` reads a flag as what its field is, a repeated one as a list, and hands a list its options. A command that refuses exits 1, `serve` and `dev` finish the running calls before they stop, `sync` and `logs` sign what they ask, and every command finds the project from one of its directories. `freeze` records a field as gone (`--dropped post.title`) and refuses a version another one follows. `logs --json` gives `fronds`, a list, in place of `frond`.

  What a command prints can be piped: `call` prints JSON, `keys` and `grant` lines of an `.env`, and what is said beside goes to the error output. `fougere --help` lists the commands by the moment one types them, `call post.create --help` the flags of that operation, and a mistyped command, flag or operation is answered with the nearest one. The project of `check`, `graph` and `load` is `--root`, as everywhere, and no longer a word. `ports` shows Fougere's own registries with `--all`. A project created with no app has a `dev` script.

  Three commands say what they do: `build-frond` is `pack`, `devtools` is `logs`, `load` is `load-test`. `keys` typed again prints the public key it printed the first time.

  `run(app)` of `@fougere/cli` is `new CommandLine(app).run()`.

- 0e29cf9: **The admin panel is served by the app.** `fronds: { admin: { extends: '@fougere/admin' } }` and a class extending `Admin`, which says who may enter, are the whole of it: `/admin` answers in every host, and the project installs neither React nor a bundler. The lists have a search and filters, name a row where they printed its key, and an operation is asked every parameter it takes, on the row or above the list.

  - `<FougereAdmin>` stays, from `@fougere/admin/react`: `extensions` is `resources`, `resourceComponents` is `pages`. The facets, the editorial dashboard and its widgets, the topology page, `@fougere/admin/frond` and `AdminAccess` are gone; the `Shape` tab of `@fougere/calls` draws the fronds.
  - `fougere new --app admin` is gone with the app it wrote.
  - **An extension may answer under a path** in every host, `mount: { path, answer }`. The sign-in of `@fougere/auth-better` is one, so `/auth` answers under `fougere dev`, Express and Vite, where only Nuxt served it.
  - **A page's call reads its session under `fougere dev` and `serve`**, as under any other host. A process that takes signed calls only still refuses the rest.
  - **The card a page reads holds the fronds another process runs**; it left them empty. A parameter that names a row says which, `identifies`.
  - A request beside the calls that fails is a `500`; it stopped the process.
  - `new FieldLabel(…).label` is `Deliver at`, not `DeliverAt`, and a form field carries its `description` and `list` when it holds several values.
  - **A Nuxt app built with its packages bundled starts again when a frond runs elsewhere**: the build dropped the `http` transport, `Unknown transport 'http'`.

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

- e162287: `fougere dev` starts two entities that name each other, a `ref()` on one side and a `many()` on the other: it refused them with `many-without-reference`, where `serve` and `call` started.
- Updated dependencies [a8e673c]
- Updated dependencies [4ecd6b7]
- Updated dependencies [1a6fc45]
- Updated dependencies [66eec30]
- Updated dependencies [0abcedf]
- Updated dependencies [47fcbf1]
- Updated dependencies [cd585d3]
- Updated dependencies [3090439]
- Updated dependencies [e5c43bc]
- Updated dependencies [bf88f0c]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [3e37811]
- Updated dependencies [93200b3]
  - @fougere/transport-http@0.35.0
  - @fougere/testing@0.35.0
  - @fougere/adapter-sql@0.35.0
  - @fougere/defaults@0.35.0
  - @fougere/app@0.35.0
  - @fougere/core@0.35.0
  - @fougere/compiler@0.35.0
  - @fougere/schema@0.35.0
  - @fougere/container@0.35.0
  - @fougere/registry@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
- Updated dependencies [afed316]
  - @fougere/core@0.34.0
  - @fougere/app@0.34.0
  - @fougere/adapter-sql@0.34.0
  - @fougere/compiler@0.34.0
  - @fougere/defaults@0.34.0
  - @fougere/testing@0.34.0
  - @fougere/transport-http@0.34.0
  - @fougere/container@0.34.0
  - @fougere/registry@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- 21cc1fd: - **A session expires.** After 30 days without a visit, or after `session: { maxAge }` seconds; the rows go as new sessions open. `stateSession` gains an `expiresAt` column: run `fougere migrate --apply`. A row written before and never visited again keeps no date, and is yours to delete.
  - **`fougere serve blog` listens on the port of its `url` only when that `url` is on this machine.** Behind a proxy it listens on `PORT`, else 4100. An `https://` url used to mean port 443.
  - **`fougere serve --host 0.0.0.0`** listens beyond this machine, which a container of its own needs. It refuses to start without `FOUGERE_ROOT_KEY`: any caller would be trusted.
  - **GraphQL answers an app that serves commands alone**, with one query field named `_empty`.
  - **Observability loads on a Cloudflare Worker with no `flushMs: 0`**: the timer the runtime refuses at load is set at the first line sent.
  - **`@fougere/vite` and `@fougere/next` read `conventions:`.** `withFougere(config)` now answers a promise, which Next awaits.

### Patch Changes

- 833e4ca: An error is a class, and what it extends says who may read it. An app names its own by extending a family, with nothing to register: `class SoldOutError extends ConflictError { override readonly code = 'SOLD_OUT'; }` answers 409 on REST, and its code is read by GraphQL, OpenAPI, a page, the traces and another process.

  - Two families are new: `PaymentRequiredError` (402) and `UnavailableForLegalReasonsError` (451).
  - `new FougereError({ code: 'CONFLICT', message })` is `new ConflictError(message)`: one class per family, `cause`, `details`, `address` and `operation` in the second argument.
  - `FougereError` itself is now for what a caller may not read: it answers `Internal error`, and the log holds it whole. `PublicError` is the readable one.
  - `ErrorCode` is a type and no longer an enum: `ErrorCode.CONFLICT` is `'CONFLICT'`.
  - `toHttpError` is gone: `statusOf` of `@fougere/http` gives the status, `toPublicError` the body.
  - The metric attribute `fougere.outcome` has a third value, `refused`. A refusal no longer counts as an `error`, so an alert on the error rate stops ringing for a missing article.
  - The card is format 2.1: a refusal is a code, or `{ code, family }` for one an app wrote.
  - `fougere sync` escapes the names a remote card gives before writing them into `facade.ts`. Run it again for a frond synced before this version: its `facade.ts` names the enum.

- e6e3d65: What `@fougere/core` hands to a package that extends it is a class where it was a function. Nothing an app writes has moved.

  | before                                                              | now                                                                           |
  | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
  | `resolveEffectiveOperations(fronds, options)`                       | `EffectiveOperationModel.of(fronds, options)`                                 |
  | `verify(app)`                                                       | `Splittability.of(app).violations()`                                          |
  | `nested(fronds, entries)`                                           | `FrondTree.nested(fronds, entries)`                                           |
  | `identityCardOf(app, surface, reader)`                              | `AppCard.write(app, surface, reader)`                                         |
  | `assertIdentityCard(value, source)`                                 | `IdentityCardReader.read(value, source)`                                      |
  | `signEnvelope(identity, call)`, `verifyEnvelope(token, root, call)` | `CallEnvelope.sign(identity, call)`, `CallEnvelope.verify(token, root, call)` |
  | `readWithin(body, max, declared)`, `bodyTextOf(request, max)`       | `new BodyReader(max).text(body, declared)`, `.textOf(request)`                |
  | `jsonBodyOf(request)`                                               | `new BodyReader(maxBodyBytes()).jsonOf(request)`                              |
  | `formatted(record, color)`, `envLevel()`                            | `new LineFormat(color).format(record)`, `LogThreshold.stated()`               |

  Between two processes, `rpc.refuses` answers `leaving` where it answered `marked`, and `rpc.forget` takes `targets`: deploy every process of an app together. `hasForeignKey` and `markOf` are no longer exported.

- efae65c: `buildGraph`, `clusterEntities` and `suggestSplit` leave core: only `fougere graph` and `fougere check` asked which domains the entities of a frond fall into. Core exports `relationGraph`, the graph of the `ref()` they are read off.
- d9cd601: One declaration now migrates and reads the same on the four engines, each run against a real server.

  - **SQL Server**: `list({ limit })` and `findBy` answer, a second `migrate` no longer fails on an index that exists, and a text with a `min` or a `max` creates its table.
  - **MySQL**: `migrate` failed on any `unique()` or `indexed()` field. A text's `max` counts characters, where it counted bytes.
  - **`unique()` is held by one index**, `<table>_<column>_idx`, where a fresh table got two. `createTableSQL` alone no longer writes it: `generateSQL` gives both statements. A database that already has the two keeps them; `<table>_<column>_key` can be dropped.
  - **A group of `index:`** is created by `migrate`, which only created the indexes of single fields.
  - **`integer` → `number`** is widened by a frozen step instead of refused.

- 0c633ef: `fougere graph` says which facts tie two fronds, and when one goes to another process: `blog  local  → mail (postPublished, to another process)`. Nothing states it: a frond announces with `Emit<T>`, another listens with `Fact<T>`.
- dd75015: `Pipe<T>` and `pipes:` are gone. A fact is transformed before it is announced, with a service of the frond or a facade of another: `await this.published({ …, author: await this.privacy.hash(author) })`. A handler still taking a `Pipe<T>` is refused at boot.
- 6375950: What goes wrong is read the same way in the log, in the terminal and at the start of an app.

  - A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
  - `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
  - A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
  - What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
  - A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
  - `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.

- Updated dependencies [f177e3e]
- Updated dependencies [de09317]
- Updated dependencies [d92cc64]
- Updated dependencies [f25f575]
- Updated dependencies [4bcb80e]
- Updated dependencies [65216b3]
- Updated dependencies [71cba61]
- Updated dependencies [45e296a]
- Updated dependencies [833e4ca]
- Updated dependencies [93fe6ba]
- Updated dependencies [34d9bd6]
- Updated dependencies [e6e3d65]
- Updated dependencies [efae65c]
- Updated dependencies [d9cd601]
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
  - @fougere/defaults@0.33.0
  - @fougere/compiler@0.33.0
  - @fougere/adapter-sql@0.33.0
  - @fougere/app@0.33.0
  - @fougere/testing@0.33.0
  - @fougere/transport-http@0.33.0
  - @fougere/schema@0.33.0
  - @fougere/registry@0.33.0
  - @fougere/container@0.33.0

## 0.32.2

### Patch Changes

- `fougere freeze v1` records the version. It stopped on `The "path" argument must be of type string`: every argument typed was dropped.

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/app@0.32.1
  - @fougere/adapter-sql@0.32.1
  - @fougere/compiler@0.32.1
  - @fougere/defaults@0.32.1
  - @fougere/testing@0.32.1
  - @fougere/transport-http@0.32.1
  - @fougere/container@0.32.1
  - @fougere/registry@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- c55db28: `--bare` is now `--blank`: a project with no frond and no app.
- 1fb064c: A card says what each operation takes (`params`, card format `2.0`), and `fougere sync` writes it: `findById(id: string)` in place of `findById(invocation?: Invocation)`, which refused the call that works and accepted the one that fails. **Breaking.** A card of format `1` is refused, naming the address: upgrade both sides, then run `fougere sync` again in a project reading another repository. A frond written in another language states `params` on each operation. The card of an `update` no longer says a field is required, since a patch may leave any out.
- 5ccd265: `contexts` left an effective operation and `fougere explain --json`: a parameter already says it is given the `InvocationContext`. GraphQL builds its arguments from the binding alone, so `registerOperations` called by hand needs one — `contractOf` writes it.
- a56d959: A handler serves its public methods, inherited ones included. To serve the five operations of an entity's rows, extend `Crud<Post>`, an ordinary class of `@fougere/core`; a handler extending `Repository<Post>` now serves every gesture of the rows, and the boot refuses those no request can carry — ask for the repository instead, `constructor(private posts: Repository<Post>)`. `Primary<Post>`, `Create<Post>` and `Update<Post>` (`@fougere/schema`) say what designates a row, what creates one and what changes one; `id: Primary<Post>` designates a post, and a plain `id: string` no longer does in `PostHandler`. A `fronds.ts` written by hand states such a handler with `crud(PostHandler, Post)`, where it wrote `{ ctor: PostHandler, repository: Post }`.
- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- b98befb: A new project names no database: `fougere new` writes no `sources:`, no `@fougere/adapter-sql`, no `better-sqlite3` and no `migrate` script, so its rows stay in memory and the boot warns. One entry in `sources:` and the `migrate` script keep them in SQLite.
- 1be05ce: `fougere new` writes `tests/boots.test.ts`, run by `pnpm test`: it boots the whole project as `fronds:` places it, on an in-memory database and without the other processes running, so a project that would refuse to boot fails in CI rather than at deploy.
- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- b754a83: In the handler named after an entity, a parameter carrying the name of its primary points at one row, whatever its type says: `PostHandler.publish(id: string)` answers `/posts/:id/publish`, like `id: Post['id']`. It used to answer `/posts/publish/:id`. An `id` that is not the post's takes another name, `authorId`.
- cc5048d: `fougere new` writes the project for the package manager that ran it — npm, pnpm, bun or yarn 4 — read
  off `npm create`, `pnpx`, `bunx` or `yarn dlx`, then off the project it is created in, asked when nothing
  says, `--package-manager` to state it. Its scripts, its workspace file and its build permissions are that
  tool's own. The workspace holds the apps alone (`"workspaces": ["apps/*"]`): a frond has no
  `package.json`, and no `workspace:*` names one. `@fougere/cli/package-manager` exports what each tool says for a gesture — install, add, run, create —
  reading no disk.
- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- 954f02e: `frond.config.ts` says which parameters the terminal takes by position: `operations: { 'serve.execute': { terminal: { positional: ['process'] } } }`. Unsaid, the first required text stays the positional one.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- dc4d3ac: A topology has two halves, and only one was reported.

  `rpc.topology` counts what ANSWERED, so a frond that never did is absent from it — three
  processes at rest reported as a monolith, and a node that went down vanished instead of showing.
  `declaredTopologyOf` reads `remotes:` and the handlers' dependencies beside the counted half,
  never merged into it, so a declared dependency nothing has ever answered is a dead edge rather
  than an absence.

  `TopologyReport` carries `declared`, a new required field: code that READS the report is
  unaffected, code that builds one — a test double — is not.

  Putting the two side by side found its first disagreement the same day. A frond whose code sits
  in the project is scanned, so `remotes:` leaves it in `app.fronds`, and the counted half answered
  `local` for a frond every call reached over HTTP. It is named there now only once it has
  answered, like any other remote.

  `@fougere/calls` drops the copy it held privately. `@fougere/admin` draws the graph: nodes in
  HTML over an SVG that holds only the lines, placed by `@dagrejs/dagre` — a new dependency, 16 KB,
  layout only, because a library that paints its own canvas cannot read a MUI theme. `fougere
graph` gains the frond altitude above the entity one.

- a336ee3: Every `fougere` command reads the `.env` at the project's root, a variable already set winning over it — the file a project keeps the address of its database or its search engine in.
- 5ccd265: An object type written in a signature is judged like an entity: `send(input: { email: Member['email']; role: 'reader' | 'writer'; until?: Date })` refuses a missing `email`, an unknown property and a role out of the union, and hands `until` over as a `Date`. It reached the method as it was sent. One that holds something JSON cannot carry is still not checked, and the scan now says so (`input-unchecked`). OpenAPI names it after its operation, `SendInput`.

  A `fougere` command refuses a flag it does not have, `fougere check --zut`, where it ignored it.

- 54239a8: An operation's words are written once: `OPERATION_KINDS`, `CARDINALITIES` and `PLACEMENTS`,
  each with its type, where `'query' | 'command'` was spelled ten times and the cardinality three.
  `CardOp` and `frond.config.ts`'s overrides derive from `OperationContract` and
  `OperationOverride` instead of restating them.

  An op's placement is flat — `op.frond`, `op.placement`, `op.remote` — where it was
  `op.placement.runtime`, and `reach.fronds[]` says `placement` too. `fougere explain --json`
  follows.

  `fougere sync` writes the same refusals a scan does, the framework's included: one `codesOf`
  for both. `@fougere/adapter-graphql` depends on `@fougere/core` and reads its types.

- f3226bb: A `fronds.ts` written by hand states a method's contract in the words TypeScript erases —
  `operations: { publish: { params: { id: [Post, 'id'] }, output: Post } }` — and `frond()` reads it into
  the signature the boot binds from. Nothing is guessed: what the file does not list is not served.
  `fougere check` reads the sources and names a public method (`operation-unstated`) or a handler
  (`handler-unstated`) the file leaves out; a `private` or `protected` one is never named.
- 7459228: `fougere build` writes `.fougere/fronds.generated.ts` — the statement, imports and `frond()` calls —
  instead of `.fougere/scan.generated.ts`. A Worker boots from `createApp({ fronds, vocabulary })`;
  `emitStatement(scan, { outFile })` writes its imports relative to the file, so Node and esbuild
  follow them with no alias.
- 9e17181: `fougere points` is `fougere ports`: each port of a frond with its links outside in and the realization they
  reach — `the rest of the call`, `the source`, said where no class is it — the class answering
  `Repository<Post>`, `Collect<User>` and `Present<Post>`, and `served at` for a frond another process serves.
- cc5048d: `@fronds/<name>` resolves by the `paths` of `@fougere/core/tsconfig` — `fronds/<name>`, then
  `.fougere/remotes/<name>` — on every host, so a frond created while a dev server runs answers at its first
  import, with no install. A frond named apart from its directory is a `paths` entry of
  `fronds/tsconfig.json`: `fougere.frond` in a `package.json` is no longer read. `fougere sync` writes no
  `package.json`. `fougereTest()` returns a promise, and resolves `@fronds/<name>` in a test.
- 477a843: `fougere load` refuses a file that already exists, since it may hold your weights, stages and thresholds. `--force` replaces it, and `--out` writes elsewhere.
- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.
- cc5048d: `fougere serve` starts what `fougere build` wrote in `.fougere/build/`, with Node alone — no loader, no
  TypeScript — and refuses without a build. `fougere dev` is what `serve --watch` was, and watches the
  fronds again: since boots read a statement, `--watch` watched nothing. `bootApp(root, { built })` boots a
  compiled project. Needs Node 22.15, or Bun.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- 85aff54: `fougere keys` writes `fougere.key` at the root, because `.fougere/` holds only what can be computed again. Move an existing `.fougere/root.key` there before running `fougere grant`: a new key recognizes no grant issued so far. The starter ignores `.fougere`, and a published tarball no longer carries one under `templates/`.
- dc4d3ac: What an operation reaches, and the three numbers that were written for every op.

  `placement` said where an operation ANSWERS and nothing said where its work GOES.
  `EffectiveOperation.reach` names the fronds its handler crosses to and counts those a process
  away. It is read from the HANDLER: a dependency is declared on the constructor, so every op of
  one handler reaches the same fronds, and saying otherwise would dress a structural fact as a
  precise effect. A new required field, like `declared`.

  Three constants were a function of that one number, and each is answered differently now.

  A SAMPLING rate is a budget, which no reading of the code answers — so it is the operator's
  (`observability({ sample })`, default 1), and the code answers only what a budget may not touch:
  an operation with hops is always kept, since the gap between the caller's span and the callee's
  IS the wire cost and neither measures it alone.

  A LOAD threshold is per operation and derived — `BUDGET.base + op.hops * BUDGET.perHop`, two
  numbers in the generated file instead of one, read against a k6 threshold per tag.

  Histogram BOUNDS are deliberately NOT derived per operation, though `reach` could: an
  explicit-bucket histogram aggregates only across series sharing its bounds, so per-op bounds
  would silently break the panel asking for the p95 of the whole service. They left the library
  instead — `observability({ bounds })` — because a list of bounds is an operator's decision, not
  a literal a package holds.

  And `fougere load` finally exists. `loadScript` was exported, tested, called by one script by
  hand, and the file it writes said it was generated by a command that did not exist. It reads the
  scan rather than a boot, because describing a project may not migrate it.

- f7ccbed: `server: { use: [cors()] }` in `fougere.config.ts` stands srvx middlewares around what `fougere serve`
  answers beside its envelope — REST, GraphQL, and a request none of them claims, which a middleware
  may answer itself. Outside in, and never around the envelope its peers call. `serve()` takes the
  same list as `use`.
- e4112d2: A new project is a workspace only once it has an app: `--bare` writes no `workspaces` and no pnpm `packages:`, and adding an app writes `apps/*`, so the root and the app install one `@fougere/core`. The starter's pnpm config no longer exempts `@fougere/*` from a release delay the user set.

### Patch Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- 5f1c3ca: A handler extends a repository and exposes what it extends: `class PostHandler extends
Repository<Post>`, or a `PostRepository` that names its queries, serves the five CRUD operations beside
  its own. `Repository` is a generic base now — `Repository<Account, Ledger>` an aggregate, four at most —
  and `Crud(…)`, `Repository(…)` called as a function, `CrudOps`, `CrudViews` and the per-op view map are
  gone. TypeScript erases the type argument, so the scan reads it, the statement writes it as a value and
  a `frond()` written by hand states it — `{ ctor: PostHandler, repository: Post }`, refused at boot when
  missing. The boot hands the rows over after a constructor's own dependencies, so `super(posts)` is gone.
  An op answering a view (`Page<PostCard>`) closes its output; `Repository<PostPublic>` reads a whole
  handler through one. A list a storage answered crosses as a page whatever the op returned, and a page
  reads its type as one.
- 9cd7d45: A new project adds a package at its exact version: `save-exact` written in each package manager's own file.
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

- cfaa0bf: `yarn create fougere` works under yarn 4. Copying a template with `cpSync` answered `ENOENT` on a package yarn leaves in its zip.
- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- a12e105: Every entry of `sources:` writes its `type`. An entry with none used to be SQLite once
  `@fougere/adapter-sql` was imported, and `{}` a SQLite file named `fougere.db` — a meaning that
  depended on what the config happened to import. It is refused now, naming the types the process
  answers: `sources.main has no \`type\`. This process answers sqlite, pg, mysql, mssql, d1.`

  Write `main: { type: 'sqlite', path: '.data/app.db' }`. The only default left is no `sources:` at
  all, which keeps the rows in memory and says so. `Sources.byConvention` is removed.

- a6ea665: `kysely` is a dependency of `@fougere/adapter-sql`, no longer a peer: an app installs the adapter and the driver of its engine, nothing else. The oclif and frond starters stop listing it, and the oclif starter no longer installs `better-sqlite3`.
- 64cc681: `fougere migrate` names the tables it read on each source when there is nothing to do.
- 1902739: `fougere migrate` on a project with no SQL source says there is nothing to migrate, and exits 0.
- 9cd7d45: The `npm create fougere` line names no tag and puts `--` before its flags, which npm otherwise keeps for itself.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
- 4e18215: Refusals name a frond in quotes, and the path to write in as the project spells it: `createApp` takes the `conventions` of `fougere.config.ts`, so `Add a class named Mailer in fronds/shop/services/` follows a renamed directory.
- 5865037: `fougere serve` prints its lines in English.
- e5ae7c7: The workspace starter installs TypeScript 7.
- 2beef30: The CLI no longer ships the `frond`, `admin`, `api` and `blog` templates no command read; `fougere new` writes from `workspace/`, `fronds/<name>/` and `examples/`.
- 0a4dce7: `testApp()` keeps a project's rows the way the project does: one naming no source is tested in memory, and no longer needs a SQLite driver it never installed — the starter's own boot test failed on every new project. The starter's vitest config lives in `tests/`, beside the test it runs.
- 42a31db: `fougere <op>` reads the type instead of re-testing the shape.

  `entityToArgs` was spelling `shape?.type === 'string' && shape.format === 'date-time'` to
  keep a date out of the positional slot — the test `Shapes.typeOf` owns. And `argFor`
  decided which arguments carry a declared default with `type === 'string'`, one word that
  covers three: a `text()`, a `date()` and a `oneOf()`. That is now a `Record<ShapeType,
boolean>`, so a type added to the vocabulary cannot slip through undeclared.

  Same flags, same defaults, same `--help`.

- 67a8f84: `.fougere/fronds.generated.ts` states a signature the way you would by hand: `publish: { params: { id: Primary(Post), author: User }, output: Post }`. The compiler copies each type and leaves its meaning to core.

  A type from another frond is read like any other, an alias of a port asks for the port (`type Log = Emit<LogLine>`), a parameter with a default needs no annotation (`limit = 10`), a branded primitive (`Cents`) is read as the primitive, and `Pick<Post, …>` and `Omit<Post, …>` are the entity cut to those fields, where `Omit` used to take the whole entity. On a surface serving a view, `Update<AuthorPublic>` takes the fields of the view: an update used to accept a field the view hides.

  In a `fronds.ts` written by hand, a parameter that is an entity is the body without `input:` saying so, and a type no value stands for is written `{ raw: 'Map<string, number>' }`.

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

- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [fc35144]
- Updated dependencies [4c0ebd2]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
- Updated dependencies [df73bcb]
- Updated dependencies [863d883]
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
- Updated dependencies [0b09280]
- Updated dependencies [cf0fe1e]
- Updated dependencies [b4d449d]
- Updated dependencies [03ab24b]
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
- Updated dependencies [9421d26]
- Updated dependencies [a281929]
- Updated dependencies [54239a8]
- Updated dependencies [dc4d3ac]
- Updated dependencies [b666ad8]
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
- Updated dependencies [32923e6]
- Updated dependencies [2a6116c]
- Updated dependencies [6ec8e59]
- Updated dependencies [5865037]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [9cd7d45]
- Updated dependencies [a281929]
- Updated dependencies [4113cb3]
- Updated dependencies [5865037]
- Updated dependencies [460a5ff]
- Updated dependencies [5865037]
- Updated dependencies [c3da0be]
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
- Updated dependencies [b1b7ba4]
- Updated dependencies [b1b7ba4]
- Updated dependencies [a6ea665]
- Updated dependencies [2478927]
- Updated dependencies [9e6a63e]
- Updated dependencies [d179658]
- Updated dependencies [890af9b]
- Updated dependencies [5865037]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [a6b601b]
- Updated dependencies [28e9ba0]
- Updated dependencies [c5c3105]
- Updated dependencies [830a007]
- Updated dependencies [2d67956]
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
- Updated dependencies [ce47dae]
- Updated dependencies [cc5048d]
- Updated dependencies [6b84cec]
- Updated dependencies [f9b5837]
- Updated dependencies [0fff788]
- Updated dependencies [cc5048d]
- Updated dependencies [ae49d25]
- Updated dependencies [0a4dce7]
- Updated dependencies [5865037]
- Updated dependencies [cfaa0bf]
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
- Updated dependencies [487f25b]
- Updated dependencies [4287ac9]
- Updated dependencies [b1b7ba4]
  - @fougere/core@0.32.0
  - @fougere/compiler@0.32.0
  - @fougere/defaults@0.32.0
  - @fougere/schema@0.32.0
  - @fougere/adapter-sql@0.32.0
  - @fougere/transport-http@0.32.0
  - @fougere/app@0.32.0
  - @fougere/container@0.32.0
  - @fougere/testing@0.32.0
  - @fougere/registry@0.32.0

## 0.31.0-alpha.1

### Minor Changes

- b754a83: In the handler named after an entity, a parameter carrying the name of its primary points at one row, whatever its type says: `PostHandler.publish(id: string)` answers `/posts/:id/publish`, like `id: Post['id']`. It used to answer `/posts/publish/:id`. An `id` that is not the post's takes another name, `authorId`.

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/app@0.31.0-alpha.1
  - @fougere/defaults@0.31.0-alpha.1
  - @fougere/testing@0.31.0-alpha.1
  - @fougere/transport-http@0.31.0-alpha.1
  - @fougere/adapter-sql@0.31.0-alpha.1
  - @fougere/container@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1
  - @fougere/registry@0.31.0-alpha.1
  - @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Minor Changes

- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- 954f02e: `frond.config.ts` says which parameters the terminal takes by position: `operations: { 'serve.execute': { terminal: { positional: ['process'] } } }`. Unsaid, the first required text stays the positional one.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- a336ee3: Every `fougere` command reads the `.env` at the project's root, a variable already set winning over it — the file a project keeps the address of its database or its search engine in.

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/defaults@0.31.0-alpha.0
  - @fougere/app@0.31.0-alpha.0
  - @fougere/testing@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0
  - @fougere/adapter-sql@0.31.0-alpha.0
  - @fougere/transport-http@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0
  - @fougere/registry@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-rest@0.30.0-alpha.7
- @fougere/adapter-sql@0.30.0-alpha.7
- @fougere/app@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/defaults@0.30.0-alpha.7
- @fougere/registry@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7
- @fougere/testing@0.30.0-alpha.7
- @fougere/transport-http@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- A new project adds a package at its exact version: `save-exact` written in each package manager's own file.
- The `npm create fougere` line names no tag and puts `--` before its flags, which npm otherwise keeps for itself.
- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-rest@0.30.0-alpha.6
  - @fougere/adapter-sql@0.30.0-alpha.6
  - @fougere/app@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6
  - @fougere/defaults@0.30.0-alpha.6
  - @fougere/testing@0.30.0-alpha.6
  - @fougere/transport-http@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6
  - @fougere/registry@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- 1902739: `fougere migrate` on a project with no SQL source says there is nothing to migrate, and exits 0.
  - @fougere/adapter-rest@0.30.0-alpha.5
  - @fougere/app@0.30.0-alpha.5
  - @fougere/compiler@0.30.0-alpha.5
  - @fougere/container@0.30.0-alpha.5
  - @fougere/core@0.30.0-alpha.5
  - @fougere/defaults@0.30.0-alpha.5
  - @fougere/registry@0.30.0-alpha.5
  - @fougere/schema@0.30.0-alpha.5
  - @fougere/testing@0.30.0-alpha.5
  - @fougere/transport-http@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- e5ae7c7: The workspace starter installs TypeScript 7.
  - @fougere/adapter-rest@0.30.0-alpha.4
  - @fougere/app@0.30.0-alpha.4
  - @fougere/compiler@0.30.0-alpha.4
  - @fougere/container@0.30.0-alpha.4
  - @fougere/core@0.30.0-alpha.4
  - @fougere/defaults@0.30.0-alpha.4
  - @fougere/registry@0.30.0-alpha.4
  - @fougere/schema@0.30.0-alpha.4
  - @fougere/testing@0.30.0-alpha.4
  - @fougere/transport-http@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/defaults@0.30.0-alpha.3
  - @fougere/adapter-rest@0.30.0-alpha.3
  - @fougere/app@0.30.0-alpha.3
  - @fougere/compiler@0.30.0-alpha.3
  - @fougere/testing@0.30.0-alpha.3
  - @fougere/transport-http@0.30.0-alpha.3
  - @fougere/container@0.30.0-alpha.3
  - @fougere/registry@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Minor Changes

- c55db28: `--bare` is now `--blank`: a project with no frond and no app.

### Patch Changes

- 64cc681: `fougere migrate` names the tables it read on each source when there is nothing to do.
- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/defaults@0.30.0-alpha.2
  - @fougere/transport-http@0.30.0-alpha.2
  - @fougere/app@0.30.0-alpha.2
  - @fougere/testing@0.30.0-alpha.2
  - @fougere/adapter-rest@0.30.0-alpha.2
  - @fougere/compiler@0.30.0-alpha.2
  - @fougere/container@0.30.0-alpha.2
  - @fougere/registry@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- cfaa0bf: `yarn create fougere` works under yarn 4. Copying a template with `cpSync` answered `ENOENT` on a package yarn leaves in its zip.
- Updated dependencies [cfaa0bf]
  - @fougere/testing@0.30.0-alpha.1
  - @fougere/adapter-rest@0.30.0-alpha.1
  - @fougere/app@0.30.0-alpha.1
  - @fougere/compiler@0.30.0-alpha.1
  - @fougere/container@0.30.0-alpha.1
  - @fougere/core@0.30.0-alpha.1
  - @fougere/defaults@0.30.0-alpha.1
  - @fougere/registry@0.30.0-alpha.1
  - @fougere/schema@0.30.0-alpha.1
  - @fougere/transport-http@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- 477a843: `fougere load` refuses a file that already exists, since it may hold your weights, stages and thresholds. `--force` replaces it, and `--out` writes elsewhere.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.
- 85aff54: `fougere keys` writes `fougere.key` at the root, because `.fougere/` holds only what can be computed again. Move an existing `.fougere/root.key` there before running `fougere grant`: a new key recognizes no grant issued so far. The starter ignores `.fougere`, and a published tarball no longer carries one under `templates/`.

### Patch Changes

- Updated dependencies [4c0ebd2]
- Updated dependencies [aa2be0c]
- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [85aff54]
- Updated dependencies [2d67956]
- Updated dependencies [c5c3105]
- Updated dependencies [2d67956]
- Updated dependencies [85aff54]
  - @fougere/schema@0.30.0-alpha.0
  - @fougere/core@0.30.0-alpha.0
  - @fougere/compiler@0.30.0-alpha.0
  - @fougere/testing@0.30.0-alpha.0
  - @fougere/adapter-rest@0.30.0-alpha.0
  - @fougere/app@0.30.0-alpha.0
  - @fougere/defaults@0.30.0-alpha.0
  - @fougere/transport-http@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0
  - @fougere/registry@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/defaults@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/adapter-rest@0.29.0-alpha.3
  - @fougere/app@0.29.0-alpha.3
  - @fougere/compiler@0.29.0-alpha.3
  - @fougere/testing@0.29.0-alpha.3
  - @fougere/transport-http@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3
  - @fougere/registry@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- The CLI no longer ships the `frond`, `admin`, `api` and `blog` templates no command read; `fougere new` writes from `workspace/`, `fronds/<name>/` and `examples/`.
  - @fougere/adapter-rest@0.29.0-alpha.2
  - @fougere/app@0.29.0-alpha.2
  - @fougere/compiler@0.29.0-alpha.2
  - @fougere/container@0.29.0-alpha.2
  - @fougere/core@0.29.0-alpha.2
  - @fougere/defaults@0.29.0-alpha.2
  - @fougere/registry@0.29.0-alpha.2
  - @fougere/schema@0.29.0-alpha.2
  - @fougere/testing@0.29.0-alpha.2
  - @fougere/transport-http@0.29.0-alpha.2

## 0.29.0-alpha.1

### Minor Changes

- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.
- e4112d2: A new project is a workspace only once it has an app: `--bare` writes no `workspaces` and no pnpm `packages:`, and adding an app writes `apps/*`, so the root and the app install one `@fougere/core`. The starter's pnpm config no longer exempts `@fougere/*` from a release delay the user set.

### Patch Changes

- 0a4dce7: `testApp()` keeps a project's rows the way the project does: one naming no source is tested in memory, and no longer needs a SQLite driver it never installed — the starter's own boot test failed on every new project. The starter's vitest config lives in `tests/`, beside the test it runs.
- Updated dependencies [081f171]
- Updated dependencies [0a4dce7]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/testing@0.29.0-alpha.1
  - @fougere/adapter-rest@0.29.0-alpha.1
  - @fougere/app@0.29.0-alpha.1
  - @fougere/compiler@0.29.0-alpha.0
  - @fougere/defaults@0.29.0-alpha.1
  - @fougere/transport-http@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- b98befb: A new project names no database: `fougere new` writes no `sources:`, no `@fougere/adapter-sql`, no `better-sqlite3` and no `migrate` script, so its rows stay in memory and the boot warns. One entry in `sources:` and the `migrate` script keep them in SQLite.
- 9e17181: `fougere points` is `fougere ports`: each port of a frond with its links outside in and the realization they
  reach — `the rest of the call`, `the source`, said where no class is it — the class answering
  `Repository<Post>`, `Collect<User>` and `Present<Post>`, and `served at` for a frond another process serves.
- f7ccbed: `server: { use: [cors()] }` in `fougere.config.ts` stands srvx middlewares around what `fougere serve`
  answers beside its envelope — REST, GraphQL, and a request none of them claims, which a middleware
  may answer itself. Outside in, and never around the envelope its peers call. `serve()` takes the
  same list as `use`.

### Patch Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- 5f1c3ca: A handler extends a repository and exposes what it extends: `class PostHandler extends
Repository<Post>`, or a `PostRepository` that names its queries, serves the five CRUD operations beside
  its own. `Repository` is a generic base now — `Repository<Account, Ledger>` an aggregate, four at most —
  and `Crud(…)`, `Repository(…)` called as a function, `CrudOps`, `CrudViews` and the per-op view map are
  gone. TypeScript erases the type argument, so the scan reads it, the statement writes it as a value and
  a `frond()` written by hand states it — `{ ctor: PostHandler, repository: Post }`, refused at boot when
  missing. The boot hands the rows over after a constructor's own dependencies, so `super(posts)` is gone.
  An op answering a view (`Page<PostCard>`) closes its output; `Repository<PostPublic>` reads a whole
  handler through one. A list a storage answered crosses as a page whatever the op returned, and a page
  reads its type as one.
- a6ea665: `kysely` is a dependency of `@fougere/adapter-sql`, no longer a peer: an app installs the adapter and the driver of its engine, nothing else. The oclif and frond starters stop listing it, and the oclif starter no longer installs `better-sqlite3`.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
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
- Updated dependencies [c3da0be]
- Updated dependencies [57ddbb7]
- Updated dependencies [9e17181]
- Updated dependencies [890af9b]
- Updated dependencies [a6b601b]
- Updated dependencies [d4eab03]
- Updated dependencies [6b84cec]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
- Updated dependencies [487f25b]
  - @fougere/core@1.0.0-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/adapter-rest@1.0.0-alpha.1
  - @fougere/defaults@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/transport-http@0.28.0-alpha.1
  - @fougere/testing@1.0.0-alpha.1

## 0.8.4-alpha.0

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

- 42a31db: `fougere <op>` reads the type instead of re-testing the shape.

  `entityToArgs` was spelling `shape?.type === 'string' && shape.format === 'date-time'` to
  keep a date out of the positional slot — the test `Shapes.typeOf` owns. And `argFor`
  decided which arguments carry a declared default with `type === 'string'`, one word that
  covers three: a `text()`, a `date()` and a `oneOf()`. That is now a `Record<ShapeType,
boolean>`, so a type added to the vocabulary cannot slip through undeclared.

  Same flags, same defaults, same `--help`.

- Updated dependencies [df73bcb]
- Updated dependencies [26f7987]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/adapter-sql@0.9.0-alpha.1
  - @fougere/schema@0.9.0-alpha.1
  - @fougere/core@0.9.0-alpha.1
  - @fougere/container@0.8.3-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/defaults@0.8.3-alpha.1
  - @fougere/transport-http@0.8.3-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- `fougere check` resolves the conventions once and hands them to both placement rules, so
  `handler-declaration` prints the same addresses `outside-convention` does.

- Updated dependencies
  - @fougere/core@0.8.3-alpha.0
  - @fougere/adapter-sql@0.8.3-alpha.0
  - @fougere/defaults@0.8.3-alpha.0
  - @fougere/transport-http@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- `fougere check` reports two placements it had no words for: `outside-convention`, what
  sits in a frond and belongs to no convention, and `handler-declaration`, what a handler
  file holds besides its class. Both are warnings — they resolve today and the app runs.

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/core@0.8.2-alpha.0
  - @fougere/adapter-sql@0.8.2-alpha.0
  - @fougere/defaults@0.8.2-alpha.0
  - @fougere/transport-http@0.8.2-alpha.0

## 0.8.1-alpha.0

### Patch Changes

- Updated dependencies [9d24851]
  - @fougere/core@0.8.1-alpha.0
  - @fougere/adapter-sql@0.8.1-alpha.0
  - @fougere/defaults@0.8.1-alpha.0
  - @fougere/transport-http@0.8.1-alpha.0

## 0.8.0-alpha.0

### Patch Changes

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
  - @fougere/defaults@0.8.0-alpha.0
  - @fougere/transport-http@0.8.0-alpha.0

## 0.7.0-alpha.0

### Minor Changes

- `fougere check` reports an adapter name no dependency answers to.

  A process only knows the adapters it loaded, so an entity stating a Postgres column type
  in an app running on `adapter/memory` cannot be told from a typo. The project can: its
  dependencies name every adapter it could load. `adaptersOf` reads them, the finding is
  `unknown-adapter`, and four real demos report zero.

### Patch Changes

- 47513d2: `EntityTypes` and `FacadeTypes` move to the CLI, which was their only reader.

  Neither derives from anything the schema owns: `EntityTypes` reads a `SchemaDescriptor`
  and touches no field, no axis and no validator, while `FacadeTypes` writes the name
  `Invocation`, which belongs to the call contract. Their two copies of `propertyKey` and
  `docCommentOf` become one. Removed from the `@fougere/schema` root with no deprecated
  re-export.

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
  - @fougere/adapter-sql@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1
  - @fougere/defaults@0.6.0-alpha.1
  - @fougere/transport-http@0.6.0-alpha.1

## 0.6.0-alpha.0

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
  - @fougere/defaults@0.5.0
  - @fougere/container@0.5.0
  - @fougere/schema@0.5.0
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
  - @fougere/defaults@0.5.0-alpha.1
  - @fougere/schema@0.5.0-alpha.1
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
  - @fougere/container@0.2.0-alpha.2
  - @fougere/core@0.2.0-alpha.2
  - @fougere/defaults@0.2.0-alpha.2
  - @fougere/schema@0.2.0-alpha.2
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
  - @fougere/cli-ui@0.2.0-alpha.1
  - @fougere/container@0.2.0-alpha.1
  - @fougere/core@0.2.0-alpha.1
  - @fougere/runtime@0.2.0-alpha.1
  - @fougere/schema@0.2.0-alpha.1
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
  - @fougere/cli-ui@0.2.0-alpha.0
  - @fougere/container@0.2.0-alpha.0
  - @fougere/core@0.2.0-alpha.0
  - @fougere/runtime@0.2.0-alpha.0
  - @fougere/schema@0.2.0-alpha.0
  - @fougere/transport-http@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/cli-ui@0.1.0-alpha.0
  - @fougere/container-fougere@0.1.0-alpha.0
  - @fougere/core@0.1.0-alpha.0
  - @fougere/runtime@0.1.0-alpha.0
  - @fougere/schema@0.1.0-alpha.0
  - @fougere/transport-http@0.1.0-alpha.0
