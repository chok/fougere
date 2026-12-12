# Known issues

Fact — where — state. The reasoning lives in `fougere-notes/docs/notes/`.

- **A remote's listeners are read once.** `listenersOf` (`boot/remote.ts`) indexes the cards at
  the first `discover`, like the routes, so a subscriber added to a running remote is not seen
  until the announcer restarts. Stated 2026-10-02, the day cards began to carry `listens`.
- **A listener in an app is unreachable from a frond another process serves** — an app has no `url`.
  The announcer calls a listener, and nothing calls a Nuxt app: `blog` behind `fougere serve`
  and `search` hosted by Nuxt reach each other in no direction. Measured 2026-10-01 on a
  scratch `shop`. Giving `search`'s process a `url`, or `blog` back in the Nuxt process, is the
  answer; a carrier is the other.
- **A remote that never answered is a hole only `Emit<T, A>` refuses.** Asked at the first
  announcement and unreachable, its listeners are unknown: `Emit<T>` warns that the fact did not
  reach it and goes on, `Emit<T, A>` refuses the announcement (`remoteListenersOf`,
  `module/fact/Emissions.ts`). Once reached, a remote that stops is a subscriber that fails — `ERR …
  unreachable`, the announcement goes on. Nothing is queued in either case: that is a carrier's.
- **A `Pipe<T>` link in a frond the announcer did not read is not found.** The card states the
  `Fact<T>` an op listens to and never a link (`facadeOps`, `boot/card.ts`): a link is ordered by
  the fact's owner and stops the announcement when it throws, which a card read late cannot
  promise.
- **The declared topology and an op's `reach` count the listeners read from CODE, never those
  read off a card** — `declaredTopologyOf` (`module/topology/declared.ts`) and `reachOf`. A served frond
  reaching `mail` through its card draws no edge to it.
- **A log line never crosses** — `remoteListenersOf` leaves `logLine` out, since delivering it
  is a call and a call writes lines. A destination in another process receives that process's
  lines only.

- **An op's `reach` does not see a fact, where the declared topology now does.** `servedBy`
  indexes a dep key to ONE frond and an announcement reaches every listener, so `reachOf`
  (`EffectiveOperationModel.ts`) counts a façade crossing and not an announced one — and with it
  `hops`, the sampling that always keeps an op with hops, and the k6 threshold `base + hops *
  perHop`. Measured 2026-09-14 on `demos/pipe-split`: `declaredTopologyOf` reports three edges out
  of `blog` and `fougere explain blog/default/Post.publish` answers `reach: { fronds: [], hops: 0 }`.
  Left as is on purpose — those three numbers are the operator's, and widening `servedBy` to
  `Map<string, string[]>` moves a sampling rate and a load threshold at once.
- **A card does not carry `reach`, so a chain stops at the first neighbour.** `CardOp`
  (`core/src/wire/card/CardOp.ts`) publishes everything an op states about itself — `input`,
  `output`, `kind`, `cardinality`, `errors` — except where its own work goes. And `reachOf`
  (`EffectiveOperationModel.ts`) reads `handler.deps` against the fronds THIS process places
  remotely, so `hops` is a WIDTH, how many remote fronds one handler calls, never a depth.
  Measured 2026-09-17. While a repository is one process nothing notices: what is local to a
  neighbour is already paid in its latency, and the caller measures that. The day a neighbour
  splits, every caller under-counts in silence and `base + hops * perHop` keeps naming the
  figure that was true before it. Left as is on purpose, 2026-10-15: composing depth card by card
  needs the worst op of each neighbour (a dep names a frond, not an op), a figure that exists only
  once every neighbour answered, a `visited` trail, and a guess between serial and parallel calls —
  all of which a trace already MEASURES. When the threshold proves wrong, it is set from traces.
- **A fact received with a field its reader does not declare is refused** — `deliver`
  (`module/fact/Emissions.ts`) hands it to the local dispatch, whose validator refuses unknown keys
  (`InputValidator.unknownIn`): strict like an input, where a fact read off a wire would rather
  be tolerant. Hence the order `wire/drift.ts` asks for — readers first, then the sender — even
  for a field ADDED. Measured 2026-10-08 on `demos/emit-multirepo/search`: `postPublished` with
  one key more → `extra: Unknown field`, 1 of 1 listener refused. Met on a Debezium envelope,
  whose top-level keys vary with the Debezium version.
- **A `ref()` added to a table that already exists gets no foreign key, and the boot believes
  it has one.** The additive pass has no `addForeignKey` (`diff/Change.ts`), and `relationChecksOf` reads
  what the source PROMISES, not what the live table holds, so it reads nothing either. Measured
  2026-09-14 on `site/.data/site.db`: the same dangling insert passes there and is refused on a
  fresh database. `onDelete` widens it rather than adding a second hole: `keyed` answers from
  what the source PROMISES, so the guard steps aside for a key the live table never got, and a
  cascade declared on an old table is carried out by nobody. A LIMIT and not a defect to chase:
  the pass is additive by design, a key cannot be added to a table holding rows that already
  break it, and `drift` is where it would be said — it reads nullability today and the engine's
  introspection carries no foreign key (`ColumnMetadata`, measured 2026-09-14). The fix is one
  statement by hand, or a fresh table. `fougere migrate` does not add it either.
- **Writes naming one target across two sources go one at a time** — `marksInTransactions`
  (`core/src/module/relation/Marks.ts`) locks the mark with `update(id, change)`, which is exclusive,
  and holds it across the call to the owner. Measured 2026-11-09, 8 writers, a 5 ms call: one target
  144/s against 1163/s unmarked on Postgres, 107 against 1033 on MySQL, 95 against 716 on SQL Server;
  targets spread 931, 819 and 458. On SQLite the transaction holds the file: 170/s against 1400 either way.
- **Two processes on SQLite whose rows name each other can wait on each other until the call times out**
  — each holds its one connection across its call to the other, which needs that connection to answer.
  Reasoned from `marksInTransactions`, not measured. Stated 2026-11-09.
- **A source with no transaction arbitrates in one process** — `marksInProcess`, for memory, files and
  D1. A second process writing the same rows is not seen.
- **A write inside `Together`, and an `update` handed a function, take no mark** — they read their
  targets and a delete at the same time still passes. A frame's transaction is already open, and such
  an update decides its keys inside its own.
- **`list({ limit })` is refused on SQL Server** — `SqlStorage` calls `.limit()`, and the engine answers
  `Incorrect syntax near '@1'`. Measured 2026-11-09 on SQL Server 2022.
- **A process carrying only its own frond cannot MIGRATE a table whose key names an entity it
  has never seen** — `ref(User): no source hosts it`, measured 2026-09-14 while writing
  `defaults/tests/on-delete.test.ts`. It can CHECK it: `pending` reads names and leaves `elsewhere`
  out. `fougere migrate` boots the whole project, so it carries every frond and writes the key.
- **Scanning a directory that sits under `packages/` fails** — `LogLine_base is not defined`,
  measured 2026-09-10 on `packages/log/fronds/`. The same file scanned from outside the
  workspace loads. `findWorkspaceRoot` (`compiler/src/scan/project.ts`) seeds a type program
  from the monorepo root, and the entity is then evaluated from an emit whose hoisted
  `const <Class>_base` is lost. `@fougere/log` states its frond rather than being scanned,
  which is the right form for a published package anyway — so this is a trap for a frond
  inside a workspace package, not a blocker.
- **A view of a shared table cannot name its column otherwise** — `tablesOf` (`core/src/descriptor/tables.ts`).
  Two fronds declaring `Author` in one source are two views of one table, and a column is named after the
  field in every view: a frond calling it `penName` where another says `pen` declares two columns, not one.
  Renaming is planned; `previous:` only renames a column across versions. Stated 2026-10-28.
- **A relation to a name two fronds declare resolves in its own frond first** — GraphQL's `entryOf`
  (`adapter/graphql/src/auto-register.ts`). `ref(Author)` targets the very class when it is one, else the
  `Author` of the referring frond, else the first frond declaring one: a card's `{ name }` stand-in carries
  no frond. Stated 2026-10-28.
- **A `Logger` wrapper's `child()` skips the wrapper** — `builtin/Logger.ts`. Both forms lose nothing
  else: `extends Logger` with `super(inner)` writes with the real logger's line, carry and operation,
  and `implements Partial<Logger>` with `inner` has what it leaves out forwarded as it is built
  (`linkOf`, `boot/ports.ts`; both pinned by `core/tests/ports.test.ts`). `child()` hands back a bare
  child of the real logger, so `masked.child('x').info('token=abc')` is not masked. A single
  `write(line)` every level and every child funnels through is what would make nothing bypass the
  wrapper. Measured 2026-10-01, narrowed 2026-10-27.
- **`@fougere/vite` and `@fougere/next` do not read `conventions:`** — `fougere()` calls `frondAliases`
  and `entityNamesIn` with the defaults, and `nextConfigOf` calls `resolveConventions()` with nothing, so
  a page resolves `@fronds/<name>` under `fronds/` whatever the config says. `@fougere/nuxt` reads it.
  Neither host loads the config: Next's `withFougere` answers synchronously. Stated 2026-11-06, read and
  not run. `demos/conventions` covers the scan, the boot and the CLI.
- **`conventions:` restates the directory NAMES and the import scope, nothing else** —
  `Conventions` (`core/src/config/Conventions.ts`). What a file is recognized BY stays fixed: a
  middleware extends `Middleware`, an extension `up`/`down`/`state`, and an address is the class
  name less `Handler` (`addressOf`, `wire/Facade.ts`). The README says the conventions can be
  overridden, which holds for where code lives and not for how it is read. Stated 2026-10-04.
- **The level decides what is COLLECTED, not only what is printed** — `Logger.log`
  (`builtin/Logger.ts`) returns on the threshold BEFORE `carry.push`, so a line under it reaches no
  destination either. The CLI sets `FOUGERE_LOG_LEVEL=warn` (`cli/src/main.ts`) to keep its output
  readable, and `applyConfig` lets the environment win over `logLevel:`: under `fougere call`, an
  audit destination loses every `info` a service writes. What a destination receives then depends
  on the command that started the process. Measured 2026-10-01. The fix is one line: push to the
  carry first and test the threshold only before `console[method]`.
- **A type alias of a port does not bind** — `type Log = Emit<LogLine>` then
  `constructor(private log: Log)` resolves to the key `Log`, and the boot refuses
  `'Log' is not registered`. The checker keeps the OUTER alias symbol and drops
  `<LogLine>`, so `depKeyOf` never sees the port. Recovering it means reading the alias's
  own declaration in `scan/typeRef.ts` (`parseCheckedType`). Measured 2026-09-10; the
  alias was removed rather than shipped broken.
- **`onQuery` is still a module-level list, and the path between its ends is the CONTEXT** —
  `adapter/sql/src/query/QuerySink.ts`. The producer is a Kysely built by `createSqliteSource()` BEFORE
  any app exists, and no object path runs to the consumer: an app holds `db`, never the
  source, and a Kysely's `log` is fixed at construction. What closes it is not a path but the
  stack — a sink runs SYNCHRONOUSLY inside the async context the tracer opened, so
  `statementsUnder` (`observability/src/index.ts`) reaches the operation in flight without
  anyone holding anything. The list stays module-level and that stays the open half: two apps
  in one process feed one list. `registerFlush` is the same shape read once instead of per
  line; it lives there because the host that calls `flushTelemetry()` holds a request handler,
  not an app (`demos/cloudflare-d1`, `ctx.waitUntil`).
- **A `many()` cannot be written from its own side, and the pair is not offered either.** The
  key sits on the far row — `tags.post_id`, never a column of `posts` — so
  `post.create({ tags: [...] })` has nowhere to land. It is refused now rather than dropped:
  `InputValidator` answers `Read-only` on the client door and `StorageGuard` the same for a
  handler, where the value used to reach SQLite as `no column named tags`. What a caller
  would want is to hand the tags over and have the write place the key on the other side —
  a write across two tables, which no gesture of `Storage` names. Measured 2026-09-20.
- **An un-augmented `adapters:` accepts anything, silently.** With no adapter in the program
  `EntityAdapters<TFields>` is `Partial<{}>`, which in TypeScript means "anything
  non-nullish". The RUNTIME half is closed since the adapter's format; what remains open is the type.
- **An outgoing call's line names the frond it goes to, and the address rather than the class.**
  `callLines` reads the `OperationContext` the remote facade builds (`boot/remote.ts`), which holds
  the TARGET frond and no `handler`, so the caller writes `[app:catalog] (shop:CartHandler.checkout)
  product.list` where the receiver writes `[app:catalog] ProductHandler.list`. Measured 2026-09-29
  on `demos/observability`. Left as is: the line is true, only its form differs.
- **Seeds are ordered within a process, never across two** — `orderSeeds` (`core/src/boot/seed.ts`)
  plants a `ref()` target before its referrer among the seeds THIS process hosts. A seed runs where
  its rows live (`app.storageFor`, absent elsewhere), so a referrer whose target is seeded by
  another process may be planted first, and the guard then refuses it. Stated 2026-09-23, not
  measured: nothing in the tree seeds across processes yet.
- **A seed cycle is not satisfiable by ordering** — `core/src/boot/seed.ts`, `orderSeeds`.
  It returns them as `cycle` beside `ordered` and the boot NAMES them; they are still planted
  in declaration order and the source answers — the order `fronds.ts` lists them.
- **`demos/next-blog` does not build for production INSIDE this monorepo** — a `@fougere/*` package here is
  a link to `packages/…`, whose real path holds no `node_modules`, so Next bundles it whatever
  `serverExternalPackages` says, and `adapter-sql`, loaded outside the bundle, registers `sqlite` in
  another `@fougere/core`: `sources.main: no type … no adapter claims the conventional one`. Identical at
  `4fa29d46`. An INSTALLED app does not have it: scaffolded by `create-fougere`, installed from packed
  tarballs, `next build` then `next start` answer `/`, `/posts` and `post.list`, and the server loads no
  module of `@fougere/compiler` or TypeScript (measured 2026-10-19).
- **`site/Dockerfile` is not seen running end to end** — its build stage needs more than the 5.7 GB a
  Docker Desktop VM sharing other containers gave it: the prerender holds the whole doc
  (`--max-old-space-size=4096`) and a run in two died `cannot allocate memory`. One build went through
  2026-10-19 and served `/`, `/docs`, `/blog`; the call answered `The app refused to start` on a database
  nobody had migrated, which is what the compose's `migrate` service is for. The runtime stage's needs
  were measured apart: `.output`, `.data`, `posts/` and `better-sqlite3`, alone, boot and answer.
- **A door link's declared answer with an open status is ignored, not refused** —
  `parseDeclaredAnswers` (`compiler/src/scan/handler-parser.ts`) keeps a member whose `status` is a
  number LITERAL and skips `status: number`, which is also what `next()` hands back
  (`ResponseResult`). Telling a `RestResponse<number>` written on purpose from it would need the
  type's name, and the compiler knows no door. Stated 2026-10-20.
- **`update(id, change)` cannot run on D1** — `SqlStorage.changed` (`adapter/sql/src/crud/SqlStorage.ts`)
  opens a transaction when none is open, and `kysely-d1` refuses every one: `Transactions are not
  supported yet.`, read in its source 2026-11-02. A value computed from the row there needs a single
  conditional statement, which no gesture names yet.
- **The row lock of `update(id, change)` is not measured on SQL Server** — `mssqlDialect.rowLock` is
  `touch`, the same update-onto-itself SQLite runs, and `1205` is read as contention. Postgres and
  SQLite are pinned by `adapter/sql/tests/change.test.ts` (Postgres when `FOUGERE_TEST_PG` is set),
  MySQL and SQL Server by nothing. Stated 2026-11-02.
- **A UUID key is `uuid` on Postgres only** — `columnType` (`adapter/sql/src/dialect/Dialect.ts`).
  MySQL keeps it as `varchar(255)`, SQLite and SQL Server as text: MySQL has no `uuid` type (the
  practice is `BINARY(16)`, a codec each way), and MariaDB, which has one since 10.7, is read as
  `mysql` — no engine tells the two apart. Stated 2026-11-02.
- **A session row is never swept** — `@fougere/state-session` deletes a row once its names are all
  forgotten, and keeps every other one: a caller who never comes back leaves its row behind. Nothing
  expires it yet, which is why `session: {}` admits no `maxAge`. Stated 2026-10-20.
- **The OpenAPI document reads a parameter as a string unless the signature coerces it** —
  `openApiOf` (`adapter/rest/src/openapi/document.ts`) writes `{ type: 'string' }` for `id: Primary<Post>`
  rather than the field's own shape, and leaves out the list options (`limit`, `cursor`, `orderBy`) an
  op taking the query bag reads. Stated 2026-10-20.
- **A SvelteKit page cannot import a frond `fougere sync` wrote** — `applyScaffold`
  (`cli/src/scaffold/Scaffold.ts`) states `@fronds` in `kit.alias`, which names ONE directory, and
  SvelteKit owns the `paths` of the tsconfig it generates, so the fallback onto `remotes/` has
  nowhere to be written. The other hosts read a list. Stated 2026-10-20.
- **`fougere build` compiles what an import reaches, and nothing else** — `compileProject`
  (`compiler/src/compile.ts`) follows the static imports of the config and `fronds.ts`, so a module
  loaded through a path computed at run time is not in `.fougere/build/`, and `@fronds/<name>/X.ts`
  written with its `.ts` keeps it, which no file there answers. Stated 2026-10-20.
- **A process listens on the port of its `url`** — `ServeCommand.portOf`. The `url` is where the others
  REACH it, which behind a proxy, in a container or through `binding://` is not where it listens; `--port`
  is the way out today. Stated 2026-11-25.
- **A `Crud<E>` on an entity whose `readOnly` field nothing fills serves a broken `create`** — `Create<E>`
  (`schema/src/entity/Create.ts`) is then the sentence naming that field, an editor error at every call, but the
  scan reads the sentence as a plain string parameter and every call answers `input: Required`. The boot should
  refuse it with the sentence; that is the `Create` marker's to do in the compiler chantier. Stated 2026-12-12.
- **A frond runs in one process of `processes:`**, so the same frond cannot be deployed
  twice. A name is a frond, a type, while a deployment has instances. Not implemented.
- **A `list` the handler writes itself carries no `total` in the admin** — `@fougere/admin`. An array has
  nowhere to hold it; a repository's `list` answers a page with `total`. Pagination stays exact (one row
  more than the page, `pageInfo`), only a row count may be absent.
- **A named surface serves nothing when the frond is remote** — `boot/bootstrap.ts`,
  `facadeFor` resolves a surface key in the local container only. True of all three doors.
- **`expose` is a third membership mechanism, and the membership rule is blind to it.** The
  scan sets `e.exposed`/`h.exposed`, never `surfaces`. Three readers, one inside core
  (`EffectiveOperationModel.ts`, `exposedAdapters`). `packages/decorators` holds the method-level
  `@expose` and is simply not wired yet — that is a state, not a defect.
- **The cross-source read is raw SQL while `ref()` already declares the join.** A path in
  `orderBy` is REFUSED at the door now rather than swallowed, so the join it would need is
  named as missing instead of answered unordered. The next step is the two-source demo.
- **`client({ … })` skips the links in front of `Storage`** — `withQueries` (`core/src/boot/queries.ts`)
  asks the realization itself, so a tenant filter written as a `Storage` link does not apply to a query.
  A `many()` field is typed as a column and has none. Stated 2026-12-07.
- **`reads:` and `Reads` are wired by no host** — `CreateAppOptions.sourcesFactory` is given by tests only,
  so a class asking for `Reads` refuses the boot. `connectSources` (`@fougere/adapter-duckdb`) works called
  by hand. The docs no longer mention the key. Measured 2026-12-08.
- **A computed field that reads still issues N queries — and it is now COUNTED.** The façade
  hands the presenter the PAGE (`module/presenter/PresenterExecutor.ts`), so one query per page is
  possible, and `Promise.all(rows.map(...))` inside the field body is still not refused. What
  changed is that nothing has to notice by reading: `statementsOf` (`@fougere/testing`) is the
  number in a test, `FinishedSpan.statements` is the same number in production. Refusing it
  remains open — a page size is not a constant, so there is no threshold to hard-code.
- **`client()` remains the anonymous multi-statement path, validator off** — everything else
  writes through a guarded port, `Together<[…]>` included.
- **`Mirror` holds a loop and a page contract, and nothing else** (`core/src/prefab/Mirror.ts`), on top of the repository it is.
  What it held of its own is gone — `StorageGuard` guards every write gesture now, so a page is
  judged where every other row is. The mark is the CALLER's since it read one off its own rows,
  which carry when WE wrote them: a pass that threw halfway still advanced it, and what the
  source had changed in the gap was never asked for again. `demos/mirror-catalog` keeps it in
  `PartnerCatalog` and moves it only after a pass returns.
- **A schema can say what it WAS, and the missing reader is the API.** `Card.diff`,
  `fougere freeze`, `fougere migrate --apply` are shipped; serving an old API version is not.
- **A stored fact is not VERSIONED.** It IS validated: `json(Address)` builds `properties` and
  `required` off the entity and the judge reads them — only bare `json()` admits any shape, which
  its own doc states as its object. `x-fougere-version` versions the DESCRIPTOR FORMAT, never an
  entity's contract. Remeasured 2026-09-09.
- **`flushMs: 0` is the only legal form on a Worker, and nothing says so.** `Beat.every`
  (`observability/src/Beat.ts`) defaults to 1000 ms, so an app built at module scope builds
  its exporter — and its `setInterval` — there. Cloudflare REFUSES that deployment:
  "Disallowed operation called within global scope", error 10021, measured 2026-08-23.
- **Nitro's prod trace misses lazily-loaded packages under pnpm**, which is why the hand-copy
  in `site/Dockerfile` exists.
- `graphql` dual ESM/CJS hazard in tests — use `schema.getTypeMap()`, not `printSchema()`
- **A hop is drawn as CLIENT and SERVER only when the receiver says it crossed** —
  `observability/src/otlp/OtlpExporter.ts`, `kindOf`. The sender knows it (`OperationContext.toAnotherProcess`,
  set by `boot/remote.ts`), the receiver only through `invocation.fromAnotherProcess`, which
  `transport/http/src/server.ts` writes. A receiver written by hand — the bare socket of
  `observability/tests/trace.test.ts` — writes nothing, so its span stays `INTERNAL`. Measured
  2026-09-23.
- **Replicas booting together plant the same seeds** — `runSeeds` (`core/src/boot/seed.ts`) asks
  `list()` and inserts when it is empty, with no lock, and every process runs `seeding()` in its own
  ascent. Measured 2026-09-17, 4 Bun replicas on one Postgres 17: 10 or 15 rows instead of 5 in 3
  runs of 8; with `unique()` no duplicate, but a replica REFUSES its boot
  (`Seed 'note' failed … A row with these values already exists`).
- **A field whose type changes cannot be migrated, even when no row is at risk** — `Plan.ts`
  (`adapter/sql/src/step/`), the `retyped` case, refuses with `no conversion is derivable, write
  the migration`, and there is nowhere to write it: the ALTER is run by hand against the engine.
  Two cases share the refusal. A WIDENING (`integer` → `number`) leaves every stored row valid,
  so it is derivable and is still refused. A change of NATURE
  (`text` → `number`) is a decision about rows already stored — what `'abc'` becomes — and
  belongs to whoever owns the data, beside the frozen version that needs it. Stated 2026-10-04.
- **`fougere migrate` run twice at once races itself** — the boot no longer migrates, so replicas
  do not race it; two release steps started together still would (`ADD COLUMN` has no guard,
  `delta`, `diff/Change.ts`). One migration per deployment is the operator's line.
- **Under npm, bun or yarn, the starter's `tsc` is TypeScript 6** — `@fougere/compiler` depends on
  `@typescript/typescript6`, whose `@typescript/old` is `typescript@6` and is hoisted beside the project's own
  TypeScript 7, so the two `tsc` binaries race for `node_modules/.bin`. A fresh install runs 6, a later
  `npm install -D typescript` runs 7. pnpm links direct dependencies only. Measured 2026-11-11 on
  `0.30.0-alpha.4`; it goes when the scan leaves TypeScript 6, with TypeScript 7.1's stable API.
- **`fougere new` depends on the network and on each host tool's pinned major** — the shell is
  `npx`'d at scaffold time. A tool that changes what it writes inside its major (a config file
  renamed, a flag dropped) breaks `fougere new` for everyone until `scaffold.json` follows; `door:check`
  is where it is seen. Moving a major is a deliberate edit of that file.
- **`unique()` builds two unique indexes on a fresh table** — `createTableSQL` writes the column
  constraint (`<table>_<column>_key`) and `delta` adds `<table>_<column>_idx` through `indexSQL`
  for the same column, so every write on it is checked twice. Measured on Postgres 17, 2026-09-17.
- **Under Bun, a schema refused while a module loads surfaces as a TDZ error, through jiti's module
  cache** — `Cannot access 'CheckInput' before initialization` where Node shows the `SchemaError`.
  Remeasured 2026-10-20: the import itself throws it, not the `{ ...mod }` of `toHandlerEntry`
  (`compiler/src/scan/entries.ts`) this entry used to blame; Bun's native `import()` and jiti with
  `moduleCache: false` both report the real error. `fougere dev` loads without the cache and `fougere
  serve` natively, so `check`, `call` and `migrate` under Bun are where it shows. Turning the cache off
  for the scan is not the fix: an entity class is compared by identity across the modules that import it.
- **`contains` and `ne` do not mean the same thing in memory and in SQL** — memory searches the
  characters (`includes`, `core/src/storage/Store.ts`), SQL builds an unescaped `like`
  (`adapter/sql/src/crud/SqlStorage.ts`), so `%` and `_` become wildcards: `contains: '%'` on a title
  `abc` returns 0 rows in memory, 1 in SQL. Measured 2026-12-04. `ne` keeps `null` rows in memory
  (`Object.is`) and SQL `!=` drops them (read, not executed). The memory fake is the reference; SQL
  must follow. Reasoning: `fougere-notes/docs/notes/la-condition-est-une-donnee-2026-12-04.md`.

## Settled

One line each, kept because a past version of this file asserted the opposite.

- **A dependency nothing answers refuses the BOOT, not the first call** — the boot reads what each
  class DECLARES against `has()` in the scope of its frond, after the ascent since `up` registers
  too (`boot/unregistered.ts`, `dependency-unregistered`). A host port is answered by its link and a
  facade another process serves by its stand-in, so neither refuses. The rule is the boot's: the
  container answers `has()` and knows no policy about what a class may ask for. Pinned by `core/tests/unregistered.test.ts`. A neighbour's `AuthorRepository` used to
  answer `'AuthorRepository' is not registered` at the first call; the check found a host port link
  registered under its own name, which nothing could ever resolve, and it no longer is.
- **Classes that ask for each other refuse the BOOT too** — `boot/dependencyCycles.ts`,
  `dependency-cycle`, over `Container.dependencies()`: what the container was HANDED, since a port's
  chain gives a wrapper the next link where its constructor names the port, and per scope, since a
  dependency is resolved where it is held. It used to be the container's `dependency cycle: a → b`
  at the first call. Pinned by `core/tests/dependency-cycle.test.ts`.
- **A key has one owner in a scope, and replacing it is said** — `ScopeContainer.register` and
  `registerValue` refuse a name the scope already holds; `replace`/`replaceValue` stand in place
  of what answers, here or above, and refuse a name nothing holds. A child scope masking its parent
  is still a registration. Both used to be a silent `registry.set`, which every boot rule guarding
  a key (`frond-key-taken`, `port-key-taken`) existed to get ahead of. Such a rule still
  answers first: a frond failing to install once a check refused it is answered by the check,
  with the fronds after it still installed and judged (`installing`, `boot/bootstrap.ts`). Measured 2026-10-17 over 861
  tests: the only replacements were the port chains (`install.ts`, `registerProviders`) and
  `installStubs`. Pinned by `container/tests/container.test.ts` and `core/tests/key-owner.test.ts`.
- **A package that registers at load says so in its `package.json`** — Nitro reads every module as
  free of side effects unless its package states otherwise, so `import '@fougere/adapter-sql'` was
  dropped and a built site answered `Unknown source 'sql' … answers memory`. Each adapter lists, in
  `sideEffects`, the entry an app imports for its effect and the file that registers: listed alone,
  the registering file was dropped with the pure entry that reached it (`Unknown protocol 'graphql'`).
  `@fougere/nuxt` used to read the config with TypeScript and keep what it imported, which tied Nuxt
  to the compiler. A third party's adapter states its own `sideEffects`, as npm expects. Measured on
  a `nuxt build` of `demos/nuxt-blog`, 2026-10-18. Nitro reads no `sideEffects` of a module it leaves
  EXTERNAL — every one in `nuxt dev` — so `@fougere/nuxt` keeps an external import whole: `door:check`
  answered 500 in CI until it did.
- **Core does not depend on the compiler, not even for its tests** — a core test states its fronds
  with `frond()` (`tests/fixtures-*/fronds.ts`, contracts written through `tests/contract.ts`), and
  what the scan DEDUCES is tested in `packages/compiler/tests/`. Core's devDependency on the
  compiler was the one edge closing a cycle, and pnpm 12 refuses a build over it
  (`ERR_PNPM_TASK_CYCLE`, 2026-09-24).

- **No `sources:` means memory, on every host, said as a warning** — `resolveStorage`
  (`defaults/src/storage/ResolvedStorage.ts`) is the one place that falls back. Nuxt used to impose
  SQLite, the web hosts fell back to memory at `debug`, and `fougere serve` had no storage at all.
  A `warn` and not an `info`: the CLI runs at `warn`, and losing rows at exit is what an operator must see.
  Only when no source holds rows: once one lists its `rows:`, an entity left out refuses the boot.

- **An error names itself with a LITERAL, not `new.target.name`** — `SchemaError`,
  `ContainerError`, `FougereError`. A bundler mangles a class name: measured 2026-09-18 in
  `site/apps/web/.output`, `SchemaError` ships as `class e extends Error`, so every refusal the browser
  raised was named `e`. The same mangling already bit an entity — `Product` became `f` and the
  call left as `f.list` (`app/nuxt/src/module.ts`). A subclass would now report the base's name,
  and there is none in the tree.

- **`Emit<T>` is PARTIAL, because announcing realizes the fact's `lifecycle.create`** — a
  `created()` stamped by `Emissions`, which asking the announcer for made every emitter cast
  past its own type. A missing field is still refused, by the judge that reads the fact.
  Pinned by `core/tests/emit.test.ts`, through the typed emitter.

- **A refusal says WHERE, all the way down** — `ValidationError.path` is SEGMENTS
  (`['addr', 'street']`), and `JsonSchemaValidator` keeps the engine's `instanceLocation` and its
  DEEPEST refusal: `errors[0]` on a nested shape is the parent's `Property "…" does not match
  schema.`, true and never the reason. `dotted()` writes a path for a message and nothing reads one
  back — the price a field legally named `a.b` sets. Pinned by `schema/tests/nested-path.test.ts`.

- **A descriptor is converted at the door, and a schema circulates** — `Card.fromDescriptor(…)
  .toSchema()`, which `boot/remote.ts` already did. `SchemaOrCard` had the adapters say they
  took either form, and `toTable` rebuilt the schema twice for the one nobody passed them.
  The four adapters read `SchemaView`, and `schemaOf`/`fieldsOf` are gone with the union.

- **A fresh table and a migrated one promise the same thing.** `changeSQL` states `notNull()`
  whether or not a default fills the column, and `delta` proposes a UNIQUE index for a
  `unique()` a live table never read — the statement fails on rows that already break it,
  which is the answer. Pinned by `adapter/sql/tests/diff.test.ts`.
- **`StorageGuard` guards every gesture that writes**, `upsert` and `upsertAll` included, judges
  a page before its first row lands, refuses a key the entity does not declare, and hands the
  storage the value it PARSED — the rule the client door already held. What it does NOT ask is
  what a handler is ALLOWED to write: a `readOnly` field is the server's to fill.
- **A boot that refuses releases what it took, from its FIRST line** — `bootstrap.ts`. The
  caller hands `onDispose` over before the ascent and never receives the app that would carry
  it back, and the sources and storages are opened long before an extension is asked to rise.
  `release` reads `built`, so before the app exists it runs the two levels that do. Pinned by
  `tests/lifecycle.test.ts`.
- **A composition answers for the source the work runs in** — `transacts(source)`
  (`defaults/src/storage/ResolvedStorage.ts`), the dual of `transacted`. Reading the default source's capacity
  compensated a frame whose own engine held transactions. Pinned by `defaults/tests/sources.test.ts`.
- **The data layer travels as ONE subject** — `FougereServerConfig.storage: ResolvedStorage`
  (`app/shared/src/boot.ts`), and the Nuxt codegen passes it whole. Naming a few of its members
  left `transacted` and `close` behind, under Nuxt only.
- **`output(schema)` restricts what it hands back on both realizations** — `storageOver`
  (`core/src/storage/store.ts`) applies the scope SQL puts in its SELECT. Pinned by
  `adapter/memory/tests/storage.test.ts`.

- **A key with a subject is spelled as the type, and read back by one function** — `subjectKeyOf` /
  `subjectsOf` (`core/src/wire/SubjectKey.ts`): `Repository<Post>`, `Storage<Post>`,
  `Facade<PostHandler>`, `Emit<CanBook, Verdict>`, `Together<[Account, Ledger]>`, `Collect<User>`,
  `Present<Post>`. Each port used to glue its own suffix (`PostStorage`, `postHandler`,
  `canBookAwait`, `Account+LedgerTogether`) and hold its own way back; a class named `PostStorage`
  then took a storage's key, which `storage-key-is-provider` refused. No class name holds a `<`.
- A decision has ONE owner, instantiated on its subject when the subject can be held:
  `InputValidator.of(fields, opts).validate(row)`, `Card.fromSchema(Post)`, `FieldSet.of(f).primary`.
- **A registry is an instance of `Registry<T>`, not a class of statics.** An `Adapters`
  registry was built and reverted the same day (2026-09-04): a registry earns its place when a
  name arrives as DATA — `generate: 'ulid'`, `source: 'file'` — and `sql` arrives in an import.
- `Bundle` REFUSES two schemas claiming one registration key (`card/Bundle.ts`).
- `FieldSet.primary` refuses two primaries, naming both. The absence is answered, not defaulted.
- `heritage-unresolved` under an installed package was fixed before the entry describing it was
  written (`87b4738`). Remeasured 2026-08-28 against real tarballs: nothing reported.
- A registry that cannot say what it holds is not the owner: `Generators` registers `cuid2`
  like any other name rather than switching on it, which is what let `uuid` leave without a
  branch to remove.
- **A copy does not import, so no reader count can see it.** Measured 2026-08-25: nine
  hand-written copies of four declared functions, five of them divergent.
- The shape is held on three paths: the façade validates input, `StorageGuard` validates every write,
  and the DDL emits `CHECK` for `oneOf`/`min`/`max`. `pattern`/`format` stay at the façade.
- **A decoder must answer a value it already produced.** Two doors decode — the client one on
  what arrives, `StorageGuard` on what a handler writes — because both hand the storage a PARSED
  value, which is the policy and not an oversight. Stated on `Decoder`
  (`schema/src/axis/boundary/Boundaries.ts`), pinned by `tests/boundary.test.ts`.
- The façade hands on the value it PARSED (`dispatch/HandlerFacade.ts`, `validated`).
- The `boundary` axis has ONE door, `Boundary.of` — alias and codecs resolved eagerly.
- Two remotes serving one entity is REFUSED, naming both (`boot/remote.ts`, `remoteOfFacade`).
- A split receiver ESTABLISHES its caller (`core/src/identity/CallIdentity.ts`): `serve()` refuses to start
  beyond loopback with no `verify`. Do not reintroduce a link secret.
- An operation's input contract is read from PROVENANCE, and two candidates REFUSE rather than
  one being picked by parameter order.
- A collector in another frond is not used and WARNS (`core/src/operation/verify.ts`), since `inviteUser(user: User)` reads
  its user from the request on purpose; a declared binding silences it, and names only the parameters it changes.
- `@fronds/<name>` resolves in the scan; `fougere check` reports the relative form as
  `cross-frond-import`.
- `FougereError.details` is polymorphic on purpose — the shape belongs to the PAIR.
- The signature parser reads the CHECKER, so `type CurrentUser = User | undefined` binds like
  `user?: User`.
- `OperationContract.output` has three readers including the façade; it gives the FIELDS and
  does not close the view. `kind` is resolved by `core/src/operation/EffectiveOperationModel.ts`.
