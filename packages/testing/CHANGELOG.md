# @fougere/testing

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
  - @fougere/observability@0.41.0
  - @fougere/defaults@0.41.0
  - @fougere/adapter-rest@0.41.0
  - @fougere/adapter-graphql@0.41.0
  - @fougere/adapter-memory@0.41.0
  - @fougere/adapter-sql@0.41.0
  - @fougere/app@0.41.0
  - @fougere/transport-http@0.41.0
  - @fougere/container@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
- Updated dependencies [3d0fde8]
  - @fougere/defaults@0.40.0
  - @fougere/core@0.40.0
  - @fougere/adapter-sql@0.40.0
  - @fougere/adapter-memory@0.40.0
  - @fougere/app@0.40.0
  - @fougere/adapter-graphql@0.40.0
  - @fougere/adapter-rest@0.40.0
  - @fougere/compiler@0.40.0
  - @fougere/observability@0.40.0
  - @fougere/transport-http@0.40.0
  - @fougere/container@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [84a1870]
- Updated dependencies [a61cfb5]
  - @fougere/app@0.39.0
  - @fougere/compiler@0.39.0
  - @fougere/core@0.39.0
  - @fougere/adapter-rest@0.39.0
  - @fougere/defaults@0.39.0
  - @fougere/adapter-sql@0.39.0
  - @fougere/observability@0.39.0
  - @fougere/transport-http@0.39.0
  - @fougere/adapter-graphql@0.39.0
  - @fougere/adapter-memory@0.39.0
  - @fougere/container@0.39.0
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
  - @fougere/defaults@0.38.0
  - @fougere/observability@0.38.0
  - @fougere/adapter-graphql@0.38.0
  - @fougere/adapter-memory@0.38.0
  - @fougere/adapter-rest@0.38.0
  - @fougere/compiler@0.38.0
  - @fougere/transport-http@0.38.0
  - @fougere/container@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/adapter-sql@0.37.0
  - @fougere/adapter-graphql@0.37.0
  - @fougere/adapter-memory@0.37.0
  - @fougere/adapter-rest@0.37.0
  - @fougere/app@0.37.0
  - @fougere/compiler@0.37.0
  - @fougere/defaults@0.37.0
  - @fougere/observability@0.37.0
  - @fougere/transport-http@0.37.0
  - @fougere/container@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Minor Changes

- 8f65bbc: **A test that passes has proved something.**

  - A fault, or an answer given for an operation, that no call would meet refuses the test as it starts: `faults: { 'price.total': down() }` did nothing when `price` ran in the same process, or when the name was mistyped. **A test that relied on it in silence now fails, naming the operation.**
  - A load test counts a refusal as a failure: it travels in a `200`, which was all the script looked at. It sends the parameters an operation requires, leaves out one about a row until you write its id, and no longer calls what an announcement calls.
  - `fougereTest()` runs the tests of the fronds where `conventions:` puts them, and keeps an `alias`, a `provide` and a `reporters` of yours beside its own.

  `checkAll`, `checkContract`, `checkOutput` and `checkDoors` no longer fail an entity that holds: one with a unique or an immutable field, a key not named `id`, a `json(Line)`, a name ending like another's (`AltAuthor`, `Author`), or an operation that refuses with an error of its own.

  - A neighbour answers a page as a page, and asks for the answer of an operation that gives no row, where it made one up.
  - `refused(new SoldOut('No seat left'))` sends an error of your own; `refused('SOLD_OUT')` became an `INTERNAL_ERROR`, and no longer compiles.
  - `reachableOps(app, given, remotes)` is `reachableOps(app, { given, remotes })`; `at` and `frondOf` are no longer exported.
  - **GraphQL answers an operation returning `Promise<void>`**: it was published as always answering a row of its entity, so each call failed. `rootFieldOf(app, { address: 'post', op: 'list' })` names the root field of an operation, and `schemaOf(app)` takes an app without a cast.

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
- Updated dependencies [8f65bbc]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/observability@0.36.0
  - @fougere/core@0.36.0
  - @fougere/defaults@0.36.0
  - @fougere/app@0.36.0
  - @fougere/adapter-graphql@0.36.0
  - @fougere/adapter-sql@0.36.0
  - @fougere/schema@0.36.0
  - @fougere/adapter-memory@0.36.0
  - @fougere/adapter-rest@0.36.0
  - @fougere/compiler@0.36.0
  - @fougere/transport-http@0.36.0
  - @fougere/container@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/defaults@0.35.2
  - @fougere/compiler@0.35.2
  - @fougere/app@0.35.2
  - @fougere/adapter-graphql@0.35.2
  - @fougere/adapter-memory@0.35.2
  - @fougere/adapter-rest@0.35.2
  - @fougere/adapter-sql@0.35.2
  - @fougere/observability@0.35.2
  - @fougere/transport-http@0.35.2
  - @fougere/container@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/transport-http@0.35.1
  - @fougere/core@0.35.1
  - @fougere/app@0.35.1
  - @fougere/defaults@0.35.1
  - @fougere/observability@0.35.1
  - @fougere/adapter-graphql@0.35.1
  - @fougere/adapter-memory@0.35.1
  - @fougere/adapter-rest@0.35.1
  - @fougere/adapter-sql@0.35.1
  - @fougere/compiler@0.35.1
  - @fougere/container@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Patch Changes

- 4ecd6b7: `fougere call` reads a flag as what its field is, a repeated one as a list, and hands a list its options. A command that refuses exits 1, `serve` and `dev` finish the running calls before they stop, `sync` and `logs` sign what they ask, and every command finds the project from one of its directories. `freeze` records a field as gone (`--dropped post.title`) and refuses a version another one follows. `logs --json` gives `fronds`, a list, in place of `frond`.

  What a command prints can be piped: `call` prints JSON, `keys` and `grant` lines of an `.env`, and what is said beside goes to the error output. `fougere --help` lists the commands by the moment one types them, `call post.create --help` the flags of that operation, and a mistyped command, flag or operation is answered with the nearest one. The project of `check`, `graph` and `load` is `--root`, as everywhere, and no longer a word. `ports` shows Fougere's own registries with `--all`. A project created with no app has a `dev` script.

  Three commands say what they do: `build-frond` is `pack`, `devtools` is `logs`, `load` is `load-test`. `keys` typed again prints the public key it printed the first time.

  `run(app)` of `@fougere/cli` is `new CommandLine(app).run()`.

- Updated dependencies [a8e673c]
- Updated dependencies [1a6fc45]
- Updated dependencies [66eec30]
- Updated dependencies [0af9fb7]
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
  - @fougere/adapter-sql@0.35.0
  - @fougere/defaults@0.35.0
  - @fougere/app@0.35.0
  - @fougere/adapter-graphql@0.35.0
  - @fougere/core@0.35.0
  - @fougere/compiler@0.35.0
  - @fougere/adapter-rest@0.35.0
  - @fougere/schema@0.35.0
  - @fougere/observability@0.35.0
  - @fougere/adapter-memory@0.35.0
  - @fougere/container@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
- Updated dependencies [afed316]
  - @fougere/core@0.34.0
  - @fougere/app@0.34.0
  - @fougere/adapter-sql@0.34.0
  - @fougere/adapter-graphql@0.34.0
  - @fougere/adapter-memory@0.34.0
  - @fougere/adapter-rest@0.34.0
  - @fougere/compiler@0.34.0
  - @fougere/defaults@0.34.0
  - @fougere/observability@0.34.0
  - @fougere/transport-http@0.34.0
  - @fougere/container@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Patch Changes

- 45e296a: Under `testApp()`, every answer is judged by the fields its operation declares, and one that breaks a bound fails the call: `[output] 'product.find' answers what Product forbids: price: -20 is less than 0.` A test that passed on such an answer now fails.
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

- Updated dependencies [f177e3e]
- Updated dependencies [de09317]
- Updated dependencies [d92cc64]
- Updated dependencies [f25f575]
- Updated dependencies [4bcb80e]
- Updated dependencies [65216b3]
- Updated dependencies [71cba61]
- Updated dependencies [570e38f]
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
  - @fougere/adapter-graphql@0.33.0
  - @fougere/app@0.33.0
  - @fougere/observability@0.33.0
  - @fougere/adapter-rest@0.33.0
  - @fougere/transport-http@0.33.0
  - @fougere/schema@0.33.0
  - @fougere/container@0.33.0
  - @fougere/adapter-memory@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/adapter-graphql@0.32.1
  - @fougere/observability@0.32.1
  - @fougere/app@0.32.1
  - @fougere/adapter-memory@0.32.1
  - @fougere/adapter-rest@0.32.1
  - @fougere/adapter-sql@0.32.1
  - @fougere/compiler@0.32.1
  - @fougere/defaults@0.32.1
  - @fougere/transport-http@0.32.1
  - @fougere/container@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- 891a244: A key has one owner in a scope. `register` and `registerValue` refuse a name the scope already holds, where they used to replace it in silence; `replace` and `replaceValue` stand in place of what answers, here or in a parent, and refuse a name nothing holds. A child scope may still register a name its parent holds.

  Breaking: code that registered the same name twice in one scope now throws — call `replace` where standing in its place is the point.

  A boot whose check already refused a frond now names every frond that breaks a rule, not the first. Refusals that cited `--fronds` and `remotes:` name `only:` and `fronds: { <frond>: { remote } }`.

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

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- cc5048d: `@fronds/<name>` resolves by the `paths` of `@fougere/core/tsconfig` — `fronds/<name>`, then
  `.fougere/remotes/<name>` — on every host, so a frond created while a dev server runs answers at its first
  import, with no install. A frond named apart from its directory is a `paths` entry of
  `fronds/tsconfig.json`: `fougere.frond` in a `package.json` is no longer read. `fougere sync` writes no
  `package.json`. `fougereTest()` returns a promise, and resolves `@fronds/<name>` in a test.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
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

- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- a12e105: Every entry of `sources:` writes its `type`. An entry with none used to be SQLite once
  `@fougere/adapter-sql` was imported, and `{}` a SQLite file named `fougere.db` — a meaning that
  depended on what the config happened to import. It is refused now, naming the types the process
  answers: `sources.main has no \`type\`. This process answers sqlite, pg, mysql, mssql, d1.`

  Write `main: { type: 'sqlite', path: '.data/app.db' }`. The only default left is no `sources:` at
  all, which keeps the rows in memory and says so. `Sources.byConvention` is removed.

- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.
- 0a4dce7: `testApp()` keeps a project's rows the way the project does: one naming no source is tested in memory, and no longer needs a SQLite driver it never installed — the starter's own boot test failed on every new project. The starter's vitest config lives in `tests/`, beside the test it runs.
- 5865037: `testApp({ topology: true })` boots: it used to refuse whenever `fronds:` placed a frond at an address. A test can now boot the whole project as deployed, without the other processes running.
- cfaa0bf: `testApp()` no longer loads `@fougere/adapter-sql`: a project's config imports the adapter it names, and only `statementsOf` needs it. A required peer that yarn 4 does not install stopped a new project's `yarn test`.
- 771e703: The type a projection dispatches on, named once and imported from the standard.

  Nine places re-derived the same partition of shapes — two in `@fougere/app`'s form, one in
  `@fougere/core`'s criterion, five in `@fougere/adapter-sql`, one in `@fougere/cli` — and it
  had already diverged twice: `controlOf` had no `object|array` branch that its twin
  `renderOf` carries, and `pothos.ts` documents its own bug, a bounded set falling through to
  `String`.

  `Shapes.typeOf(shape)` answers `ShapeType`, which is `JSONSchema7TypeName` from
  `@types/json-schema` less `null` — a shape states that as the `[T,'null']` union — with
  `string` in the three forms this package actually tells apart: `date`, `choice`, `text`.
  Those three are the whole of what is ours; the rest is the standard's, and a type assertion
  fails the build if `SHAPE_TYPES` and the standard ever part ways.

  `Shapes.isNullable` stays: nullability is not a type, it is the other half of `Shapes.of`.

  `@fougere/app`'s two cascades are now `Record<ShapeType, …>` tables, which no longer compile
  if a type is left out. `@fougere/adapter-sql` and `@fougere/cli` still hold theirs.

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
- Updated dependencies [73e04cd]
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
- Updated dependencies [73e04cd]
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
- Updated dependencies [7c8e2c3]
- Updated dependencies [999fe55]
- Updated dependencies [0275bea]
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
  - @fougere/adapter-graphql@0.32.0
  - @fougere/adapter-sql@0.32.0
  - @fougere/adapter-rest@0.32.0
  - @fougere/transport-http@0.32.0
  - @fougere/app@0.32.0
  - @fougere/container@0.32.0
  - @fougere/observability@0.32.0
  - @fougere/adapter-memory@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/app@0.31.0-alpha.1
  - @fougere/defaults@0.31.0-alpha.1
  - @fougere/observability@0.31.0-alpha.1
  - @fougere/transport-http@0.31.0-alpha.1
  - @fougere/adapter-graphql@0.31.0-alpha.1
  - @fougere/adapter-memory@0.31.0-alpha.1
  - @fougere/adapter-rest@0.31.0-alpha.1
  - @fougere/adapter-sql@0.31.0-alpha.1
  - @fougere/container@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1
  - @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Minor Changes

- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/defaults@0.31.0-alpha.0
  - @fougere/app@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0
  - @fougere/adapter-graphql@0.31.0-alpha.0
  - @fougere/adapter-memory@0.31.0-alpha.0
  - @fougere/adapter-rest@0.31.0-alpha.0
  - @fougere/adapter-sql@0.31.0-alpha.0
  - @fougere/observability@0.31.0-alpha.0
  - @fougere/transport-http@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-graphql@0.30.0-alpha.7
- @fougere/adapter-sql@0.30.0-alpha.7
- @fougere/app@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/defaults@0.30.0-alpha.7
- @fougere/observability@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7
- @fougere/transport-http@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-graphql@0.30.0-alpha.6
  - @fougere/adapter-sql@0.30.0-alpha.6
  - @fougere/app@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6
  - @fougere/defaults@0.30.0-alpha.6
  - @fougere/observability@0.30.0-alpha.6
  - @fougere/transport-http@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/app@0.30.0-alpha.5
- @fougere/compiler@0.30.0-alpha.5
- @fougere/container@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/defaults@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5
- @fougere/transport-http@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/app@0.30.0-alpha.4
- @fougere/compiler@0.30.0-alpha.4
- @fougere/container@0.30.0-alpha.4
- @fougere/core@0.30.0-alpha.4
- @fougere/defaults@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4
- @fougere/transport-http@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/defaults@0.30.0-alpha.3
  - @fougere/app@0.30.0-alpha.3
  - @fougere/compiler@0.30.0-alpha.3
  - @fougere/transport-http@0.30.0-alpha.3
  - @fougere/container@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.
- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/defaults@0.30.0-alpha.2
  - @fougere/transport-http@0.30.0-alpha.2
  - @fougere/app@0.30.0-alpha.2
  - @fougere/compiler@0.30.0-alpha.2
  - @fougere/container@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- cfaa0bf: `testApp()` no longer loads `@fougere/adapter-sql`: a project's config imports the adapter it names, and only `statementsOf` needs it. A required peer that yarn 4 does not install stopped a new project's `yarn test`.
  - @fougere/app@0.30.0-alpha.1
  - @fougere/compiler@0.30.0-alpha.1
  - @fougere/container@0.30.0-alpha.1
  - @fougere/core@0.30.0-alpha.1
  - @fougere/defaults@0.30.0-alpha.1
  - @fougere/schema@0.30.0-alpha.1
  - @fougere/transport-http@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.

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
  - @fougere/app@0.30.0-alpha.0
  - @fougere/defaults@0.30.0-alpha.0
  - @fougere/transport-http@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/defaults@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/app@0.29.0-alpha.3
  - @fougere/compiler@0.29.0-alpha.3
  - @fougere/transport-http@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/app@0.29.0-alpha.2
- @fougere/compiler@0.29.0-alpha.2
- @fougere/container@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/defaults@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2
- @fougere/transport-http@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- 0a4dce7: `testApp()` keeps a project's rows the way the project does: one naming no source is tested in memory, and no longer needs a SQLite driver it never installed — the starter's own boot test failed on every new project. The starter's vitest config lives in `tests/`, beside the test it runs.
- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/app@0.29.0-alpha.1
  - @fougere/compiler@0.29.0-alpha.0
  - @fougere/defaults@0.29.0-alpha.1
  - @fougere/transport-http@0.29.0-alpha.1

## 0.28.0-alpha.2

### Patch Changes

- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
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
  - @fougere/adapter-graphql@1.0.0-alpha.1
  - @fougere/defaults@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/transport-http@0.28.0-alpha.1
  - @fougere/observability@1.0.0-alpha.1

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

- 771e703: The type a projection dispatches on, named once and imported from the standard.

  Nine places re-derived the same partition of shapes — two in `@fougere/app`'s form, one in
  `@fougere/core`'s criterion, five in `@fougere/adapter-sql`, one in `@fougere/cli` — and it
  had already diverged twice: `controlOf` had no `object|array` branch that its twin
  `renderOf` carries, and `pothos.ts` documents its own bug, a bounded set falling through to
  `String`.

  `Shapes.typeOf(shape)` answers `ShapeType`, which is `JSONSchema7TypeName` from
  `@types/json-schema` less `null` — a shape states that as the `[T,'null']` union — with
  `string` in the three forms this package actually tells apart: `date`, `choice`, `text`.
  Those three are the whole of what is ours; the rest is the standard's, and a type assertion
  fails the build if `SHAPE_TYPES` and the standard ever part ways.

  `Shapes.isNullable` stays: nullability is not a type, it is the other half of `Shapes.of`.

  `@fougere/app`'s two cascades are now `Record<ShapeType, …>` tables, which no longer compile
  if a type is left out. `@fougere/adapter-sql` and `@fougere/cli` still hold theirs.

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
  - @fougere/container@0.8.3-alpha.1
  - @fougere/adapter-graphql@0.8.3-alpha.1
  - @fougere/app@0.8.3-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/defaults@0.8.3-alpha.1
  - @fougere/transport-http@0.8.3-alpha.1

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
  - @fougere/app@0.8.1-alpha.0
  - @fougere/defaults@0.8.1-alpha.0
  - @fougere/transport-http@0.8.1-alpha.0

## 0.8.0-alpha.0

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
  - @fougere/defaults@0.8.0-alpha.0
  - @fougere/app@0.8.0-alpha.0
  - @fougere/transport-http@0.8.0-alpha.0

## 0.7.0-alpha.0

### Patch Changes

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
  - @fougere/adapter-graphql@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1
  - @fougere/defaults@0.6.0-alpha.1
  - @fougere/app@0.6.0-alpha.1
  - @fougere/transport-http@0.6.0-alpha.1

## 0.6.0-alpha.0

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

- Updated dependencies [8f390d0]
- Updated dependencies [b1e1133]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0
  - @fougere/defaults@0.5.0
  - @fougere/app@0.35.0
  - @fougere/container@0.5.0
  - @fougere/schema@0.5.0
  - @fougere/adapter-graphql@0.5.0
  - @fougere/transport-http@0.5.0

## 1.0.0-alpha.1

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
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0-alpha.1
  - @fougere/adapter-graphql@0.5.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/container@0.5.0-alpha.1
  - @fougere/defaults@0.5.0-alpha.1
  - @fougere/schema@0.5.0-alpha.1
  - @fougere/transport-http@0.5.0-alpha.1
