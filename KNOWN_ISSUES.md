# Known issues

Only what does not work, or not as it should: a fact, where it is, what it costs. A choice is told in
the page of what it is about, and a missing feature is not a problem.

## To fix

- **`list({ limit })` is refused on SQL Server** — `SqlStorage` calls `.limit()`, and the engine answers
  `Incorrect syntax near '@1'`. Measured 2026-11-09 on SQL Server 2022.
- **A `Logger` wrapper's `child()` skips the wrapper** — `builtin/Logger.ts`. Both forms lose nothing
  else: `extends Logger` with `super(inner)` writes with the real logger's line, carry and operation,
  and `implements Partial<Logger>` with `inner` has what it leaves out forwarded as it is built
  (`PortLink`, `boot/PortLink.ts`; both pinned by `core/tests/ports.test.ts`). `child()` hands back a bare
  child of the real logger, so `masked.child('x').info('token=abc')` is not masked. A single
  `write(line)` every level and every child funnels through is what would make nothing bypass the
  wrapper. Measured 2026-10-01, narrowed 2026-10-27.
- **`@fougere/vite` and `@fougere/next` do not read `conventions:`** — `fougere()` calls `frondAliases`
  and `entityNamesIn` with the defaults, and `nextConfigOf` calls `resolveConventions()` with nothing, so
  a page resolves `@fronds/<name>` under `fronds/` whatever the config says. `@fougere/nuxt` reads it.
  Neither host loads the config: Next's `withFougere` answers synchronously. Stated 2026-11-06, read and
  not run. `demos/conventions` covers the scan, the boot and the CLI.
- **The level decides what is COLLECTED, not only what is printed** — `Logger.log`
  (`builtin/Logger.ts`) returns on the threshold BEFORE `carry.push`, so a line under it reaches no
  destination either. The CLI sets `FOUGERE_LOG_LEVEL=warn` (`cli/src/main.ts`) to keep its output
  readable, and `applyConfig` lets the environment win over `logLevel:`: under `fougere call`, an
  audit destination loses every `info` a service writes. What a destination receives then depends
  on the command that started the process. Measured 2026-10-01. The fix is one line: push to the
  carry first and test the threshold only before `console[method]`.
- **A session row is never swept** — `@fougere/state-session` deletes a row once its names are all
  forgotten, and keeps every other one: a caller who never comes back leaves its row behind. Nothing
  expires it yet, which is why `session: {}` admits no `maxAge`. Stated 2026-10-20.
- **An op of a `fronds.ts` written by hand that states no `output` is masked by its handler's entity at the top
  only** — the boot has no type to read, so `{ user }` answered under no `output` lets a `writeOnly` field out.
  The scan reads the type; by hand, state `output`. Measured 2026-12-14.
- **GraphQL answers nothing on an app, or a surface, that serves commands alone** — the specification wants one query
  field, so every request hears `Type Query must define one or more fields.` (`schemaOf`, `adapter/graphql/src/app.ts`).
  The other way round, reads alone, is served. Stated 2026-12-15.
- **A process listens on the port of its `url`** — `ServeCommand.portOf`. The `url` is where the others
  REACH it, which behind a proxy, in a container or through `binding://` is not where it listens; `--port`
  is the way out today. Stated 2026-11-25.
- **`client({ … })` skips the links in front of `Storage`** — `EntityQuery` (`core/src/boot/EntityQuery.ts`)
  asks the realization itself, so a tenant filter written as a `Storage` link does not apply to a query.
  A `many()` field is typed as a column and has none. Stated 2026-12-07.
- **`flushMs: 0` is the only legal form on a Worker, and nothing says so.** `Beat.every`
  (`observability/src/Beat.ts`) defaults to 1000 ms, so an app built at module scope builds
  its exporter — and its `setInterval` — there. Cloudflare REFUSES that deployment:
  "Disallowed operation called within global scope", error 10021, measured 2026-08-23.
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
- **`unique()` builds two unique indexes on a fresh table** — `createTableSQL` writes the column
  constraint (`<table>_<column>_key`) and `delta` adds `<table>_<column>_idx` through `indexSQL`
  for the same column, so every write on it is checked twice. Measured on Postgres 17, 2026-09-17.

## Between processes

- **A remote's listeners are read once.** `RemoteRouter.listenersOf` indexes the cards at
  the first `discover`, like the routes, so a subscriber added to a running remote is not seen
  until the announcer restarts. Stated 2026-10-02, the day cards began to carry `listens`.
- **A listener in an app is unreachable from a frond another process serves** — an app has no `url`.
  The announcer calls a listener, and nothing calls a Nuxt app: `blog` behind `fougere serve`
  and `search` hosted by Nuxt reach each other in no direction. Measured 2026-10-01 on a
  scratch `shop`. Giving `search`'s process a `url`, or `blog` back in the Nuxt process, is the
  answer; a carrier is the other.
- **A remote that never answered is a hole only `Emit<T, A>` refuses.** Asked at the first
  announcement and unreachable, its listeners are unknown: `Emit<T>` warns that the fact did not
  reach it and goes on, `Emit<T, A>` refuses the announcement (`FactListeners`,
  `module/fact/`). Once reached, a remote that stops is a subscriber that fails — `ERR …
  unreachable`, the announcement goes on. Nothing is queued in either case: that is a carrier's.
- **A `Pipe<T>` link in a frond the announcer did not read is not found.** The card states the
  `Fact<T>` an op listens to and never a link (`AppCard.operation`): a link is ordered by
  the fact's owner and stops the announcement when it throws, which a card read late cannot
  promise.
- **The declared topology and an op's `reach` count the listeners read from CODE, never those
  read off a card** — `declaredTopologyOf` (`module/topology/declared.ts`) and `OperationResolution.reach`. A served frond
  reaching `mail` through its card draws no edge to it.
- **A fact received with a field its reader does not declare is refused** — `deliver`
  (`Emissions.deliver`) hands it to the local dispatch, whose validator refuses unknown keys
  (`InputValidator.unknownIn`): strict like an input, where a fact read off a wire would rather
  be tolerant. Hence the order `DriftReport` asks for — readers first, then the sender — even
  for a field ADDED. Measured 2026-10-08 on `demos/emit-multirepo/search`: `postPublished` with
  one key more → `extra: Unknown field`, 1 of 1 listener refused. Met on a Debezium envelope,
  whose top-level keys vary with the Debezium version.
- **Two processes on SQLite whose rows name each other can wait on each other until the call times out**
  — each holds its one connection across its call to the other, which needs that connection to answer.
  Reasoned from `TransactionMarks`, not measured. Stated 2026-11-09.
- **Seeds are ordered within a process, never across two** — `orderSeeds` (`core/src/boot/seed.ts`)
  plants a `ref()` target before its referrer among the seeds THIS process hosts. A seed runs where
  its rows live (`app.storageFor`, absent elsewhere), so a referrer whose target is seeded by
  another process may be planted first, and the guard then refuses it. Stated 2026-09-23, not
  measured: nothing in the tree seeds across processes yet.
- **A named surface serves nothing when the frond is remote** — `boot/Membership.ts`,
  `facadeFor` resolves a surface key in the local container only. True of all three doors.

## Rows

- **A `ref()` added to a table that already exists gets no foreign key, and the boot believes
  it has one.** The additive pass has no `addForeignKey` (`diff/Change.ts`), and `Relations.checksOf` reads
  what the source PROMISES, not what the live table holds, so it reads nothing either. Measured
  2026-09-14 on `site/.data/site.db`: the same dangling insert passes there and is refused on a
  fresh database. `onDelete` widens it rather than adding a second hole: `Relations.isKeyed` answers from
  what the source PROMISES, so the guard steps aside for a key the live table never got, and a
  cascade declared on an old table is carried out by nobody. A LIMIT and not a defect to chase:
  the pass is additive by design, a key cannot be added to a table holding rows that already
  break it, and `drift` is where it would be said — it reads nullability today and the engine's
  introspection carries no foreign key (`ColumnMetadata`, measured 2026-09-14). The fix is one
  statement by hand, or a fresh table. `fougere migrate` does not add it either.
- **A write inside `Transaction`, and an `update` handed a function, take no mark** — they read their
  targets and a delete at the same time still passes. A frame's transaction is already open, and such
  an update decides its keys inside its own.
- **A `Transaction` opened in a frond with no view of a shared entity writes through the whole table** — `Frames.memberOf`
  (`core/src/module/frame/Frames.ts`). With one view in the process the frame takes it; with several, a frond its family
  inherits from has none of its own and reaches the union, every field optional. Stated 2026-12-14.
- **A caller replacing a `json(Line)` field loses what the server wrote in it** — a `readOnly` field inside is
  refused, and a patch replaces the value whole. Stated 2026-12-14.
- **`update(id, change)` cannot run on D1** — `SqlStorage.changed` (`adapter/sql/src/crud/SqlStorage.ts`)
  opens a transaction when none is open, and `kysely-d1` refuses every one: `Transactions are not
  supported yet.`, read in its source 2026-11-02. A value computed from the row there needs a single
  conditional statement, which no gesture names yet.
- **The row lock of `update(id, change)` is not measured on SQL Server** — `mssqlDialect.rowLock` is
  `touch`, the same update-onto-itself SQLite runs, and `1205` is read as contention. Postgres and
  SQLite are pinned by `adapter/sql/tests/change.test.ts` (Postgres when `FOUGERE_TEST_PG` is set),
  MySQL and SQL Server by nothing. Stated 2026-11-02.

## Tools

- **Scanning a directory that sits under `packages/` fails** — `LogLine_base is not defined`,
  measured 2026-09-10 on `packages/log/fronds/`. The same file scanned from outside the
  workspace loads. `findWorkspaceRoot` (`compiler/src/scan/project.ts`) seeds a type program
  from the monorepo root, and the entity is then evaluated from an emit whose hoisted
  `const <Class>_base` is lost. `@fougere/log` states its frond rather than being scanned,
  which is the right form for a published package anyway — so this is a trap for a frond
  inside a workspace package, not a blocker.
- **A door link's declared answer with an open status is ignored, not refused** —
  `parseDeclaredAnswers` (`compiler/src/scan/handler-parser.ts`) keeps a member whose `status` is a
  number LITERAL and skips `status: number`, which is also what `next()` hands back
  (`ResponseResult`). Telling a `RestResponse<number>` written on purpose from it would need the
  type's name, and the compiler knows no door. Stated 2026-10-20.
- **A SvelteKit page cannot import a frond `fougere sync` wrote** — `applyScaffold`
  (`cli/src/scaffold/Scaffold.ts`) states `@fronds` in `kit.alias`, which names ONE directory, and
  SvelteKit owns the `paths` of the tsconfig it generates, so the fallback onto `remotes/` has
  nowhere to be written. The other hosts read a list. Stated 2026-10-20.
- **Nitro's prod trace misses lazily-loaded packages under pnpm**, which is why the hand-copy
  in `site/Dockerfile` exists.
- **Under npm, bun or yarn, the starter's `tsc` is TypeScript 6** — `@fougere/compiler` depends on
  `@typescript/typescript6`, whose `@typescript/old` is `typescript@6` and is hoisted beside the project's own
  TypeScript 7, so the two `tsc` binaries race for `node_modules/.bin`. A fresh install runs 6, a later
  `npm install -D typescript` runs 7. pnpm links direct dependencies only. Measured 2026-11-11 on
  `0.30.0-alpha.4`; it goes when the scan leaves TypeScript 6, with TypeScript 7.1's stable API.
- **Under Bun, a schema refused while a module loads surfaces as a TDZ error, through jiti's module
  cache** — `Cannot access 'CheckInput' before initialization` where Node shows the `SchemaError`.
  Remeasured 2026-10-20: the import itself throws it, not the `{ ...mod }` of `toHandlerEntry`
  (`compiler/src/scan/entries.ts`) this entry used to blame; Bun's native `import()` and jiti with
  `moduleCache: false` both report the real error. `fougere dev` loads without the cache and `fougere
  serve` natively, so `check`, `call` and `migrate` under Bun are where it shows. Turning the cache off
  for the scan is not the fix: an entity class is compared by identity across the modules that import it.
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
