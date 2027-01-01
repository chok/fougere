# CLAUDE.md

Guidance for Claude Code working in this repository.

## What is this

Fougere is a TypeScript framework built on ONE idea: **the core tells what a thing IS from
how it is realized, wherever either is written.** Derivations read the first only, so the
second changes without touching it. A realization written inside a definition — a column
type on a field, a table on an entity — is accepted sugar: it fixes the value for every
reader, and moving it to the config later changes nothing derived. What to check is never
"does it name something outside itself" but "does a derivation read a realization": `schema`
reads nothing of `adapters:`, which only `adapter/sql` reads. The two things this file used
to call its two ideas are its two readings:

1. **Single-schema** — what a definition yields is *derived* from it: one Entity class (`class Post extends entity({...})`) generates validation, DB tables (Kysely), GraphQL types (Pothos), form contracts, API surfaces.
2. **The gradient** — how it is realized is *chosen apart* from it: a Frond (entities + handlers + collectors + seeds) runs in-process or in its own process behind JSON-RPC, with **identical user code**. `fronds:` in `fougere.config.ts` says what an app is made of — an entry per frond, whose `extends:` names the one it inherits code from, and whose key names a module when a package brings it — and `processes:` says which process runs which frond, and where each answers.

Reference docs: `site/apps/web/content/` — `docs/` (concepts, then tasks by need, then Extending), `reference/`, and the tutorial, projected from `demos/tutorial/` by `site/apps/web/modules/tutorial.ts`. An old docs URL is a line of `site/apps/web/redirects.json`.

## Commands

```bash
pnpm install
pnpm run build                     # packages only — required before demos if dist/ is missing
pnpm -r test                       # `-r build` is NOT the same: it also runs nuxt/next/vite
                                   # build across the front-ends, which no test needs
pnpm -r typecheck                  # covers site/fronds + demos/*/fronds

pnpm -C packages/schema test
pnpm -C packages/schema vitest run tests/entity.test.ts

pnpm -C site migrate               # the boot only READS the schema: a SQL-file project migrates
                                   # first (site, *-blog demos, oclif-catalog)
pnpm -C site dev                   # :3000 — vitrine + docs + blog Frond
pnpm -C demos/nuxt-blog dev:blog   # blog Frond alone in its process (:4100)
pnpm -C demos/nuxt-blog dev        # Nuxt app (:3000), blog reached where processes: places it
                                   # remove processes: → same app in-process
pnpm -C demos/schema-ecommerce dev # Apollo Server on :4000
pnpm -C demos/container-basics dev
pnpm -C demos/core-scanner dev
pnpm -C demos/ports-swap dev        # one handler: two PSPs, the refusal, a chain, and a host port
pnpm -C demos/transport-chain dev  # one handler, six behaviours — the wrappers that carry its calls
pnpm -C demos/config-reload dev     # one boot, a real SIGHUP, a drain — and what a re-read cannot change
pnpm -C demos/mirror-catalog dev    # two passes over a source that only answers ?page=&since=
pnpm -C demos/sse-live dev         # live fan-out to readers who are not trusted peers
pnpm -C demos/split-playground dev  # the processes as Web Workers in one tab: split, fail, an operator's rule, client://
pnpm -C demos/log-destinations dev # two destinations for one line, and the frond that names neither
pnpm -C demos/shared-parent dev    # one frond holds what a family shares, and answers nothing
pnpm -C demos/two-apps dev         # two apps and a process over one project — what each one carries
pnpm -C demos/ask-quorum dev       # `Emit<T, A>` — the announcement that waits, across three processes
pnpm -C demos/observability dev    # three processes; `pnpm load` (k6) and `pnpm signoz` beside it
pnpm -C demos/transaction-frame dev   # two writes that stand or fall as one — then uncomment `sources:`
pnpm -C demos/crossing-cost dev    # a chain of three, and the config line that decides what it costs
pnpm -C demos/oclif-catalog dev --help  # a frond as a terminal — topics, flags and help derived
pnpm -C demos/boot-refusals dev    # twelve projects that do not hold — a code, a subject, a file
pnpm -C demos/on-delete dev        # restrict, cascade, set null — the engine, then the guard
pnpm -C demos/input-in-place dev   # `input: { email: string }` — the type in the signature, judged by REST and GraphQL
pnpm -C demos/cache-per-entity dev # one class `Cache<T>`, built once per entity it is asked for
pnpm -C demos/no-compiler dev      # fronds written by hand, booted by Node alone — no scan, no TypeScript
pnpm -C demos/conventions dev      # all ten names changed — what the config moves, and what tsconfig must say
pnpm -C demos/test-gradient test   # 53 tests, 44 of them from a one-line file
pnpm -C demos/test-gradient e2e    # the browser rung — a form that states no rule of its own
```

## Monorepo layout

A directory is a **family**; a family only exists when its name states an invariant.
The npm name repeats the family only when the bare word would be ambiguous — `sql`
alone could be a driver, `nuxt` could only ever be the Nuxt module.

```
packages/
  schema/              @fougere/schema        entity(), field vocabulary, 4 axes, validation
  error/               @fougere/error         FougereError, PublicError, a class per kind — under everything,
                                                zero deps
  registry/            @fougere/registry      one answer per name — under schema, on `error` alone
  container/           @fougere/container     type-based DI, on `error` alone
  graph/               @fougere/graph         a labelled directed multigraph and its four questions —
                                                order, cycles, components, reach. Zero deps
  compiler/            @fougere/compiler      the scan: source → descriptors. The one package that
                                                needs a filesystem and a TypeScript program
  core/                @fougere/core          the phases below, and what sits outside them
    src/descriptor/      what a frond is made of, whoever produced it: FrondDescriptor, the entries, Fronds
    src/boot/            what createApp does with it: AppBoot (assemble, install, raise), InstalledFrond (a frond mounted here, its steps in `install()`), AppLifecycle, seed,
                         remote, and what is BUILT from an app: its identity card, its runners
    src/dispatch/        what happens per call: Execution (one call, a method per step: validate, bind, invoke, complete, respond), HandlerFacade, Dispatcher, the route registry, the validators and projectors, argument resolution, InFlight
    src/wire/            what travels, and the values a call is made of: Call, Invocation, RouteAddress, Emit,
                         CallLog, the operation contract, its signature and binding plan, errors, middleware
    src/prefab/          what a user declares: Repository<…>, Present<T>, Collect<T>, Mirror
    src/builtin/         what every app has without asking: the logger
    src/crypto/          one port, two realizations — node and webcrypto
    src/entry/           the ways in: OperationCalls, one address's operations as code or a door calls
                         them, transport.ts the transport, door.ts a door's cycle
    src/descriptor/index.ts  what it takes to PRODUCE a descriptor — the fourth entry, `@fougere/core/descriptor`,
                         read by the scan. The main entry serves what an app RUNS
    src/storage/         where rows live from core's side: the port, the frame that derives its
                         thirteen gestures from four (store.ts), and what a criterion compares
    src/module/          a SUBJECT the kernel wires but does not know — `event/` (the emission, and
                         the `Event` marker), `collector/` (its binding source and its
                         realization), `presenter/` (the presentation its chain makes), `relation/` (refs and onDelete
                         under the guard, `RowHosts`, the three readings it serves across processes),
                         `frame/` (Transaction), `topology/` (the
                         declared half). The kernel is cut by PHASE, a module by SUBJECT;
                         `arch:cycles` reads each `module/<x>` as a family, so two modules reading
                         each other fail CI. `standard.ts` lists the seven an app stands on, and nothing else in
                         `boot/` names one. Beside its moments, a module plugs into two primitives: a BINDING SOURCE
                         (`BindingSources`, `wire/BindingSourceType.ts` — bind a parameter, resolve
                         it, judge a value code wrote), asked before the request's own parts, and a
                         PRESENTATION (`dispatch/Presentation.ts`, run over an answer before the view
                         projects it). What a subject puts ON THE WIRE stays in `wire/`, `storage/`
                         and `prefab/` (`Emit`, `Event`, `Transaction`, the `kind`s of a binding,
                         `Present<T>`, `Collect<T>`): the scan and the card read it, and moving it
                         would tie `descriptor/` to a module. The operation model judges that
                         vocabulary and stays in the kernel
    src/operation/       the effective operation model — what each op IS once its producers have
                         spoken, its bindings, its protocols — and the checks run over it (`verify`)
    src/extension/       what a package registers or augments: sources, protocols, transports, states,
                         ports, binding sources — each `Fougere*` interface beside its registry
    src/frond/           what `frond()` takes: a frond written by hand, its handlers, subjects, operations
    src/config/          `fougere.config.ts`: its shape, `fronds:`, `conventions:`, `server:`
    src/project/         what a project is read from: `fronds.ts`, the aliases, the module keys
    src/identity/        who calls: the envelope a process signs, its keys, the verified call
    src/*.ts             the four entry points, what every family reads (`Reason`, `diagnostic`, `BootError`,
                         `ConfigEntry`,
                         `Findings`, `ProjectFile`, `Ctor`…)
  http/                @fougere/http          the words every HTTP door speaks — HttpMethod, ResponseResult,
                                                HttpCarrier. No router: an app mounts on an engine with `answer`
  observability/       @fougere/observability optional: a span per op, the four signals, OTLP. Core holds none of it
  defaults/            @fougere/defaults      the conventional boot — the ONE place naming container+storage+transport
                                                — booted from `fronds.ts` when the project writes one, the compiler
                                                imported only when it does not
  cli/                 @fougere/cli           commands, scaffolding, and what a command prints (src/terminal/Ui.ts)
  testing/             @fougere/testing       cases derived from an entity, doubles derived from a port
  calls/               @fougere/calls         optional: the dev panel — each call from outside and all it set off, served as rpc.calls
  log/                 @fougere/log           optional: lines to a FILE, one JSON object each — the console is Logger's
  lock/                @fougere/lock          optional: a write naming a row and its deletion wait for each other, across two
                                                sources
  workflow/            @fougere/workflow      optional: a run says a release began, and a sweep finishes it
  decorators/          @fougere/decorators    `@expose` — publishable, and imported by nobody in this repo

  adapter/                                    project the schema onto a target
    sql/               @fougere/adapter-sql       Entity → Kysely tables (SQLite/PG/MySQL/MSSQL)
    graphql/           @fougere/adapter-graphql   Entity → Pothos types/inputs/CRUD
    rest/              @fougere/adapter-rest      REST projection
    duckdb/            @fougere/adapter-duckdb    one SQL query across `sources:`
    memory/            @fougere/adapter-memory    rows in a Map — and the boot's fallback
    env/               @fougere/adapter-env       the process environment, read as values — never written
    file/              @fougere/adapter-file      one JSON per row, a directory per entity

  app/                                        the front-end
    shared/            @fougere/app           useQuery/useCommand/useFormFor, framework-free, and `answer`,
                                                the one function a host hands a request
    oclif/             @fougere/oclif         a frond's operations as a terminal — one command per op
    nuxt/ next/ react/ svelte/ vite/          @fougere/nuxt, /next, /react, /svelte, /vite
    admin/             @fougere/admin         a frond that serves an admin panel at /admin, read off the card, built with the package

  state/                                      keep a caller's state between two requests
    cookie/            @fougere/state-cookie      `cookie` in `state:` — read and written by every HTTP door
    session/           @fougere/state-session     `session` in `state:` — one cookie holds a reference, the values one row

  transport/                                  move a call between processes
    http/              @fougere/transport-http    JSON-RPC 2.0 wire (serve + client subpath)

  auth/
    better/            @fougere/auth-better   better-auth translation layer

  entry/                                      the name a human types — holds no code
    fougere/           fougere                `npx fougere`
    create/            create-fougere         `npm create fougere`
site/                  The Fougere site, built with Fougere — see site/README.md
demos/
  nuxt-blog/           FLAGSHIP — primitives, auth, draft→publish, lived split
  schema-ecommerce/    SQLite + Apollo Server
  ports-swap/          one handler, two PSPs, a chain in front of one, and `Storage` wrapped for every frond
  transport-chain/     journal, retry, a dropped line and a replay — none of it named by a handler
  config-reload/       the config re-read under a running app, the drain, and what it refuses to change
  mirror-catalog/      a copy of rows the app cannot query, and what the second pass costs
  transaction-frame/      one frame, two realizations, and the config line that picks one
  crossing-cost/       cart → pricing → catalog: 0 hops or 2, decided by `fronds:` alone
  oclif-catalog/       a frond as a terminal — every flag read off the entity, nothing declared
  observability/       three Fronds in three processes, one trace — and what the wire cost
  test-gradient/       what the declaration writes on its own, and the four rungs it runs at
  boot-refusals/       twelve projects that do not hold, and what each refusal names
  on-delete/           what a deletion does to the rows that name it — one line moves who does it
  no-compiler/         fronds written by hand: Node boots them, and neither the compiler nor TypeScript loads
  conventions/         every name a project may change, and the two TypeScript has to be told
  input-in-place/      an object type in a signature, judged like an entity at every door
  cache-per-entity/    `Cache<T>` in a shared frond, one built per entity asked for
  anchor-chain/        a path with two stops — which derivations hold rows, and which say nothing
  emit-multirepo/      two repositories, one event, and the ~80-line carrier that is not Fougere's
  rust-frond/          the far side is not TypeScript, and the validator is still ours
  cloudflare-d1/       the edge rung — scan emitted, no tsc shipped
  sse-live/            live fan-out to readers who are not trusted peers
  split-playground/    the gradient in a tab — workers as processes, a frond in the page, client://
  log-destinations/    where a line goes is the operator's line, not the domain's
  shared-parent/       a service and a middleware two fronds inherit, named by neither
  two-apps/            two apps named by their directory, a process, and the platform each carries
  ask-quorum/          `Emit<T, A>` — an announcement that waits, and what a missing answer costs
  admin-panel/ one-declaration/ express-blog/ next-blog/ sveltekit-blog/
  react-router-blog/ tanstack-blog/ multi-transport/ emit-fleet/ emit-split/
  container-basics/ core-scanner/ multi-frond/ crud-auto/ auth-better/
```

`pnpm-workspace.yaml` globs `packages/*` and `packages/*/*` rather than naming each
family — the list was a second copy of the tree, and it went stale the day a family
was added. A package's `tsconfig.json` extends the root by a relative path, so its
depth is encoded there: check it when a package moves families.

## Architecture

Entity → adapters (SQL, GraphQL, REST, forms). The schema is the source of truth; adapters
read `Entity.getFields()`. The reasoning behind each line below lives in
`fougere-notes/docs/notes/`, not here.

**A field has four axes** — `shape` (which IS JSON Schema), `role` (primary, ref…),
`lifecycle` (who writes the value and when), `boundary` (readOnly/writeOnly). A field is
recognized by its FORM: it states a `shape`. `new Field(field, key)` is the door, and a
shapeless entry is refused there. There is no fifth member: `description` is a JSON Schema
keyword, so `text({ description })` writes it INTO the shape, where it travels on a card and
lands in `json(Address)`'s properties with no one folding it in. A `meta` member beside the
shape put one sentence in two places and had it copied by hand at three sites.

**The façade validates, the storage realizes.** Client input goes through the façade (unknown
keys → `Unknown field`); handlers write freely through the storage, which applies
`RowLifecycle` (`schema/src/axis/lifecycle/`). Refusing stays the
validator's: `update: 'forbidden'` lives in `InputValidator`, patch mode.

**An entity states GROUPS of its own field names** — `unique` and `index`, the 2nd argument of
`entity()` beside `adapters`, both carried by `SchemaConstraints` and read through
`getUnique()`/`getIndex()`. They are two decisions and neither implies the other: `unique`
constrains the rows, `index` says how they are reached. A group of ONE is the word on the field
(`unique: [['slug']]` IS `unique(text())`), which is what lets a derivation drop it with its
field; a group of several is what no single field can state, and a derivation that drops a member
drops the group. The ORDER inside a group counts for both — an index on `(a, b)` serves a filter
on `a` alone and never on `b` alone. On the wire they are both LISTS under `x-fougere.role`, since
a reader sees one field at a time; `role.index` used to be a bare `true` there, which no composite
could have travelled as. Pinned by `schema/tests/declares.test.ts` and `adapter/sql/tests/ddl.test.ts`.

**`adapters:` is addressed, and the effect is the adapter's to name.**
`FougereEntityAdapters` (`schema/src/entity/EntityAdapters.ts`) is an EMPTY interface an
adapter augments from outside, so `schema` learns no engine. `adapter/sql` is its only
reader (`Column.configuration`, `adapter/sql/src/table/`), and `columnType` is indexed BY ENGINE, so an engine
the entity did not name keeps what the shape would give. `EntityAdapterSet`
(`schema/src/entity/EntityAdapterSet.ts`) owns the two levels an entry is addressed by —
adapter name, then field name — and always exists, so `getAdapters()` is never `undefined`.
What the OPERATOR decides is not stated here: it belongs in `fougere.config.ts` beside
`fronds:`, `sources:` and `ports:`. Pinned by `adapter/sql/tests/adapters.test.ts`.

**ONE door onto the engine, and a format is WRITTEN BY `Format`.** `JsonSchemaValidator`
(`schema/src/validator/JsonSchemaValidator.ts`) judges a field's value against its shape and a
declaration against the format of its key, and it is the one place that picks which of the
engine's refusals to report. What a key admits is stated in KEYS and never in JSON Schema:
`Format.object('axis/lifecycle').key('create', …).closed()` (`schema/src/lib/Format.ts`), which
produces the `$id`, the `$ref`, the `$defs` and the closing. `Format.either` tells a word from
anything else by TYPE rather than by `anyOf`, because the engine reports the LAST branch of an
`anyOf` and `create: 'nawak'` then answered `Expected "object"`; `closed()` closes with
`propertyNames`, so an unknown key is refused UNDER its own name and the message lists the legal
ones. `Axes.fieldFormat` (`schema/src/axis/Axes.ts`) composes the keys of a field the same
way, carrying each format whole and citing it by its `$id`. Each axis used to hold a validator
written by hand, whose messages copied the token lists, and `lifecycle: { craete: 'now' }`
passed; `{ shape, nawak: 42 }` was accepted and the key dropped. The tokens stay `as const` and
`Format.tokens` spreads them, because a JSON import keeps a KEY as a literal and widens a VALUE
to `string`. `shape` is cited like an axis (`schema/src/axis/shape/ShapeFormat.ts`) rather than
admitting anything: its keywords are the ENGINE's, read off `@cfworker/json-schema`'s own `Schema`
type through `satisfies`, so a keyword the engine would not judge is refused and a release of the
engine that adds one stops the build. `default`, `readOnly` and `writeOnly` are left out: an axis
states each as a rule. `{ type: 'string', minLenght: 1 }` used to pass where `lifecycle: { craete:
'now' }` was already refused, and `exclusiveMinimum` was refused because nobody had listed it. `items` holds a shape, so the format points at its OWN `$id` — `Format.ref`, a name and
not a value, because no format can hand itself over while it is being built. `properties` stays
open, since what it holds is a projection's output. The one thing a format cannot say is that the
key is MISSING, and that stays `FieldDeclarationValidator`'s line and its own sentence.
`Axis.refusals` holds what JSON cannot state: `role.relation.to` is a function. A
key set to `undefined` is read as absent. A card is judged at the same door: `reconstruct`
rebuilds, and `new Field(…, key)` refuses. Pinned by `schema/tests/field-door.test.ts` and
`descriptor.test.ts`.

`adapter/sql` states its entry the same way (`fields/SqlFields.ts`), from `DIALECTS` — the list
`DialectName` is read off too. It is validated where the adapter READS
(`Table`, `adapter/sql/src/table/`), not at `entity()`, because `entity()` runs at its own
module's evaluation. A name this process never loaded is SKIPPED: only the project can tell it
from a typo, which is what `fougere check` reports as `unknown-adapter`.

**A database carries its engine, and an engine is a class** — `Database` (`adapter/sql/src/database/`) holds the
connection, the `Dialect` and what a table is called, and everything that reads or writes a schema is asked of it:
`missing`, `migrate`, `pending`, `drift`, `plan`, `apply`. The three used to travel from function to function with
SQLite as the default of each, so leaving one out wrote SQLite's SQL to MySQL in silence. `Sqlite`, `Postgres`, `MySql` and
`SqlServer` (`dialect/`) each state what they do their own way, and nothing else compares a name; a fifth is a class
and a line of `dialects`. `MissingSchema` is what a database lacks, an empty one included, and `Migration` what a frozen step
does to it. `SqlStorage` reads as its gestures: the names and values of a row are `RowMapping`'s, a filter `Criteria`'s,
a cut `Page`'s, a held row `RowLocks`'. Pinned by `adapter/sql/tests/engines.test.ts` and `change.test.ts` on the four engines,
when `FOUGERE_TEST_PG`, `FOUGERE_TEST_MYSQL` and `FOUGERE_TEST_MSSQL` name them.

**An axis is REGISTERED, and the document is what it holds** — `Axes`
(`schema/src/axis/Axes.ts`), a `Registry<Axis>` carrying the three, and
`Axes.register('tenancy', tenancyAxis)` is how a package declares a fourth. The composed
format is rebuilt at the first declaration that follows a registration, since the registry is
what knows it changed. `Field` keeps a member per REGISTERED axis and NAMES only its shape:
`FougereFieldAxes` is the interface every axis writes its own line in — the three of the core
by a relative `declare module`, a package by `declare module '@fougere/schema'`, the way
`adapter/sql` already augments `FougereEntityAdapters`. It sits at `schema/src/`, the ROOT,
because what an axis writes on a field belongs to neither family: under `field/` it made each
axis cross a family to declare its own member, and `axis↔field` read 8 edges against 5. It is exported from `index.ts` for
exactly that; it was not, so nothing outside could augment it and the class named the three in
its place. What that bought is not a cast saved but a PORT: `Tenancy.of(field)` written the way
`new Lifecycle(field)` is — `{ tenancy?: … }` and never a `Field` — answered `TS2559, no
properties in common`, because a target whose members are all optional refuses a source sharing
none. The core never met it, sharing `lifecycle`. Reading stays structural, which is why the
three ports did not move. Where it registers is not free: a format is read
at `entity()`, so an axis registers in `vocabulary/`, the one convention directory the scan
reads BEFORE `entities/`. What stays closed is the MODEL — a field has four axes, and three
tests admit one. Pinned by `schema/tests/axis-registration.test.ts`.

**An axis IS its class, and the registry key is its name** — `Lifecycle`, `Boundary`, `Role`.
What it admits is `static format`, how a card writes it is the card's (`CardForms`, under
`projection/card/`), and what it reads is the instance, in the
words of the declaration: `new Role(field).primary`, `new Lifecycle(field).update === 'forbidden'`,
`new Boundary(field).in === 'closed'`. The instance holds the developed form, whichever way it was written: an alias
is its two codecs, `create: 'now'` is `{ now: true }`, and a field the server stamps or another table holds
is closed like `readOnly()`. There is no predicate beside a key: a second name for one fact. The trio each had — rules,
axis object, reading — was one subject cut in three, and `slot` was the name written a second
time beside the key `Axes` already holds. `slot` is gone as a WORD too: the registry says
`register(name, …)` and `Axes.names`, so a reader that called the same thing a slot was a
second vocabulary for one subject. `Field.axis(name)` is where one is read by name and
`Field.axes` where they are read together, and the cast is on the NAME — `Axes.names as (keyof
FieldDeclaration)[]`, true because a registry answers strings — never on the field, which was
`as unknown as Record<string, unknown>` at three call sites. `Reflect.get` is the same hole
under another name and `anti-slop` refuses it. WRITING a member still needs
`Object.defineProperty`: a union of keys is not assignable, and it passes through no setter,
which is what had `Object.assign(this, init)` refused over `__proto__`. A card form is OPTIONAL and only `role` has one
(`roleOnCard`): its card carries a NAME where the declaration carries a function, where `lifecycle` and
`boundary` travel as themselves and used to write `(value) => value` twice. A class cannot
`implements` an axis — the axis is its STATIC side — so `Axes.register` is where it is checked.
Pinned by `schema/tests/axis-registration.test.ts`.

**A type of a signature means one thing, written once: its MARKER** — `Markers`
(`core/src/extension/Markers.ts`), by the name the type is written with. Core has a default — an entity is the
body, a primitive the URL, a class of a constructor what the container builds — and a marker exists only where it
does not fit. Four members, each optional, each there because core calls it (`wire/Marker.ts`): `request` says which
part of the request fills the parameter (`Create`, `Update`, `Primary`, `ListOptions`), `value` what it is given
when none does (`State`, `InvocationContext`), `listens` that an announcement calls the operation (`Event`),
`answer` what an operation answering it answers (`Page`, `ListResult`). There are no families of markers:
core asks one question at a time and calls the member if it is there. The type has a value of the same name,
`Create(Post)` for `Create<Post>` (`TypeNode`, `{ of: 'Create', args: [Post] }`), which a `fronds.ts` written by hand
states and `crud()` is built of; `of` is a literal, since a bundler mangles a function's name. The scan
writes those same values: **the compiler copies a type and never says what it means** (`TypeReader`,
`compiler/src/type/`). It reads the SYNTAX, takes the value of the type's own name where its declaration sits
(`Modules.valueOf`), substitutes the generics of a base, unfolds an alias, and lets TypeScript write the type a method
leaves out; it names no type but TypeScript's own (`Promise`, `Array`, `Partial`, `Pick`, `Omit`). A type no value
stands for is kept as text — an object type of a parameter apart, which it reads as a schema with no name (`ShapeReader`)
and writes as its card, `Card.fromDescriptor({ … }).toSchema()`, since nothing else of it is left once compiled, so `input: { email: string }` is
judged like an entity (`compiler/tests/object-in-place.test.ts`) — `{ raw: '…' }`, which the boot's refusal quotes. `WrittenOperation.binding` (`core/src/frond/`)
reads where each parameter gets its value with the type in hand, and nothing recognizes it by name after. What a
constructor asks for (`Repository`, `Emit`, `Facade`) is not a marker yet. Pinned by `core/tests/markers.test.ts`,
and by `pnpm contract:prove`.

**A class is read by ONE object, and a scan holds what it holds** — `ScannedClass` (`compiler/src/source/`) is the class of
a file as TypeScript reads it and as Node runs it, opened once; what it extends, asks for, implements and answers at a door
are asked of it. `ScanContext` holds one scan's diagnostics, modules and TypeScript programs: they were variables of a module, so two
scans at once gave each other's vocabulary. There is one program per `tsconfig.json`. A refusal is found by its method's
DECLARATION (`Refusals`), since two classes may share a name. The entry of the package loads TypeScript when a door is called
(`compiler/src/index.ts`), which is what lets the terminal import it for nothing. Pinned by `compiler/tests/scan-diagnostics.test.ts`
and `refusals.test.ts`.

**A registry is an instance of `Registry<T>`** (`@fougere/registry`, the one package under schema).
`StringFormats`, `Generators`, `CardForms`, the three of `Boundaries`, `Protocols`, `Verbs` and
`BindingSources` are bare instances; `Sources` and `Transports` extend it to add `open`, and `Axes` to rebuild the
composed format a registration changes. A name has ONE answer: the same answer registered again is a
no-op, a different one is refused naming the registry, `{ force: true }` says standing in its place is the
point. It used to be a `Map.set`, so two packages registering `sqlite` lost the first in silence. A package
REGISTERS as it loads and a project states a TERM: `InstalledTerms` (`core/src/boot/`) remembers them, put in
place together at boot and undone when it fails, so a project read again keeps no word it removed and an app that
goes on running keeps its own. A `reloading` mode did it before 2026-12-28, and let any second answer pass. A registry is ONE form of an extension
point — answered by NAME; the other is answered by TYPE (a port, a host port, a middleware), read off the
class hierarchy at boot. `resolve` throws and lists what the process answers; `find` returns
`undefined` for a caller that has its own words for the absence.

**`Repository<…entities>` — the arity is the declaration.** At ONE, the repository forwards all
thirteen gestures of the entity's rows. From TWO on — `Repository<Account, Ledger>`, four at most, the
cap TypeScript itself refuses past — it is an aggregate: no default repository for any member, no
forwarded gesture, `storages` the way in, and `AggregateOwners` refuses two aggregates over one entity. A
class asking for `Repository<Ledger>` of an owned entity — a `Crud<Ledger>` does — is refused at boot
naming the owner (`aggregate-storage-reached`, `AggregateOwners.refuseStorageReached`).
`Repository` takes its storages in its constructor (`...storages`), so a class with none of its own
inherits one asking for `Storage<Post>`, which the scan reads off the checker
(`ConstructorDependencies`, `compiler/src/source/`) and the container hands over like
any dependency; a class writing its own calls `super(storage)`. What a class ASKS FOR is not what it IS —
`PostRepository` may name `Storage<User>` too — so its heritage travels beside, as
values: `extends: [Repository, Post]` (`prefab/Extended.ts`). The scan writes the HIGHEST generic class a
class is built on, whoever wrote it — climbed through `PostHandler extends PostRepository` and `Mirror<T>
extends Repository<T>` (`Heritage`, `compiler/src/source/`) — and names none: `[Crud, Post]`, `[Collect, User]`,
`[Present, Post]`, `[Rest, PostHandler]` are one reading. `AppClass.entities` (`prefab/AppClass.ts`) reads it.
Written by hand, `frond()` needs it for a collector, a presenter, and a repository whose constructor asks for
several storages, and refuses without it. `Storage<E>` is reached only by a class keeping E's rows (`core/src/boot/AggregateOwners.ts`),
which a `Mirror<BookCard>` is too: a repository that fills itself (`prefab/Mirror.ts`). The type
a constructor asks for is the key, as written: `RankedStorage<Card>` is not `Storage<Card>`, and refuses
unless something answers it — a class `RankedStorage<T>` of `services/` does, built once per type asked for
(`GenericClasses`, `boot/`; pinned by `core/tests/generic-provider.test.ts`). What a
constructor asks for is a `Dependency` (`wire/Dependency.ts`): the type by name, then its arguments, an entity
as its CLASS and anything else by name — `['Repository', PostCard]`, `['Facade', 'PostHandler']`, `'Clock'` — so core
knows `PostCard` is cut from `Post` at whatever depth it is asked. The type's name is a text because a bundler
mangles a class's; a handler is named because it may answer in another process. `Key.fromDependency` (`wire/Key.ts`) spells the container key, and that class is the one place that writes and reads them,
which is all the boot's checks read (`Subject.deps`). A wrapper in front of `Facade<PostHandler>` stands around the calls its
frond MAKES to that handler, where one in front of `Dispatcher<PostHandler>` stands around every call the handler
ANSWERS; the facade is found at the call, since a wrapper installs before it (`FrondPorts.facadeAtCall`;
pinned by `core/tests/facade-wrapper.test.ts`). A handler, a presenter, a collector
and a plain service are pointed at `<E>Repository`, and the aggregate check runs BEFORE the
allowance, so an entity an aggregate owns refuses even the built-on case, naming the owner.
The host is outside the rule: `app.storageFor()` and the `storageFactory` it hands in name
`Storage`. Pinned by `core/tests/aggregate.test.ts`.

**Turning the ring** — `reloadFougere()` (`HostedApps.reload`, `app/shared/src/server/`) builds the app again and
releases the previous one; it works because every door reaches the app through
`useFougereApp()` inside the request it serves. `app.dispose()` runs three levels in reverse
of construction: each extension's `down`, then `container.dispose()`, then
`CreateAppOptions.onDispose`. `app.drain(timeoutMs?)` closes the door and resolves once
running calls finish (counted in `dispatch/InFlight.ts`); it REJECTS on its deadline naming
what is left. A call arriving after the door closed gets `SERVICE_UNAVAILABLE`. Pinned by
`tests/dispose.test.ts` and `tests/drain.test.ts`.

**An extension brings fronds** — `Extension.fronds`, read by `createApp` BEFORE the ascent
and folded in beside `fronds:`. It is the only way an optional package can
accept an event: a subscription is a signature, and `up` receives an app that already exists.
The boot marks what it took as `FrondDescriptor.fromExtension`, which is how a report says what
the app SERVES rather than what instruments it — read by `calls`' panel, by `rpc.topology`,
and by the identity card (`boot/AppCard.ts`). The card because such a frond stands in EVERY
process that installed the extension: two of them answered `export` on `rpc.discover` and
the remote router refused, `Two remotes serve 'export'`, which left a third process able to
reach neither. `@fougere/calls` brings `KeepHandler`, `@fougere/observability`
`ExportHandler`. Pinned by `tests/from-extension.test.ts`.

**A call's `state` is declared by the extensions, and judged where it ENTERED** —
`Extension.state`, `{ user: json(User) }`, gathered by `AppLifecycle.state()` into a `StateShape`
(`core/src/wire/StateShape.ts`) once the fronds are read, so a frond's own `extensions/` declares
too, and an extension replaced by name declares nothing. One object takes a call through the classes in front of its
address and judges it, `OperationCall` (`dispatch/`), whether this process answers it (`Execution`) or sends it away
(`boot/RemoteFacade.ts`): two copies of it had drifted, and a middleware rewriting `context.invocation` was heard
across a process and ignored in this one (`core/tests/operation-call.test.ts`). It judges unless the
invocation is `fromAnotherProcess`, which only the transport receiver writes and a caller may not send
(`SentInvocation`, `transport/http/src/jsonrpc/`). After the middlewares, what they WROTE is judged, since
that is where it entered. A receiver declares nothing: the envelope proves which process wrote the
state, and judging it again made every receiver know declarations that are not its own — the blog
process of `demos/nuxt-blog` has no auth and refused `state.user`. What a handler READS is read by
the type it asks for: `collectedAs` (`module/collector/collectedAs.ts`) passes what a `Collect<User>`
answered through `json(User)`, judged and rebuilt. It used to be a `Record<string, unknown>` that
crossed as raw JSON, so `state.user.since` was a `Date` in process and a string split — measured
by the site-only audit, 2026-09-23. Core holds no user: `betterAuth()` declares `user` and
`session`, the session without its `token`, since a process trusts the one that called it
(`CallIdentity`) and never the cookie behind it. What made it possible is that an object
inside a field is read as an entity with no name (`EmbeddedFields`, `schema/src/field/`): judged, converted and
hidden by the same code as a row, a codec and a format of its own fields included. An extension is recognized by `up`, `down` or
`state` (`isExtension`, `descriptor/ExtensionEntry.ts`), the one predicate the scan and the module
keys share. Pinned by `core/tests/state.test.ts` and `defaults/tests/gradient.test.ts`.

**The auth is a frond, written in place** — `fronds: { auth: betterAuth({ … }) }`. The config
file imports the package, so the entry holds the frond itself (`FrondEntry` admits a
`FrondDescriptor`, recognized by `isFrondDescriptor`, and its key must be its name), and the
frond carries its extension (`FrondDeclaration.extensions`) — engine, `AUTH`, `user`/`session` —
which rises only where the frond is served. A process the topology does not run it in leaves it
out like any frond, so `fougere serve blog` starts no engine and migrates no session table. The `auth:` key is gone: an
extension belongs to the process, and a brought frond stands in every process, so the engine
used to start wherever the config was read. A MODULE key (`'@fougere/…'`) could not have carried
it: `import()` resolves from the file calling it, and core's default loader looked for the
package from `core/dist` — `ERR_MODULE_NOT_FOUND`, measured 2026-09-23. Under Nuxt the plugin
imports the config file and hands its `fronds` over as written, since JSON drops a class.
better-auth reads and writes through
`AuthAdapter`, a sign-up inside a `Transaction` a class of the frond asks for (`AuthRows`). Who calls is read once per request
by `Visit` (`app/shared/src/server/`), which sends the cookie again when the session was extended; a session nothing can read is
an outage, never nobody. Pinned by `core/tests/stated-modules.test.ts`, `auth/better/tests/state.test.ts`, `caller.test.ts`
and `providers.test.ts`, a whole sign-in through a provider on this machine.

**What carries a line writes none** — `CARRIES_LINE` (`core/src/builtin/LogLine.ts`), a
set the BOOT fills from `Emissions.facadesFor('logLine')`, read by `@fougere/log`'s `callLines`,
by `observability`'s `trace()` and by `calls`' ring. Keeping a line is a DISPATCH, so logging
it announces a line inside the announcement of one: `Emission cycle: logLine → logLine`.
Measured four ways on 2026-09-10 — the process hung, the call ring filled with its own
writes, `activeCalls()` counted log deliveries, and a hard-coded list missed a third
party's destination. A reentrancy flag cannot see it: the carry is asynchronous.

**`Collect<User>` and `Present<Post>` are ports, read at their own position** — a collector or a
presenter REALIZES the key it extends (`InstalledFrond`, handed to `FrondPorts`
as realizations), so a wrapper stands in front of either the way it stands in front of `Payment`:
`implements Partial<Collect<User>>` with `inner: Collect<User>` (a cache, an audit), or `implements
Partial<Present<Post>>` with `inner` (fields of its own). Two realizations refuse like any port's
(`port-implemented-twice`) and `ports:` settles them; a field two classes of one chain compute refuses,
naming both (`presenter-field-twice`, `PresentedFields`). The POSITION is each one's: `Collect<User>` is
resolved where the parameter is bound (the `collector` binding source), `Present<Post>` after the handler
and before the view (`PresenterChain`, asked by `Execution.complete`). There used to be a third mechanism, the
`install`/`steps` doors of a `ModuleExtension`, whose only user was `presenters()`. `app.extensionPoints()`
reads what answers each point — every `Registry` by name, then per frond each port's wrappers outside in
and the realization they reach (`the rest of the call`, `the rest of the request`, `the source`, said
where no class is it), the class answering `Repository<Post>`, `Collect<User>` and `Present<Post>`, and
`served at` for a frond another process serves, whose wrappers stand there — and `fougere ports` prints it,
booting the app with the schema check and the seeds left out. Pinned by
`core/tests/collect-present-ports.test.ts`, `core/tests/extension-points.test.ts`, `cli/tests/ports.test.ts`.

**The ascent is ORDERED BY CORE, and a host hands over a gesture** — `createApp` puts
`checking(options.pending)`, the values (`RisingValues`) and `seeding()` before whatever `extensions:` carries. Four
hosts assembled those two members themselves (`defaults/src/boot/`,
`app/shared/src/server/HostedApp.ts`, the Nuxt codegen as a STRING, and a demo), and eight demos wrote
nothing. Rows before a checked schema is not a host's preference to hold. `Source.pending` is
declared once and travels whole: `layerOf(storage)` (`defaults/src/storage/resolveStorage.ts`) is
the ONE place that spreads the data layer into what `createApp` takes, so a host names no member
of it — naming a few is how `transacted` and `close` were left behind once, under Nuxt only.
What a config gives `createApp` is
written once too, `ProcessOptions` (`defaults/src/boot/`), for the terminal, a host and `fougere check`. Pinned by `tests/lifecycle.test.ts`.

**The boot READS the schema and never writes it** — the `schema` member, `checking(pending)`
(`boot/checking.ts`), refuses a boot whose database is behind the entities, naming each
missing table and column and the command. Every other step of a boot checks and refuses; the one
that wrote was where replicas raced the migration (6 of 40 refused under Postgres, 2026-09-17),
where a key was believed on a table that never got it, and where `apps/nuxt` served an empty
second database with a green boot. Writing is `fougere migrate --apply`
(`cli/fronds/analysis/handlers/MigrateHandler.ts`): it boots the app as its host would, `schema`
and `seeds` replaced by name, so a brought frond's tables are migrated with the rest, then runs
what touches live data FIRST — a rename from `previous:` or the frozen chain, a drop — and the
additive half after, since renamed first a column moves rather than being added empty beside the
old one. Without `--latest` it applies what was FROZEN and nothing else: a frond never frozen, or
whose entities differ from its last version (`Bundle.diff`, the comparison `freeze` uses), is
refused by name before a database is opened, and the command exits 1. That is what makes a freeze
necessary rather than advised, the way `prisma migrate deploy` reads only the migration folders.
`--latest` is the local gesture: `previous:` read against the live table makes the database the
baseline, and a table gaining a column while keeping one no field declares is WARNED as an
undeclared rename. A `unique` and an `index`, of one field or several, are one object in SQL, `Index` (`adapter/sql/src/dialect/`): created
apart from the table, and recognized in a database by its columns, never its name. The boot asks for a unique one like for a column,
and for a plain one never, since a read alone suffers. `pending` reads names and indexes, never a target, so it is built without `elsewhere` and a process
carrying one frond reads a table whose key names an entity it never saw. A process whose database
is born with it — `:memory:`, a test — states `migrating(storage.migrate)`, or `migrates: true` on
`bootApp` and `configureFougere`, which replaces the check by name; `testApp()` does. Pinned by
`core/tests/lifecycle.test.ts`, `adapter/sql/tests/pending.test.ts`, `app/shared/tests/schema.test.ts`
and `cli/tests/migrate.test.ts`.

**The ascent** — `boot/AppLifecycle.ts`. An `Extension` states `up` and `down`, handed in
through `CreateAppOptions.extensions`. A name already declared is REPLACED, not refused.
`checking(pending)`, `migrating(storage.migrate)` and `seeding(report)` are ordinary members. The two halves
refuse in opposite ways: `up` stops at the first refusal, `down` releases every member and
sends the refusals together in an `AggregateError`. An extension belongs to the PROCESS, not
to a frond. Pinned by `tests/lifecycle.test.ts`.

**A topology has two halves, and neither may be read as the other** — `TopologyDeclaration`
(`module/topology/`), the dual of `AppCard`: the card says what this app SERVES, this
says where the rest is supposed to be. It reads `app.remotes` and `handler.deps` and calls
nobody, so `TopologyReport.declared` sits beside `fronds` and `edges` — which stay COUNTED —
and is never merged into them. The counted half cannot report a frond that never answered:
it is absent from it, so a system with a node down reads as a smaller healthy one, and
`demos/observability` at rest reported three processes as a monolith. A crossing is a dep
equal to `Key.facade(address)` of an address ANOTHER frond serves, indexed FORWARD like
`Frond.registrations` — never by reparsing a suffix — so an address nothing scanned
resolves to nothing and is left out rather than guessed. A crossing is ALSO an announcement,
and that one has no dep to read: a subscriber names nothing — accepting an `Event<T>` is the
whole subscription — so it is found from BOTH ends, the announcer's deps (`Frond.announcedEvents`)
and the listener's binding plan (`Frond.heardEvents`), which is what `Emissions`
reads rather than a type name. Three readers that each held a
piece: `rpc.topology`, `@fougere/calls`' `ServedModel` (which had its own `declared:` and its
own `hostOf`), and `fougere graph`, which now prints the frond altitude above the entity one.
Putting the two side by side found its first disagreement the same day: a frond whose code
sits in the project is SCANNED, so `fronds:` leaves it in `app.fronds`, and `topologyOf`
answered `local` for a frond every call reached over HTTP. Pinned by
`core/tests/declared.test.ts` and `observability/tests/edges.test.ts` — which is also the
first test in that package to pin a non-empty edge at all.

**A step says what it did ITSELF, and a duration cannot** — `FinishedSpan.selfMs`
(`Step`, `observability/src/trace/`), its duration minus the time it waited for what it started, operations and statements alike,
two that ran together being waited for once (`Waiting`). It took out the statements alone until 2026-12-24, so `cart.pay`
read 62 ms of its own; pinned by `observability/tests/truthful.test.ts`.
`shop:cart.checkout` in `demos/observability` reports milliseconds and almost no self: it is
not slow, it is waiting, and a column of durations reads the two the same way. Which is why
the subtraction and what runs UNDER an op are ONE subject and not two — a handler spending
30 ms in SQL had no observed child, so its self time was its whole duration and the report
named the wrong step. `Tracer` holds both doors for that reason: a statement is not
dispatched, nothing wraps a middleware around a query, and both need the same table. The
join is the STACK, not a path — a Kysely sink runs synchronously inside the async context
the tracer opened, so it reaches the operation in flight while the app holds no source.
`kind` is what that costs: a statement is a step and not a call this process answered, so
`metrics.ts` says so in a line, and it is the only reader that has to. Never negative —
children under one `Promise.all` outlast their parent, and what is measured is the time
nothing else accounts for.

**An extension opens a context with `app.within`, and acts on a call with `app.use`** — two facts, so the order of `platform:`
decides neither. A trace is opened around the call and read by whoever writes during it: with both in one list, `[log(),
observability()]` wrote its lines outside their trace, and that was the order the docs gave. Contexts are outside every
middleware and say nothing of one another, since each keeps its own slot (`ambient.slot`); a weight would have had two packages
pick a number without knowing each other. Pinned by `core/tests/within.test.ts`. Where a trace is SENT is the environment's, by
OpenTelemetry's own variables (`Collector`, `observability/src/export/`), and the name it is sent under is `app.name`: the process of
`processes:`, the app, or the project. Pinned by `observability/tests/sent.test.ts`.

**The count DETECTS and the detail EXPLAINS, which is why `spanPerStatement` is OFF** — the
charge to the parent happens either way, so `selfMs` and `statements` are the same in both
modes and a dashboard reads one span instead of forty. What the option adds is WHICH queries
ran, which is a diagnosis: turned on over the operation the count named. The CPU does not
decide it — a statement span is **658 ns** against a SQLite in-memory select at **14 µs**,
4,7 % on the fastest storage there is and 6 ns with the package absent. The VOLUME does: a
backend charges per span, and a page of forty rows exports forty. `@fougere/testing`'s
`spansOf` turns it on, because a test IS the diagnosis. Measured 2026-09-12, pinned by
`observability/tests/statements.test.ts` and `testing/tests/statements.test.ts`.

**What an op REFUSES is walked from the refusals upward, not read from its body** —
`Refusals`, `compiler/src/operation/`, carried as `OperationContract.errors` and published on `CardOp`.
Reading a handler's own body answers "at least these", which is not a contract: a guard moved
into a helper — a refactor with no change of behaviour — would silently shrink what an app
promises. Measured on `site/fronds/blog`: the body of `publish` holds ONE throw and the walk
finds four, because the three that matter live in module functions beside it. It walks UP because
there are a handful of refusal sites and many ops, and an address resolved through a port lands
on the union of what its realizations refuse — OVER-approximating, the honest direction for a
contract, where a code that cannot happen costs a dead branch and a code that can costs a
surprise. It crosses a `Facade<X>` into the frond it reaches, since what that frond refuses reaches
this op's caller; it stops only where the program holds no code — a frond synced from another
repository publishes its refusals on ITS card. A `catch` that absorbs a code is not read, which is
the same over-approximation. Pinned by `compiler/tests/refusals.test.ts` (`crosses the facade of
another frond`).

The FRAMEWORK's half does not travel (`OperationRefusals`, `core/src/wire/`). `VALIDATION_FAILED`
follows from `input`, `SERVICE_UNAVAILABLE` from being dispatched at all, `BAD_REQUEST` from
being a command, the gateway pair from a remote placement — every one already on the card, so
writing them per op would be one fact in two places. The two halves are put together where they
are READ. `INTERNAL_ERROR` is in neither: `toPublicError` replaces its message, so it is a bug
rather than a refusal. `RefusedError<Address, Op>` (`core/src/wire/`) carries the narrowing beside the class,
which knows no operation — the gain is a `switch` with a `never` default that stops
compiling when an op learns to refuse something else. `ClassWriter` writes `errors` into the
emitted scan like every other member: a contract that loses a field on disk answers differently
depending on how it was booted. Pinned by `compiler/tests/refusals.test.ts` (two hops through
helpers) and `core/tests/refusals.test.ts`.

**An error's PLACE IN THE TREE says who may read it** — `@fougere/error`. `FougereError` is what Fougere or
the app knew was wrong, `PublicError` what its caller may read, one class per kind under it (`public/`) (`ConflictError`,
`NotFoundError`…), `OutageError` a public one somebody has to be told about. An app writes its own by extending a
kind and stating `static override readonly code`: nothing is registered, and there is no list of codes, since `ErrorCode`
was an enum and a closed enum is what kept a package from naming its case. The scan finds the class of a `new`
through the checker (`Refusals.errorsIn`, `compiler/src/operation/`) and hands over the class itself, imported by the generated `fronds.ts`; one its file
does not export refuses (`error-not-exported`). The card writes `{ code, kind }` off it (`core/src/boot/AppCard.ts`). The class
does not cross a process and the kind does: `ErrorParser.parse` rebuilds a `ConflictError` whose `code` is `SOLD_OUT`. Inside one project the class comes back: a process keeps the fronds the others run
(`CreateAppOptions.elsewhere`), and `RemoteFacade.asDeclared` finds the class by its code among what the operation declares, then `FougereError.as`
makes one without running its constructor. Pinned by `testing/tests/error-apart.test.ts`. A failure has a `trackingId`
that comes BACK with it, so nothing is carried on the way there (`FougereError.trackingId`, written by `Logger`, `core/src/builtin/ErrorFormat.ts`): who stops it, a door or a
listener, writes it whole, who lets it through writes a line without a stack, the caller receives the `trackingId`. The door cycle
alone makes an error public, or one failure would be two. Every
door asks `toPublicError` (`core/src/wire/`), and the HTTP status is `@fougere/http`'s (`statusOf`), a
`Record<ErrorKind, number>`, so a kind with no status does not compile. A trace counts a refusal as `refused` and
an outage or an accident as `error`, and a log line follows it: a refusal is an `info` without a stack
(`isRefusal`, which each class answers). Pinned by `error/tests/`, `log/tests/failure-across.test.ts`
and `testing/tests/own-error.test.ts`.

**The kernel is three gestures — build a class, stand one in front of another, pass a call — and every subject is a
module around it** — `Module` (`core/src/boot/`), an abstract class whose methods are the MOMENTS of a boot (`open`,
`prepare`, `rows`, `provide`, `presents`, `settle`, `raise`, `risen`, `release`), each doing nothing until a subject
has something to do at it. `RelationModule`, `TransactionModule`, `EventModule` and the four others are read whole in
their own directory, where each was spread over eight files of `boot/`. `Modules` asks them together: the boot says
when, never who, and an app that asks for none of them boots on an empty list. What a module left out costs would be
silence, since a `ref()` asks nobody for anything, so `Needs` reads what the fronds declare and the boot refuses the
one nobody keeps, naming who asks (`need-unkept`). The rows of an entity are reached through ONE chain, a call passes
through ONE object (`OperationCall`), here or in another process. Measured 2026-12-23: 8 326 lines load without the
modules and 11 298 with them, a call costs what it did, a boot 12 µs more, and core as a whole is 389 lines longer.
Pinned by `core/tests/modules.test.ts`.

**A boot refuses with every reason it holds, and one class says them** — `BootError` (`core/src/`), whose `reasons`
are data (`Reason`: a code, a subject, a sentence, a place), never a text to read back; a `Diagnostic` is a reason and
its severity. A check pushes what it finds and the boot stops where what follows needs it to hold
(`Findings.settle`), so what is wrong further down comes at the next start; its warnings are said there too, once,
each under its code, by the one path there is. There is no subclass: nobody catches
one refusal of a boot apart from another. What a config names or says is found and judged by its `ConfigEntry`
(`new ConfigEntry('sources.main')`), for the registries that each did it in their own words. It extends
`FougereError` and not `PublicError`, so a visitor reads `The app refused to start.`, and it carries no stack, since a
reason already says where. The codes page of the site is read off the reasons and the `refuse(…)` that raise
them (`site/apps/web/modules/reference.ts`). `bootRefusals` (`core/src/boot/bootstrap.ts`)
goes through the same boot without rising, which is how `fougere check` says all a start would refuse, its sources standing in memory
(`refusalsOf`, `defaults/src/boot/`). A file of the project is imported by `ProjectFile`, which names the line that
failed. Pinned by `core/tests/boot-error.test.ts`, `findings.test.ts` and `compiler/tests/file-not-loaded.test.ts`.

**A page IMPORTS its facade, and the module is written by the scan** — `@fronds/facade`, one
`const` per address carrying the handler that answers there as a TYPE. Compiled, the whole of
`post` is `{ address: 'post' }`: the handler is named, never imported, so no server code reaches
a bundle — 1.8 MB of core is reachable from `PostHandler`, and `extends Crud<Post>` is a class
that would run in the browser. What the type buys is the page's whole contract: which operations
exist, what each answers, and what each can refuse. Thirteen row shapes were written by hand
across this tree before it, five of them incompatible versions of one Post. The address had to
travel as a LITERAL for `address.op` to be looked up, and that is why it is a generated value
rather than `facade<PostHandler>('post')`: TypeScript infers nothing once a type argument is
written by hand, and every call site writes its row type. `useFormFor(Post)` keeps the entity,
which is the line — a form IS a set of fields, a call is a facade. What a call may carry is typed too: the scan writes
which argument of the handler each part of a call is (`OperationType`, `core/src/projection/`), and `CallInputOf` reads its
type there, so a filter on `titel` does not compile. `useQuery` refuses what changes something for sure (a removal, an op
handed a row) and not every command, since `post.mine` is one by its name alone. An absent module fails to
resolve, loudly; a STALE one is the silent case, which `fougere check` reports as
`facade-stale`. Pinned by `compiler/tests/facade.test.ts` and `app/react/tests/facade.test.ts`.

**A scan has a THIRD projection, and it is types** — `FacadeModule` (`core/src/projection/`),
beside `emitAppOptions`. The runtime scan cannot serve as one: its operations
travel in a `Map`, and a `Map` literal widens its key to `string`, so the association between an
op and its refusals is exactly what TypeScript drops there. An interface keeps it. Of the file, only
each `{ address }` reaches a bundle, and it is rewritten whenever the app starts — `fougere build` writes it
beside the module, the Nuxt module adds a third template, and the Vite plugin writes it from
`configureServer`, which covers React, Svelte and Vite at once. `fougere sync` writes the same
module from the CARD: a frond in another repository has no sources here, and the card carries the
three facts the module needs — the addresses, the operations, and what each one refuses. The
handler's CLASS is the one thing it cannot carry, so the synthetic interface `sync` already wrote
stands in its place, its parameters written off `CardOp.params` so `Facade<PostHandler>` is called as it is here
(`posts.findById(id)`; pinned by `demos/multi-frond/test.ts`), exported by NAME rather than by default — which is why `Served.handler` is
the whole type EXPRESSION and not a path, and why `FacadeModule` is shared rather than copied:
two spellings of one format drift the day either gains a member. A code the card names and this
version has no member for is DROPPED, because the far side may be newer and a name resolving to
nothing would stop the consumer's build. A host that never generates falls back to the whole
`ErrorCode`, which is what a client had before this existed. Pinned by `cli/tests/sync.test.ts`.

**An op's REACH is the dual of its placement** — `EffectiveOperation.reach`, filled where
`placement` already is. `placement` says where an op ANSWERS, `reach` where its work GOES: the
fronds its handler crosses to, and how many of those are a process away. Both halves read the
same index — `Fronds.servingFacade`, read by `Frond.reachedBy` (`descriptor/`), shared with the declared topology so a
crossing is recognized once. Read from the HANDLER: a dependency is declared on the constructor,
so every op of one handler reaches the same fronds, and saying otherwise would dress a structural
fact as a precise effect. Three constants are written down today that are all a function of one
number — `sampled: parent?.sampled ?? true` (always true), `BOUNDS` (one list for every op), and
a load script's `p(95)<500` (one threshold for every op). An op that hops twice is not the same
subject as one that hops none. Rendered by `fougere explain`; pinned by
`core/tests/declared.test.ts`.

**A number one process writes down for every op is a number that fits none** — three were, and
each is answered differently now that `reach` exists. The SAMPLING rate is a budget, so it is the
operator's (`observability({ sample })`, default 1) and the code answers only what a budget may
NOT touch: an op with hops is always kept, since the gap between a caller's span and a callee's IS
the wire cost and neither measures it alone. The LOAD threshold is per op and derived —
`BUDGET.base + op.hops * BUDGET.perHop`, two numbers in the generated file instead of one, read
against a `k6` threshold per tag. The histogram BOUNDS are deliberately NOT derived per op though
`reach` could: an explicit-bucket histogram aggregates only across series sharing its bounds, so
per-op bounds would silently break the panel that asks for the p95 of the whole service. They
left the library instead (`observability({ bounds })`) — a list of bounds is an operator's
decision, not a literal a package holds. Pinned by `observability/tests/sampling.test.ts`, which
runs the same fixture with and without `fronds:`.

**A host owns its own starter, and the dependency list is the registry** —
`packages/app/*/template/`, resolved by `Starters` (`cli/src/scaffold/`). The CLI held
ONE starter under `templates/apps/` while six hosts were published, so `fougere new` could only
make a Nuxt app and a `nuxt.config.ts` was written in two packages. A host appears the day the
CLI depends on it and ships a `template/`; `@fougere/vite` ships none, because it is what React
and Svelte are BUILT with rather than an app to scaffold, and the registry leaves it out without
a list saying so. Resolved with `import.meta.resolve`, never `createRequire().resolve`: a host's
`exports` states only the `import` condition, so the CJS resolver answers
`ERR_PACKAGE_PATH_NOT_EXPORTED` for every one of them. A FROND template stays in the CLI — it is
Fougere's own vocabulary, and no other package owns it. Pinned by `cli/tests/scaffold.test.ts`.

**An app's shell is its host's own tool, and a host declares only its difference** —
`template/scaffold.json`, read by `ProjectWriter.addApp` and applied by `AppShell`
(`cli/src/scaffold/AppShell.ts`). A starter copied whole froze what the host does on the day it was
written: our Nuxt tsconfig still extended `./.nuxt/tsconfig.json` when `create-nuxt` had moved to
project references. Now `create-nuxt@3`, `create-next-app@16`, `create-vite@9` or `sv@0.17 create`
writes the shell, a MAJOR pinned and moved on purpose, and Fougere adds its dependencies, its
pages, what they replace (`remove`), the facade path where TypeScript reads it (`paths` in a tsconfig, or `kit.alias` for SvelteKit, whose generated tsconfig owns its `paths`), and ONE
config gesture of three forms — `nuxtModule`, `vitePlugin`, `wrapExport` — written with `magicast`,
the library `nuxi module add` uses for the same thing. The manifest is DATA because the CLI fetches
a host as a tarball and never runs its code. An app is a workspace member, so the shell's
`packageManager` and nested `pnpm-workspace.yaml` (Next writes both) go whatever the host says.
`oclif` has no tool and keeps its whole starter. The shell is the one network step, which is why
`Shell` is injected: `cli/tests/fixtures-shell/` holds each tool's measured output, and
`door:check` runs the real ones for every host of `CHECKED` (`cli/src/composer/Offered.ts`). The
composer asks among `OFFERED` beside it, Nuxt alone: a host can be checked and reachable by `--app`
without being one the project proposes. No starter names the workspace: `Project.around` (`core/src/project/Project.ts`) is
the nearest directory, up from the app, holding `fronds/` — or a config file, holding none yet —
and Nuxt, Vite, Next and the oclif starter all read it, so `root` is an EXCEPTION written only when
the fronds sit elsewhere; every starter used to write `'../..'`, a fact the tree already stated.
`@fougere/next/config` gained a `default` condition: the shell writes `next.config.ts`, which Next
loads through `require`.
A frond's EXAMPLE page is the CLI's (`templates/examples/<frond>/<host>/`, `Starters.example`), never the
frond's: a frond names no host, so the page lands in each app of a host that has one, once, as the
user's code — `blog` gives `/posts` on Nuxt, Next, React and SvelteKit.

**A command prints a result a pipe can read, and refusing is throwing** — `Command` (`cli/src/command/`), the base of
every class of `cli/app/commands/`. `CommandLine` reads the words against the entity of the command, refuses a flag or a
word it does not have, prints what was thrown on the error output and exits 1; a command writes none of it.
`ReportCommand` is one that prints what its operation answers, whole with `--json`. `Ui` keeps the result on the standard
output and what is said beside it on the other. `call` reads each flag through the contract of the operation (`TypedCall`),
which also writes its `--help`. What `freeze` records and `migrate` applies is one object, `FrozenVersions`
(`cli/src/frozen/`). Pinned by `cli/tests/call.test.ts`, `host.test.ts` and `freeze.test.ts`.

**An extension may answer under a path of its own, in every host** — `Mount` (`core/src/`), `Extension.mount`,
asked by `answer` (`app/shared/src/answer.ts`) once no door took the request; Nuxt and Vite ask it before their own routes
(`mountedPage`). `@fougere/admin` serves its panel so, `@fougere/auth-better` its sign-in, which only Nuxt mounted before.
The path of the admin is the name the project gives the frond that extends it: `backoffice: { extends: '@fougere/admin' }`
is `/backoffice`. The panel is React Admin, built with the package and embedded in its code (`scripts/embed.ts`), so a project installs neither React nor
a bundler; a class extending `Admin` says who enters, and `check` runs before every call of `/admin/call`, which reads the
session on every host. What the screens show is `AdminModel` and `AdminResource` (`app/admin/src/resource/`), read off the
card whole: the row an operation names is `CardParam.identifies`, and a page's card holds the fronds another process runs
(`AppCard.forPage`). Under `fougere serve` a call that carries a cookie or an origin is a page's (`CallServer.isOfPage`), unless calls
are signed. Pinned by `app/admin/tests/`, against a real app, `app/shared/tests/mount.test.ts` and
`core/tests/page-card.test.ts`.

**`fougere load-test` writes the scenario the app already describes** — `cli/app/commands/LoadTestCommand.ts`
over `loadScript` (`@fougere/testing`), which was exported, tested, and called by one script by
hand while the file it generates said `Generated by \`fougere load-test\``. It reads the SCAN, not a
boot: a boot migrates and seeds, which describing a project may not do — `loadScript` takes
`{ fronds }` rather than an `App` for exactly that. What it derives is the ops, a body per op from
the entity's own fields, and the envelope from `frameCall`; what it marks as the operator's is the
weights, the stages and the thresholds, in the file where they sit. Pinned by `cli/tests/load.test.ts`.

**What a caller gives an operation is read once** — `CallFields` (`core/src/dispatch/`): the parameters, the fields of the
body, then how a list is paged, sorted and filtered, each with its shape and whether it is required, a patch requiring none.
`fougere call` and `@fougere/oclif` each guessed it apart, and `product:update` had no way to say which row. Pinned by
`core/tests/call-fields.test.ts` and `app/oclif/tests/shape.test.ts`.

**In development the app follows its sources, whoever hosts it** — `HostedApps.booted` starts a `Restarts`
(`app/shared/src/server/`) when `NODE_ENV` says so and the fronds are read from the project: a change is forgotten from the
module cache, the generated files written again, the app booted again. `ProjectSources` holds the watching and the forgetting,
for `fougere dev` too. Nuxt hands its fronds over and restarts by itself. Pinned by `app/vite/tests/dev-server.test.ts`, on a
real Vite server.

**Next is told three things, and a page waits for its visitor** — `BuildConfig` (`app/next/src/`): what stays out of the bundle,
where `@fronds` is, and the loader that writes an entity's name in its file, since neither bundler of Next can be told to keep one.
`PageRequest` asks for the request before the app boots, or Next renders the call once, while it builds. Pinned by
`app/next/tests/real-app.test.ts`, a real app built and started; the repository is on the Next a new user gets, since the 15
it forced hid that a production page of 16 did not load.

**`rpc` is a registry, not an `if`** — `wire/call.ts`, `RPC_ADDRESS`, served out of
`dispatch/RouteRegistry.ts`. `app.serveRpc(op, answer)` is how an optional package declares
a reading core does not hold, and a second declaration of one name is REFUSED. An app that
never installed `@fougere/observability` answers `Unknown rpc operation 'topology'. It
serves discover.` The report shapes live in core (`TopologyReport`, `FrondPlacement`, `Edge`)
because they cross a process boundary.

**Every app boots from `fronds.ts`, and the scan only writes it** — a file beside
`fougere.config.ts`: imports and `frond()` calls, the fronds as default export and the process's
terms as `vocabulary`. `ProjectFile.appOptions` (`@fougere/core/node`) reads one, `writeAppOptions`
(`@fougere/compiler`) writes `.fougere/fronds.generated.ts` from the sources, and `appOptionsOf(root)`
(`@fougere/defaults`) is the two end to end — the project's file when it wrote one, the scan's
otherwise. `createApp` takes `fronds:` and nothing else: it took `scan:` too, and each host booted a
different way, so `demos/nuxt-blog` in-process served no `publish` and ran no middleware while
`fougere serve` did, with every test green. The file is the PROJECT's, whole — the topology filters
what a process reads, and two processes read one file. A contract the scan could not decide is not
written (`input-contract-ambiguous` refuses `emitAppOptions`), and the file each value comes from
travels as `files:` so a refusal still names it. A host that BUILDS — `@fougere/vite`, `@fougere/next`,
Nuxt — writes `.fougere/fronds.generated.ts` beside its facade, and a production install, which leaves
the compiler out as a dev dependency, boots from it (`demos/react-router-blog`, measured 2026-10-18). The compiler is an optional peer of
`@fougere/defaults`, `@fougere/app` and `@fougere/nuxt`, imported only where a project wrote no
`fronds.ts`: an app that writes its own builds and runs with TypeScript never installed
(`demos/no-compiler`). Measured cost of a boot that scans, 2026-10-18: about 20 ms, the write and the
import. Pinned by `defaults/tests/statement.test.ts`, `compiler/tests/statement.test.ts`.

**`@fronds/<name>` is resolved by a rule, read where TypeScript reads it** — `fronds/<name>`, then
`remotes/<name>`, the `paths` of `@fougere/core/tsconfig`. A tool that reads `paths` reads
them there: TypeScript, Next, Vite 8 (`resolve.tsconfigPaths`, set by `fougere()`), Nuxt's pages
(`prepare:types` writes the line into the tsconfig Nuxt generates). One that does not is handed a
table at its start — `Project.aliases` (`core/src/project/Project.ts`), for jiti, Nitro, `fougereTest()`
and Next's two bundlers, whose `paths` never map a `.js` request onto the `.ts` beside it — and it
reads the fronds only at that start anyway. A rename is a `paths` entry of the project's root `tsconfig.json`
(`FrondDirectories.names`), since TypeScript is the reader no config reaches; `fougere.frond` in a
`package.json` is gone. A frond is not a workspace member and has no `package.json`: the starter's
workspace holds the apps alone (`"workspaces": ["apps/*"]`), because Next writes `typescript ^5`
where Vite writes `~6.0.2` and no single manifest holds both. It is written with the first app
(`Workspace.holdApps`, `cli/src/scaffold/`): a project with none has no workspace, and one with an app needs
it so the root and the app install ONE `@fougere/core`, whose registries every package writes to. The package manager a project is
written for is read, never asked when it can be told (`writtenFor`,
`cli/src/scaffold/WrittenFor.ts`): `--package-manager`, the launcher's `npm_config_user_agent`,
the project around (`package-manager-detector`), then a question, then npm said aloud. yarn 1 writes
an npm project. What each one SAYS is `PackageManager` (`@fougere/cli/package-manager`), which reads
no disk: the docs write a command once, as an npm block marked `pm`, and the site's tabs
(`site/apps/web/modules/managers.ts`) and its home line say it in the reader's tool through the same table. Measured 2026-10-20: a frond created during `nuxt dev` answers at its first import,
and `door:check` runs every host under npm, pnpm, bun and yarn 4. Pinned by `cli/tests/scaffold.test.ts`
and `compiler/tests/scanner.test.ts` (the rename).

**`dev` transpiles, `serve` starts what `build` wrote** — `fougere build` compiles what the config and
`fronds.ts` reach into `.fougere/build/` (`compileProject`, `ProjectBuild` in `compiler/src/build/`), beside the
alias table and a `modules.js` importing each module key of `fronds:` from the project. `fougere serve`
boots it (`bootApp(root, { built })`) through `FrondAliases.register` — `module.registerHooks`, or
`Bun.plugin` where Bun has no hook — and loads neither jiti nor TypeScript: measured by removing both,
2026-10-20. `fougere dev` is what `serve --watch` was, watching the convention directories, since the
fronds of a `fronds.ts` carry no `source.path` and `--watch` had watched nothing since boots moved to
it. The same graph starts in 56 ms built against 77 through jiti with a warm cache and 138
cold. Under Bun, `type: 'sqlite'` is realized by `bun:sqlite` (`openOnBun`, `adapter/sql`), because
`better-sqlite3`'s binding crashes it. Pinned by `compiler/tests/compile.test.ts`.

**The names the scan reads** — `core/src/config/Conventions.ts`, read by `@fougere/compiler`. Everything else a frond states, it
states by its SHAPE; the eight convention directories and the import scope are the one place
a NAME is the declaration, and the only ones a project may restate (`conventions:` in
`fougere.config.ts`). Two of them extend the FRAMEWORK rather than declare a domain. A
`vocabulary/` file EXPORTS a term — `export const slug = StringFormats.term('slug', …)`,
`Verbs.term('total', 'query')` — and the statement lists it for the whole PROCESS, beside the
fronds (`export const vocabulary = [slug]` in `fronds.ts`, `CreateAppOptions.vocabulary`): a
registry answers every entity, whichever frond the file sits in. An entity still names the word
(`format: 'slug'`), which is what a card carries. It used to register at module level and be
imported for that effect, and Nitro dropped such a module from `demos/nuxt-blog`'s server build:
`Unknown format: 'slug'`, a 500 at the first write, measured 2026-10-18. A term an entity names and
nothing answers now refuses the BOOT (`term-missing`, `FrondReader.missingTerms`, over `NamedTerm`). An op is a
query when every verb its name uses is a read verb, and a command otherwise: there is no list of
write verbs and no refusal, since a read taken for a command still answers (ASP.NET Web API's
POST fallback, the same direction). The other,
`extensions/`, is recognized by its FORM, a module stating `up` or `down`, and it travels with
its frond: behind `fronds:` it mounts on the process serving it there, which is why no key
widens it — what must be everywhere is a frond that is everywhere, which `Extension.fronds`
already answers. The config is read BEFORE the aliases, because it names the scope they
are built from. `.fougere/` is the framework's working directory, not user vocabulary: what it holds is
recomputed from this project's sources, so it is ignored and may be deleted. There is one, at the
root, since one scan reads every app's fronds: `FACADE` and `NAMES` say where, and no app holds a copy. What cannot be recomputed
sits outside it — `remotes/`, which only the far side can write again and which is versioned, and
`fougere.key`, which no one can.
Pinned by `tests/conventions.test.ts`.

**`fronds:` says what an app is MADE OF, and `extends:` says one thing only** —
`FrondEntries` (`core/src/config/FrondEntries.ts`), judged by `FrondTree` (`boot/`). It is the INHERITOR
that names what it inherits from, and by a scalar: a name then lives in one place, so moving a
frond is one edit and removing it leaves nothing dangling, where a parent listing its own put
every name twice. It is also the form `tsconfig`, Maven and Kubernetes all chose for
inheritance — and each of the three that later opened it to a list had to write "the last one
wins". ONE level: the frond an `extends` names may not inherit itself (`frond-extends-chain`),
which is what keeps a cycle out without a cycle check, the way Cargo's single level does. A
frond a family inherits from needs NO entry of its own, so what it may not be is asked of the
NAMES rather than of the entries. A child TAKES its parent's code: it serves the parent's handlers
(`Fronds.extending`, `descriptor/Fronds.ts`), and its scope EXTENDS the parent's (`Container.extend()`), which
takes the parent's registrations and builds them itself — the way `this` is the child's in a method
the parent wrote. So `class ResendMailer extends Mailer` in the child is what the parent's
`MailService` is handed; a scope made by `createScope()` would have asked the parent to build it, and
the parent looks for `Mailer` at home. What the child registers passes before what it took, and a
value the parent was handed stays one object. Middlewares and host ports are not container keys, so
both are CARRIED lists, composed outside the child's own. Nesting says nothing about placement and nothing
about the right to CALL: two fronds still reach each other through a façade or an announced event, and
`Splittability` exempts an ancestor and no one else. A frond a family inherits from serves nothing itself,
may not be placed at an address (`frond-parent-remote`), and may not declare rows
(`frond-parent-entities`) — with no façade nothing can call it, so nothing can move it, and it stands
in every process holding one of its children. A frond a PACKAGE brings is named by the package
(`FrondKey.isPackage`, `config/`), and `mail: { extends: '@acme/mail' }` alone imports it:
`FrondSettings.modules` (`config/`) lists every module key and every package an `extends`
names, each once, and the three importers read it — `ConfigModules`, Nuxt's `BootFile` and
`compileProject` — since one of them left out is a package Nuxt or `fougere build` never imports.
Options stay on the package's own entry; on a frond they refuse. Two children of one package refuse
(`frond-key-taken`) until each answers under its own name, a package listed in `fronds.ts` and imported
again refuses (`frond-named-twice`), and an `extends` naming nothing says so (`frond-extends-unknown`).
Pinned by `core/tests/extends-package.test.ts` and `core/tests/stated-modules.test.ts`. An entry is an object, never a string — `{ extends }` for a frond, `{ options }` for a
module key — and `FrondSettings` refuses a string, naming where an address is written now. A module key is imported by the HOST, never
by core, and where it lands is read off its form — `up`/`down` means an extension. Pinned by
`core/tests/{fronds-stated,nesting,stated-modules}.test.ts`.

**Where each frond runs is `processes:`'s** — `Topology` (`core/src/config/Topology.ts`), a reading of
the config: each process with its `url` and its `fronds`. It lists the processes an app REACHES, never
the app: a process with no `url` has no meaning but "the app", so an app is every frond `processes:`
places nowhere, and starts with no name. A process is named by `fougere serve <process>`, and by
nothing else: an app is named by its directory, so no host needs a variable to say which it is; a name
with no `processes:` refuses, and so does a frond two processes run.
`placement(name)` is what a boot reads: the fronds it runs, the `url` of every frond another process
runs, and what it carries (`platform`). A frond they extend is CODE, not placement: the boot loads it
beside them, and refuses a frond the project has none of (`FrondSettings.loaded`, `config/`).
`fronds` is typed `NameOf<'frond'> | (string & {})`: the editor proposes the project's fronds and admits
one whose code lives elsewhere. It was a YAML file for a day, read by every language; it came back
here because no process outside TypeScript reads it yet, and the YAML cost the name completion, a
published schema and a variable syntax of its own. A process in another language is HANDED what
concerns it by whoever starts it. It replaced `remote:` on an entry, `only:` passed by each command, and
`FOUGERE_FRONDS`, a third filter the Nuxt module read. Pinned by `core/tests/topology.test.ts` and
`defaults/tests/boot-tree.test.ts`.

**Fougere describes the system and launches none of it** — the programs the app talks to (a search
engine, a database) are the project's `compose.yaml`, and the link is the variable the `env` source reads
a value off, written in `.env`; every `fougere` command loads that file at the project's root
(`process.loadEnvFile`, `cli/src/main.ts`), a variable already set winning. A `services:` key, a
`fougere up` that started them, a `fougere env` and a `FOUGERE_PROCESS` were built and taken out the same
day: each re-described what Compose, the environment or an argument already says. The development script
that starts it all is the project's.

**What a process carries is `platform:`'s, and what a call writes is `@fougere/log`'s** — an
extension belongs to the PROCESS, so it is listed in `platform:` as an imported value (`[log()]`),
and a process of `processes:` states its own list or carries the config's — exactly the list, nothing of
the default merged, inheritance written `[...base, …]`. The placement hands it to the boot
(`ProcessPlacement.platform`), and both hosts mount it before their own extensions. An extension under
`fronds:` refuses (`ConfigModules`, `project/`), naming the `platform:` line: it rose
in EVERY process, so a process stating its own list would have carried it anyway. An app carries its own
the same way, `apps.<name>.platform`, named by its directory under `apps/` (`Project.appAt`,
`core/src/project/`): the Nuxt module reads it off its `rootDir`, a terminal hands it to `bootApp`, any other
host is the app it runs from, and an entry naming no directory refuses. It replaced the `calls` and `observability` options of the Nuxt module,
a closed list of two packages written into the plugin by name. `log()` installs
`callLines`: two lines a call, under the frond that answers, `← <caller>` when a signed call came from
another process. The file is another extension, `file(path)`: a destination, which every line of
the process reaches, the call lines only when `log()` is carried too. It used to be core's
`loggerMiddleware`, installed by `observability` alone, so an app that did not trace wrote nothing
about its calls. The starters write the line. Pinned by `log/tests/call-lines.test.ts`.

**A line says who wrote it and what it was written DURING** — a class asking for `Logger` gets
`child(<Class>)` under its own key (`OwnLoggers`, `core/src/builtin/`), a substituted
dep like a port chain's, so the container learns nothing; a frond whose provider extends `Logger`
keeps its class whole, since a wrapper builds itself again at each `child()` (`PortWrapper.keepChildren`) and may keep a state. `during` is the operation the
process is running (`blog:PostHandler.publish`), read from the async context
(the `operation` slot, `boot/slots.ts`) that `Execution` enters INSIDE the middlewares — so a call line
carries its caller and a handler's own line carries itself. The labels are the scan's
(`implementation.className`), never `ctor.name`, which a bundler rewrites. A runtime with no async
context writes none. Pinned by `core/tests/own-logger.test.ts`.

**Ports** — a class something already answers under, that a provider extends. Nothing
declares one: `PortCandidates` (`descriptor/`) reads the prototype chain at boot, so
`class StripePayment extends Payment` IS the registration. Two implementations REFUSE at
boot naming both; `ports: { Payment: 'StripePayment' }` settles it. A class something
extends is a port at any depth (`PortCandidates.ancestorsOf`): a provider answers under
every ancestor up to the highest one that answers, so `StripePayment extends CardPayment
extends Payment` answers both keys with `CardPayment` never declared. An `abstract` class is
never a candidate — the scan reads the keyword TypeScript erases (`ScannedClass.isAbstract`) and
carries it as `ProviderEntry.abstract`; a concrete one in between is a second candidate and
refuses. A wrapper stops at the class it asks for. A BUILTIN takes a wrapper too: the chain
ends on what the scope already answered, set aside by `FrondPorts.setAside`, so
`RedactingLogger(inner: Logger)` keeps the frond's logger — its carry and its `during`.
Pinned by `tests/ports.test.ts` and `compiler/tests/abstract-port.test.ts`.

A port may be answered by a CHAIN, and a WRAPPER is recognized by its form: it extends the
port AND asks for it (`constructor(private inner: Payment)`). Wrapping used to be
impossible — a wrapper was a second implementation, so the boot refused it, and
`StorageGuard` was the only one in the tree, hard-coded for one port. The container needs
nothing new: a dep resolves by NAME, so wrapping is a substituted key. One wrapper needs no
declaration; two REFUSE, because which stands in front is an order and scan order is not
one — `ports: { Payment: ['Auditing', 'Stripe'] }` states the chain from the OUTSIDE IN,
and the last name is what actually charges. Pinned by `tests/ports.test.ts`. A builtin is a port too: `class AuditLogger extends Logger` takes the `Logger` key
for that frond. Pinned by `tests/ports.test.ts`.

**A HOST PORT is a port whose realization is handed in** — `FrondPorts.HOST_PORTS`, `Storage`
today. `storageFactory` builds one per entity and no class declares it, so a class extending
one can only stand IN FRONT of it: `FrondPorts` refuses a subclass that does not ask for the
host port, since nothing else it could be. It is applied where the realization is BUILT
(`FrondStorages.rowsOf`) rather than under a container key — nothing resolves `Storage`, and
`<Entity>Storage` is what a handler asks for.

The scope is the FROND and the fronds under it, and no KEY widens it — the widening is the
tree, and a tree is not a deployment statement. A key would break the gradient: a frond moved
behind `fronds:` would silently leave the reach of a wrapper its own code never mentions, and the
gradient promises the USER CODE is identical. Nesting cannot do that, because a frond a family
inherits from is REFUSED a placement of its own (`frond-parent-remote`) and serves nothing itself —
its handlers are its children's — so with no façade, nothing can call it and nothing can move it, so it
stands in every process that holds one of its children. Its wrappers are carried down
(`FrondPorts.inFrontOf`) and composed outside the child's own, the same shape the middlewares
needed, since a host port has no container key either. A wrapper that must reach fronds of no common
parent is still a FROND that is everywhere, which `Extension.fronds` answers.

The other two candidates were MEASURED and refused, 2026-09-11, because each already has its
mechanism: an outgoing remote call runs its middlewares (`OperationCall`) before the transport
(`boot/RemoteFacade.ts`) — what is missing there is not a host port but a scope,
since a frond's middleware covers the addresses its handlers SERVE and not the ones they
CALL, which is a different subject with no name yet. And HTTP is never held by the boot at all:
the engine is the host's, the app mounts on it with `answer`, and the engine's own middleware
stands around it — a host port would be a second way to say it. Both ways in are written down,
with `Storage`'s, in `site/apps/web/content/docs/1.concepts/7.port.md` and `8.extending/4.extension-points.md`:
`remoteTransport:` swaps a transport whole, `app.use` wraps the outgoing call, the engine's
middleware reaches the HTTP side.

`Storage` is an interface AND an abstract class merged, so the class carries the thirteen
gestures as a TYPE while its prototype carries them as a FORWARD — a wrapper writes what it
changes and nothing else. What it stands in front of is a SYMBOL on the instance, set
through a cast: a declared member would join the interface and `storageOver`'s object
literal would stop being a storage, a `#private` field would make the class nominal and
refuse every realization at once, and a `WeakMap` beside the instance is not found through
`StorageGuard.guard`'s `Object.create(storage)`. The guard stays OUTSIDE the chain, so a
wrapper reads the value the door already parsed. A bare `Storage` in a signature binds because
`ConstructorDependencies.isDefault` (`compiler/src/source/`) stops reading `Record` as a subject — it is the
default of `Storage<T = Record<string, unknown>>`, which the checker fills in, and the key
was `RecordStorage`. Pinned by `tests/host-port.test.ts`.

**One table, a view per frond** — `SharedTables` (`core/src/descriptor/`), read by `Fronds.schemas()`
and `SourceTables` (`extension/`), the one place a source learns its tables. A frond declares the fields IT cares about,
and two fronds declaring `Author` in one source are two views of one table: its union, a column some view
leaves out optional there, since the required is each frond's to judge on its own writes. A field two
declare differently is one column with two shapes, refused at boot (`table-contradicted`). A storage
built on a view answers that view's fields only (`fromRow` in `SqlStorage`, `storageOver`), and a memory
source keeps one Map per name. The facade judges with its own frond's view, the card publishes each view
in its frond, and a GraphQL type is named after its frond first — `BlogAuthor`, always, the way a REST URL
carries `/blog/`, so a neighbour never renames yours. Measured before (2026-10-28, two `Author`s, SQLite +
GraphQL): one table built on the last view and the first one's writes failing at run time, one GraphQL
type built on the first, the card dropping one — three winners and no refusal. Pinned by
`core/tests/tables.test.ts`, `adapter/sql/tests/shared-table.test.ts`, `adapter/memory/tests/shared-rows.test.ts`.

**Sources** — a place rows live, and the five gestures it owns: `storageFactory` (required),
`pending?`, `migrate?`, `transacted?`, `close?` (`core/src/extension/Source.ts`). `pending` is `migrate`'s
dual — read by every boot, where `migrate` is run by `fougere migrate --apply` alone. What a source is MADE OF is not
there: `adapter/sql` states `dialect`, `db` and `sink` on its own `SqlSource`. The migration
is the source's own gesture; the router partitions and hands each source its `SourceView`.
No `transacted` means a frame compensates instead of transacting, and the boot says so per
frame. Pinned by `defaults/tests/sources.test.ts`.

**`sources:` is the one key, and an entry is its TYPE's** — `FougereSources`
(`core/src/extension/FougereSources.ts`), an empty interface each adapter augments beside its
`Sources.register` (`adapter/sql/src/SqlSourceTypes.ts`, `adapter/file`, `adapter/memory`), from
a `Format` declared ONCE: the editor reads it as a type (`Accepted<typeof …>`) and
`Sources.open` judges the entry by it, so `pathh` is refused in both. `db:` is gone — an entry lists
its `rows:` and its `values:`, the writable entry listing no `rows:` is the default (a type states
`readOnly`, so `env` never is; one that lists only `values:` gives way to another), two refuse naming both, and with none an entity left out of every
list refuses the boot (`source-missing`, `boot/FrondStorages.ts`) — memory only when no source holds rows,
with a warning (`SourceHomes`, `defaults/src/storage/`). A type per engine, written on every entry (`sqlite`, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory`), so a server's `url` is
required by the format itself. NOTHING is imported for the app: a config imports
`@fougere/adapter-sql`, and with no import no entry is a word the editor admits nor a type the
boot answers. That entry loads on any runtime — an engine reads `node:fs`/`node:module` through
`process.getBuiltinModule` when it OPENS (`driver/Builtin.ts`), so opening stays synchronous; `d1`
reads its binding from `cloudflare:workers` at the driver's `init()`. Pinned by
`adapter/sql/tests/driver.test.ts` and `defaults/tests/no-db.test.ts`.

**An entity listed in `values:` is injected as ONE value** — `constructor(meili: Meili)`, read by
`RisingValues` (`core/src/module/value/`), the ascent member between `schema` and `seeds`: it
reads the value, judges it with `InputValidator`, fills the defaults and registers it under the
entity's name in the scope of the frond declaring it, so a family shares one through the frond it
extends (which may hold values, never rows). A source holding rows keeps a value as the
`FougereValue` row named after it (`fougere_values` in SQL), so `pending`, `migrate` and the read
are its own gestures and it writes no code; a source with a place of its own states
`Source.value` — `file` one file per value, `env` (`@fougere/adapter-env`) one variable per field,
`ENTITY_FIELD`. `valueAt` says where to fix it, which is what a refusal names (`meili.key:
Required — sources.env, MEILI_KEY`). Text becomes a value through `Shapes.fromText`, the one reader
a form, a flag, a query parameter and the environment share. It replaced the `Config` builtin, an
untyped `env.get` nobody read, and the workspace→app cascade of config files: an app reads the
nearest file (`ConfigFile.near`). Pinned by `core/tests/values.test.ts`,
`defaults/tests/values.test.ts` and `adapter/env/tests/`.

**`protocols:` serves, an import makes available** — `FougereProtocols` and the `Protocols`
registry (`core/src/extension/Protocol.ts`), augmented by `adapter-rest` and `adapter-graphql` at import.
`protocols: { graphql: {} }` with no import refuses the boot naming it (`boot/ServedProtocols.ts`); an
import alone serves nothing, since a helper imported anywhere would otherwise open `/graphql`.
An adapter registers where it is mounted (`mountedAt`) and what it answers to a `Request` (`answer`), so the host (`app/shared/src/answer.ts`, the Nuxt module, `fougere serve`) reads the registry and imports no protocol package: a config that names `rest` without importing it refuses the boot, and `ProtocolConfig` is `Record<string, never>` until an adapter augments it.
It replaced `adapters: { rest: true }`, whose open index admitted `grapql: true` in silence and
whose word already meant the storage engines on an entity.

**A process `url` names its transport by its scheme** — `Transports` (`core/src/extension/Transports.ts`), a
registry answering `http`, `https` and `binding` once `@fougere/transport-http` is imported (`binding://CATALOG`
is a Cloudflare service binding, read off `cloudflare:workers` at the first call, the way `d1` reads its
database). The boot opens each address ONCE, before the router (`Remotes.open`), so a scheme nothing registered refuses the boot naming the url in `processes:`, and the
router and the relation readings (`AppRowHosts.peers`) read one table — the readings used to build a
transport per read, and five places built their own from the address. `remoteTransport:` is the host's word
and wins whole: no scheme and no key is read then. `@fougere/defaults` imports the package for its effect, so
the conventional boot answers `http` with nothing in the config. Pinned by `core/tests/transports.test.ts`
and `transport/http/tests/transports.test.ts`.

**A query is typed by the entities it names, and core knows no builder** — `this.client({ post: Post })`
on `Repository`. `FougereClient<Rows>` (`core/src/storage/FougereClient.ts`) is the empty interface
`adapter/sql` augments with Kysely's `selectFrom` alone, and `Storage.query?(tables)` the gesture an engine
brings. `EntityQuery` (`core/src/boot/EntityQuery.ts`) finds each entity by class, refuses one of another frond,
and refuses two sources. It is a way out, not the way to read. `NamedTables` (`adapter/sql/src/query/`) replaces each name
in FROM and JOIN by a subselect of the entity's own columns: a CTE named after its own table is refused by
SQLite. `into(Schema)` ends the query on a schema, and duckdb's `read` converts through the same
`QueriedRows`. The precise types of `output` and `client` sit on `Repository`, never on `Storage`, which every
adapter implements. Pinned by `defaults/tests/query.test.ts`.

**`enforces?` is not a gesture but a promise** — the constraints a source refuses AT THE ROWS.
Nothing at the door judges `unique`: the place rows live keeps it or nobody does.
`declares(schema, 'unique')` is its dual, read by `StorageRecorder` (`module/frame/`) too. SQL states
both (`SqlSource`). A source built on `storageOver` keeps `unique` in the frame (`StoreStorage`,
`core/src/storage/`), its writes on one entity taking turns in the process; memory states it, files do
not, since two processes writing one directory still see the same absence. The boot names the
entities a source that states nothing costs, rather than refusing them. Pinned by
`core/tests/enforced.test.ts` and `adapter/memory/tests/unique.test.ts`. For a `ref()` the promise is not taken at its word:
`Source.references` reads what the TABLES keep, and what each does of a deletion, once the app has risen
(`AppRowHosts.readReferences`), and the guard stands in for the rest. One constant had said it of the four engines, and MySQL kept no
key at all, a reference written beside its column being ignored there without a word: nobody checked, the guard having stepped aside
on the promise. What a key refuses is told in the guard's words, read once it has refused (`BrokenReferenceError`). Pinned by
`defaults/tests/broken-reference.test.ts` and `adapter/sql/tests/engines.test.ts`.

**A `ref()` is held by a key, read by the guard, or named at boot** — `module/relation/Relations.ts`,
`checksOf`. `relation` is the second member of `Constraint`, and the PAIR decides, never the
engine: SQL keeps a foreign key over rows it can see, so a key holds only when `sources:` puts both
in the SAME source and that source keeps relations (`Relations.hasForeignKey`). Where a frond answers has no part in it. Anything else becomes a
`RelationCheck` that `RelationGuard` (`module/relation/`) reads before a write, under the `StorageGuard`
that parsed it — one read per relation and per page —
and a target nothing in this process answers is named once, after every frond installed. Not a
transaction: the read and the write sit in two engines by construction, so a target deleted
between them passes. `RowHosts` reaches the target through its OWNING frond, because a scope
sees its parent and never its siblings, and the frame and the surface build their guard from
the same answer as the frond's storage. Pinned by `core/tests/relations.test.ts` and
`demos/transaction-frame`, case 5. What a placement may not change BESIDE a deletion is
`defaults/tests/gradient.test.ts`: validation, boundary, lifecycle, `unique`, the reference,
a presenter handed the PAGE, a collector reading what the door filled and an event reaching its
listener once — over the same matrix, two of whose placements keep their rows in memory, where
`unique` is named at boot rather than kept — plus the two refusals no placement may soften (a
collector where nothing consumes it, a frame whose member answers elsewhere).

**Across two sources, a write and the delete of its target may cross, and `@fougere/lock` is what rules it out** — an
extension answering `Extension.targetLocks` (`core/src/extension/TargetLock.ts`), which core reads for two things: the
table the source naming the other keeps (`SourceTables`), and the lock of a source (`Relations.lockBetween`). With
nobody answering, a reference is still checked before the write and a deletion still refused; the boot names what is
left (`reference-not-locked`). It was in core, so every app with two sources took its table and paid 102 µs a write
instead of 39 (SQLite, measured 2026-12-23) for a race a repair by hand settles. A write locks the mark of its target
across its question to the owner and its write (`whileReferencing`, reached from `RelationGuard.landing`), a release sets it
`gone` while it reads what names the target (`whileDeleting`), and takes it out once it ends (`rpc.forget`).
`TransactionMarks` is `transacted` and `update(id, change)`, `ProcessMarks` a lock here for what has no transaction.
Measured over 300 concurrent rounds on SQLite, Postgres, MySQL, SQL Server, memory and files: no orphan. Pinned by
`lock/tests/lock.test.ts` and `demos/on-delete/audit` (`race`, `race_delete_first`).

**A deletion is the dual of a write, and the ORDER is the guarantee** — `module/relation/Release.ts`,
one object per deletion. `ref(User, { onDelete })` states `restrict` (the default, since a key with nothing
said already refuses), `cascade` or `set null`; `Relations.unwritableNulls` refuses the third on a
field admitting no null, read off the FIELD because `optional()` wraps `ref()` and only the
final one knows. Who carries it out is `Relations.isKeyed`, and one hop decides for
the WHOLE tree: an engine's cascade never passes through the guard, so a keyed hop above an
unkeyed one would take rows out with their own dependents left behind — one unkeyed hop
anywhere below and the guard takes all of it, the engine's cascade then finding nothing to do.
Every refusal of a level is asked BEFORE any of its rows move, because a refusal is about the
state before the operation: `ownerId: cascade` beside `approverId: restrict` let declaration
order decide until it was. Deepest FIRST means no intermediate state is wrong — fewer children,
never an orphan — which is what lets a release cross a process with no two-phase commit: there
is nothing to undo, only something to finish. Pinned by `core/tests/on-delete.test.ts` and
`defaults/tests/on-delete.test.ts`, the bench that runs one declaration at six placements.

**Core serves six readings in EVERY process** — `discover`, `holds`, `dependents`, `refuses`, `forget`, `release`
(`discover` in `boot/AppBoot.ts`, the rest in `module/relation/RelationReadings.ts`, asked by a `RemotePeer`). They read the STORAGE and never a facade: a facade answers what its
handler chose to show, so `PostHandler.list` hiding drafts would hide exactly the row the
question exists to find. `holds` is the write's question asked across, `release` the delete's;
A deletion asks the processes that may name
the row and no other (`peersNaming`): read off the code of the fronds an address serves when this project holds it,
asked once per entity with `dependents` when it does not. It asked them all, so one that was down stopped the
deletion of a row nothing names (`core/tests/delete-asks-who-names.test.ts`). A `visited` trail
travels so two processes declaring each other cannot ask each other forever, and being ASKED
still walks locally: the trail stops a re-ask, never the work. Pinned by
`defaults/tests/on-delete.test.ts` — three processes, and each carrying only its own frond.

**A run says somebody started** — `@fougere/workflow`, a frond STATED (`frond()`) and brought by
its extension. There is no plan and no position in it, because every hop is already idempotent:
resuming is doing it again. `Journal` is core's key, the package answers under it, and what
CARRIES a release writes none — the boot leaves out the entities of brought fronds, read from
what was brought rather than written down, like `CARRIES_LINE`. A refusal from the walk closes
the run (a decision redone is the same decision, and a run kept open for one is swept forever);
an interruption leaves it open, which is what a run is for. The row goes LAST, handed in by
whoever owns the gesture, so a run covers the whole thing. Pinned by `workflow/tests/release.test.ts`.

**The thirteen gestures derive from five** — `StoreStorage` (`core/src/storage/`), `storageOver(open)` over a
`Store` (`get`/`has`/`set`/`delete`/`all`/`client`). `adapter/memory` hands each reader its own copy, and
`adapter/file` writes a row beside its place and renames it, two formats and the values included. `transacted` is deliberately not in the frame: a unit of work belongs to
an engine that has one. `all()` reading everything is what bounds a file source.

**A handler serves its public methods, inherited ones included, and `Crud<E>` is an ordinary
class** — `class TaskHandler extends Crud<Task> {}` serves `list`, `findById`, `create`, `update`,
`delete` because `Crud` (`prefab/Crud.ts`) writes them, each handing over to the `Repository<E>` its
constructor asks for; nothing in core or the scan knows its name, and a base a project writes works the
same (`compiler/tests/generic-base.test.ts`, a base named `Archive`). There used to be a list: a handler
extending `Repository<Post>` served five of its thirteen gestures through `__ops` while the scan skipped
the rest, and `ClickHandler extends Repository<Click>`, meant only to record a click an event announced,
published `DELETE /clicks` to anyone — measured on a rewrite of iii's Linkly tutorial, 2026-12-11. A
handler extending `Repository<Post>` now serves all thirteen, and the boot refuses those no request
carries (`parameter-binding-unknown` on `findBy(criteria)`); one that only uses rows asks for them.
What the five take is said by three TYPES of `@fougere/schema`, `Primary<E>`, `Create<E>` and
`Update<E>` (`schema/src/entity/`), and a generic base needs them: `X.partial()` is a value, and `X` in
`Crud<X>` is a type. They are computed from what the type
of a field states on its axes, in the words of the field itself: `created()` is `Field<Date> & Created`, and `Created` is
`{ lifecycle: { create: 'now'; update: 'forbidden' } }`, written in the word's file and compared by TypeScript with the
value the word builds. So `Create<E>` is pinned against `requires()` and `Update<E>` against `partial()`
(`schema/tests/primary-create-update.test.ts`). The scan also reads a constructor a class inherits
(`ConstructorDependencies`). `this.repository` writes what the server may write,
a `readOnly` status included, where `update` takes only what a caller may change. A handler that wants
the five DIFFERENT — published only, a draft visible to its author — does not extend `Crud`: it asks
for its repository and writes the ones it serves (`site/fronds/blog/handlers/PostHandler.ts`). An op
answering a VIEW (`Page<PostCard>`, a derivation not anchored) closes its output — the façade projects
onto it, a computed field included (`OperationResolution.isView`); `Crud<PostPublic>` asks
for `Repository<PostPublic>`, which is the rows of `Post` read through the view
(`Key.fromDependency`, off `['Repository', PostPublic]`, and `AppClass.view`, off `extends: [Crud, PostPublic]`). A list a storage answered is marked in
its type (`ListResult`, an optional brand) and the façade crosses it as a page, so `Answer` reads it as
one (`wire/Answer.ts`). A `fronds.ts` written by hand states such a handler with `crud(PostHandler,
Post)` (`core/src/frond/crud.ts`).

**A test states what it expects** — `@fougere/testing`. The CASES come from `InputRefusal`'s
closed set read against the four axes (`Cases`, in `@fougere/schema` because deriving them
reads the axes and nothing else), the DOUBLES from a port's prototype (`stubOf`), and the
LEVEL from where the file sits. `checkDoors` compares REST against GraphQL; `CardDrift`
compares two `rpc.discover` cards through `Card.diff`. What an op CALLS is judged by watching,
never published: `app.called('comment.list')` is read off the `received` dispatches and the
`operation` slot they are made inside, the dual of `app.announced(event)`, and a call to a frond
answered elsewhere is a dispatch here too. What a test mounts and what stands around it are two objects
(`TestBoot`, `Surroundings`, `testing/src/app/`): neighbours answering from their card, or the processes started beside it. They
know which operations a call leaves for, so a fault or an answer no call would meet refuses the test (`OutsideOperations`), pinned
by `testing/tests/unreached.test.ts`. The card keeps no such list, for the reason it keeps
no `reach`. Pinned by `testing/tests/called.test.ts`.

**A frond names where its op answers, on every surface** — `operations: { 'post.list': { graphql:
'posts', rest: { path: '/articles' } } }` in `frond.config.ts`, keyed the way an op is named
everywhere else (`RouteAddress`), read through `OperationOverrides` (`core/src/descriptor/`). A
bare `list` named every handler's `list` at once and is refused now, naming the keys it could have
been. core names no protocol: `FougereOperationProtocols` and `FougereFrondProtocols` are empty
interfaces each adapter augments, and `EffectiveOperation.protocols` carries what the frond said to
the protocols this process registered, so an adapter reads its own key off the op and never off
the config. A REST URL is three levels, each derived and each said by its owner: `/api`
(`protocols: { rest: { prefix } }` in `fougere.config.ts`), `/blog` (the frond's name, or
`protocols: { rest: { path } }` in its `frond.config.ts`), then the op. The segment of the frond
used to be added by the web hosts alone, so a server calling `generateRoutes` answered `/api/posts`
where Nuxt answered `/api/blog/posts`. `fougere.config.ts` may name an op's route only for a frond
with no sources here (`Frond.isScanned`): `ProtocolType.refusals` is how an adapter judges its entry
against the fronds at boot, and for a scanned frond it refuses with the line to write in that
frond's file. A host that routes by FILE mounts REST where the file sits, which no config moves,
so `rest(request)` answers a `404` naming the prefix when the file is elsewhere. A route or a root
field is one op at one ADDRESS: `generateRoutes` and `registerAll` walk the handlers, never the
entities, so a handler with no entity (`checkout.pay`) is served and the fields come from the op's
own contract. A GraphQL TYPE is built from a schema an op returns, once per entity. Pinned by
`adapter/rest/tests/stated.test.ts`, `routes.test.ts` and `core/tests/operation-overrides.test.ts`.

**What runs now is carried by ONE context, and each package keeps its own slot in it** — `Ambient`
(`core/src/boot/ambient-port.ts`), `ambient.slot<T>(name)`: core keeps `operation` and `request`
(`boot/slots.ts`) and the event chain, `@fougere/observability` its `span` (`traceContext.ts`), and a
name answers the same slot each time it is asked. The realization is picked at RUN time, by
what the runtime hands over (`Runtime.builtin`, `core/src/`), and never by a build
condition: `#ambient` takes `AsyncLocalStorage` where `process.getBuiltinModule` answers it — Node,
Bun, a Worker with `nodejs_compat` — and nothing elsewhere, a browser included; `#crypto` takes
`node:crypto` the same way and WebCrypto elsewhere, since Node signs faster through its own
(~46 µs against ~64 for a sign and a verify, measured 2026-11-30). A `workerd` condition used to
choose, so a browser build fell to the Node files. Without the flag a slot holds no value and `degraded` says so, naming
`nodejs_compat` — measured 2026-10-19 in workerd: `nodejs_als` alone hands nothing over, which is
what the warnings used to advise.
Core still holds no span: it carries values whose type it never sees. Observability used to keep a
second `#trace-context` of its own, so the runtime was asked twice and a span could not see the
request it ran within. The call the code runs inside is a slot as well (`runningCall`), opened by the `Dispatcher` while somebody
watches: it is what a line, a statement and another call are for, carrying a line being done for whoever wrote it, and
`@fougere/calls` reads a whole tree off it (`CallTree`, `calls/src/panel/page/`). Pinned by `core/tests/running-call.test.ts`
and `calls/tests/`. What rows are bound to is a slot too (`binding`, `slots.ts`), a `Transaction` or the lock of a target: there is ONE
storage chain per entity, and its rows are reached where the code runs NOW (`CurrentRows`, `storage/`), where a second
chain used to be rebuilt over every transaction. A read by any repository goes through the transaction, listed or
not — SQLite has one connection, which the transaction holds, and such a read waited for it forever. A write goes
through what `run()` hands and nothing else (`FrameGuard`, `module/frame/`), so who takes part is read where it is
called; a facade refuses to call and an event to be announced. With no async context a write cannot tell which
transaction it belongs to, and the boot refuses the app that asks for one. Pinned by
`defaults/tests/transaction.test.ts`, `transaction-reads.test.ts` and `core/tests/frame-writes.test.ts`.

**Every way in runs ONE cycle, and core names no door** — `Door` (`core/src/entry/door.ts`), run by `DoorExecution`: a
package brings `decode`, `run` and `encode` in its own terms, and `app.answer(door, received)` runs
them. The cycle opens a `DoorRequest` in the async context (the `request` slot), so every call
the request makes carries it on its `DispatchTransition` — a request is not a call, and a GraphQL
document makes several. It announces `DoorTransition`s (`received`, `decoded`, `encoded`, `failed`) to
the same observer as the calls, and makes a refusal public by `toPublicError` before the door says
it. The door's `name` is the package's word and core never switches on it, the way `Protocols`
knows no protocol. Pinned by `core/tests/door.test.ts`, with a door of no real kind. The call
envelope is two doors over one wire (`transport/http/src/door/`): `PeerDoor` marks a call
`fromAnotherProcess`, since the sending process judged it, and takes the state `verify` establishes;
`PageDoor` takes the state the host resolved and refuses `args`. A receiver given `verify` refuses a call nobody
signed, with no second option to forget, and one object reads a body and writes the answer whatever the host, `HttpExchange`:
it was written three times, and the copy that forgot a caller leaving halfway let it stop the process (`transport/http/tests/hostile.test.ts`). A page's call used to come out of
`handleRpc` marked `fromAnotherProcess` too, so the receiver skipped judging the state of a caller outside the
topology. Measured 2026-10-19: the cycle adds 83 ns to a request nobody watches, 217 ns watched.
Pinned by `transport/http/tests/doors.test.ts`.
`GraphQLDoor` (`adapter/graphql/src/request/`) reads the document inside the cycle and runs the
engine, whose resolvers make one call per root field and per relation — all carrying the one
request, pinned by `testing/tests/graphql-request.test.ts`. A refusal before the engine (no query, a
body refused, a mutation over GET) answers a status and an `errors` list; the protocol's `answer` opens the
door, and the hosts reach it through `Protocols` without naming the package.
The terminal (`@fougere/oclif`) is a door too, and the one `trusted`: its caller is the operator on
the machine, so a refusal reaches it whole where every other door reads `Internal error` — a
property a door states, not a case core knows. oclif parses the flags before the cycle; the door
turns what it parsed into an invocation.
A door has a PORT, and what stands around its REQUESTS is a wrapper in front of it — where a wrapper in front
of `Dispatcher` stands around CALLS. The door's package declares the port beside its protocol
(`Protocols.register('rest', { …, port: 'Rest' })`, `ProtocolType.port`), and core reads the name and
knows no door: each frond's scope answers `Rest`, and `Rest<PostHandler>` for each handler, with the rest
of the request (`boot/DoorStep.ts`). `implements Partial<Rest>` stands around every route of its frond;
`extends Rest<PostHandler>` + `super(inner)` around that handler's alone, its base's `answer` handing a
request to the method named after its op (`adapter/rest/src/request/`) — a method naming no op refuses the
boot (`door-wrapper-unknown-op`). Two are ordered by `ports: { Rest: [...] }`. A key with a subject is spelled
as the type, `Rest<PostHandler>`: no class name holds a `<`, so none can take it, and the scan reads it the
same on every side — a constructor asking for it, a class extending or implementing it
(`ImplementedPort`, `Heritage`, `ConstructorDependencies`, in `compiler/src/source/`). A bare key core answers (`Dispatcher`, `Rest`)
refuses a class of the frond named after it (`port-key-taken`). It runs when a door answers for ONE
address (`Door.address`, a REST route), so not for a GraphQL document. At a door a refusal IS an answer:
what a wrapper throws leaves it as the door's answer (`DoorStep.answerRefusals`), so a wrapper outside it still
decorates it — measured on `testing/tests/rest-middleware.test.ts`, whose outer wrapper put its header on
a `413` before the move and lost it the day the throw became an exception. What a wrapper of
`Rest<PostHandler>` may answer in an op's place is `ProviderEntry.answers` (`{ find: [{ status: 301,
headers: ['location'] }] }`), folded into the op's `protocols[door].responses` (`OperationOverrides`) and
onto the REST route — what OpenAPI publishes; the scan fills it off each method's return type
(`DoorResponses`): every member whose `status` is a number LITERAL, with its `headers` keys.
`DoorMiddleware`, `RestMiddleware()`, `middlewares/` and its `middlewares:` order are gone. Pinned by
`core/tests/door.test.ts`, `compiler/tests/door-answers.test.ts`, `compiler/tests/subject-port.test.ts`
and `testing/tests/rest-middleware.test.ts`.

**The caller's state is the dual of a source, and core keeps none of it** — an op asks for `state:
State` (`wire/State.ts`, the `state` binding source in `module/state/`) and reads or writes it by
name; `state:` in `fougere.config.ts` says how each name is kept (`{ cart: { cookie: { … } } }`),
judged by the `States` registry the way `sources:` is by `Sources`, and a package brings the way to
keep it (`@fougere/state-cookie`). Core holds KEYS and TOKENS only: the door cycle reads what arrived
through the keeper the door's carrier matches (`Door.carries`, `Door.carrier`), opens it with the
`Seal`, and seals what the calls wrote before the door encodes — never on a refusal, a failed op
keeps nothing. A keeper is handed every name it keeps in one request at once, so names sharing one
place are read and written once, and it may bring the fronds it keeps rows in (`StateKeeper.fronds`),
folded in beside an extension's only when `state:` names it. `@fougere/state-session` is that case: a
`stateSession` row holds every name kept in `session`, the caller holds a random reference written
through the `cookie` keeper, and a row whose names are all forgotten is deleted. One past its `expiresAt` reads as absent, a visit past half its life renews it, and each new session deletes a few expired ones (`Session`). A name `state:` does
not declare has no default way to be kept: a session needs a table, and a table appearing because an
op called `state.set` is a hidden runtime. Signed, not encrypted (`FOUGERE_STATE_KEY`, HMAC through the crypto port): the caller
reads its value and cannot change it, a changed one reads as absent, and what must stay hidden is a
reference kept elsewhere. A name `state:` does not declare, or one the door cannot carry, refuses
`state.set` naming what it keeps. Pinned by `core/tests/state.keeping.test.ts`, with a keeper and a
door of no real kind.

**What REST serves, it can publish, and only on request** — `openApiOf`
(`OpenApi`, `adapter/rest/src/openapi/`) reads OpenAPI 3.1 off `generateRoutes` and `operationsFor`,
never off a declaration of its own: the status `responseOf` answers, the `responses` a wrapper at REST's door declares,
and `OperationRefusals` at the status of its kind (`statusOf`, `http/src/`), each status narrowing `ErrorRecord.code` to its own. A schema is the card's
descriptor — JSON Schema already — named by the entity, and a view cut from it by its use
(`PostUpdateInput`). `protocols: { rest: { openapi: {} } }` serves it at `{prefix}/openapi.json`, and `ui`
adds a page at `{prefix}/docs` — `true` for Swagger UI, `'scalar'` for Scalar with its telemetry off —
each file pinned by version and by SRI hash (`PublishedApi`, answered by `answer` before a route is
matched). Nothing is published without the line, since the
document names every op and what each refuses at once, and the page is a decision of its own, since it
runs code from a CDN. The page is the first answer that is not JSON
(`ResponseResult.raw`), the case the media-type work takes over. Pinned by `testing/tests/openapi.test.ts`.

**An op an announcement calls has no caller** — `listens` (`wire/Emit.ts`): an op whose binding takes
an `Event<T>`. REST serves no route to it, GraphQL no field, and `PageDoor` refuses it
(`PageDoorOptions.listens`, over `app.listens`, which reads the op's code when this process read it
and its frond's card otherwise — a page's call forwarded to a frond known by its card alone leaves
signed by this process, and the far side's peer door then trusts it); the peer door still reaches it, which is how an event crosses, and so does
the terminal, the operator replaying one. Both subscribers the extensions bring answered `POST
/api/calls/keeps/record` and `/api/observability/exports/record` to anyone, measured on
`demos/nuxt-blog` the day the OpenAPI document listed them. What enters from outside is a command,
which announces. Pinned by `testing/tests/listener-doors.test.ts`.

**A parameter with no `?` that nothing filled is refused before the handler runs** —
`ArgumentResolver.resolve`: a path or query value with `Required`, an input view nothing was sent for
the same way, and a collected one in its collector's words — `missing(ctx)`, which throws and may tell
one absence from another (`BindingSourceType.missing`, `CollectorResolver.missing`). Without it the
collector refuses with `Required` too. The handler used to check it: `if (!user) throw UNAUTHORIZED`
in every op, a `requireUser` helper in the site. Because the check left the handler, the scan reads
what `missing()` refuses — walked through its helpers like an op — onto `CollectorEntry.errors`, by method
(stated by a `frond()` as `{ ctor, errors: { missing } }`, written into the emitted `fronds.ts`), and the operation
model folds it into the `errors` of every op requiring that collector (`OperationResolution`), so the
card and OpenAPI still promise the `401`. An input that arrived `undefined` used to reach the handler
— `searchByTitle` answered 500, found by the smoke. Pinned by `core/tests/required-parameter.test.ts`
and `compiler/tests/collector-refuses.test.ts`.

**A process serves the REST door of the fronds it hosts** — `AppRoutes`
(`adapter/rest/src/route/`) leaves out an op whose `placement` is `remote`, and
`fougere serve` answers REST beside the call envelope (`ServeOptions.beside`, over `answer` in
`app/shared/src/answer.ts`). The calling process used to project a remote frond's routes and relay each
call over JSON-RPC, so a wrapper at REST's door would have run where the frond's code and dependencies were
not. Every host answers through ONE door, `RestDoor` (`adapter/rest/src/request/`), which reads the
body INSIDE the cycle from the reader the host hands it — a request with no body reads as `undefined`
on every host, where three read `{}` — and writes the status read off the contract — `201` for a `POST` on the collection answering one row, `204` for nothing or a `DELETE`
answering `true`, `404` for a missing row — and a page as `{ items, total, hasMore, endCursor }`.
Pinned by `adapter/rest/tests/door.test.ts`, `testing/tests/rest-status.test.ts` and
`transport/http/tests/beside.test.ts`. GraphQL is cut the same way: `AppSchema`
(`adapter/graphql/src/app/`) leaves out an op whose `placement` is `remote`, so each process
answers its own `/graphql` — pinned by `testing/tests/doors-remote.test.ts`.

**A host hands a `Request` to ONE function** — `answer(app, request)` (`app/shared/src/answer.ts`,
`@fougere/app/answer`) reads the door off the path — the envelope, REST, GraphQL over `POST` and
`GET` — and answers `undefined` when none is the request's, so the engine's own routes keep
answering. `fougere(request)` (`web.ts`) is the same for a host holding only the request: it boots,
and a request no door answers is a 404 that says why. Six translations used to read a request into
the doors — Web, Express, h3, `@fougere/http`'s router and its three adapters, `fougere serve`'s
receiver, Vite — each writing the four doors again, and `DoorRequest` was a second copy of `Request`.
Express and Vite reach it through srvx's `NodeRequest`, Nuxt through `toWebRequest`, and a host that
resolved the caller itself hands `{ state }`. The module loads no boot, which is what lets a Worker
import it. Fougere ships no router: an engine is one, and its middleware stands around the app.
Measured 2026-10-27 on an app behind six mounts: srvx's `Request` costs 5–7 % against Fastify reading
natively, where a call costs ~22 µs off the engine on a `GET`. The peer envelope stays read off the
Node stream (`transport/http/src/serve/CallServer.ts`): through a `Request` the same call answered
29 % less. `server: { use }` (`core/src/config/ServerConfig.ts`) stands srvx middlewares around what `fougere
serve` answers beside it, outside in, and around nothing else: it is the one host where Fougere is the
server, and every other host has middlewares of its own. Who is signed in is not a door but the auth frond's op, `session.get`. Pinned by
`app/shared/tests/serve.test.ts`, `app/shared/tests/express.test.ts` and
`testing/tests/graphql-get.test.ts`.

**A REST path is read off the signature, never off the op's name** — `OperationAddress`
(`adapter/rest/src/route/`) over the binding plan. A primitive typed by an
entity's primary (`id: Primary<Post>`, or `Post['id']`) DESIGNATES a row and comes before the op —
`/posts/:id/publish`; another required primitive comes after it, an optional one is left to the
query string. The scan copies `[Post, 'id']` or `Primary(Post)` out of the syntax, and core
reads that it designates (`WrittenType.ofField`, `core/src/frond/`; the `Primary` marker). A plain `id: string` designates nothing, in any handler: the rule that read the
primary's NAME in the handler named after its entity (`ownPrimary`) went with `Primary`, which says it
without naming the field. A `frond()` written by hand still states `[Post, 'id']`. A `ById`
in a name used to decide, so `publish` and `publishById` answered different paths for
one signature. A list holds no place in a path and stays in the query. Two operations at one address
refuse the boot (`rest-route-taken`, `RouteTable`). Pinned by `adapter/rest/tests/routes.test.ts` and `compiler/tests/identifies.test.ts`.

**The METHOD is read off the contract too, and the name only for a removal** — `OperationAddress` and
`RowChange` (`adapter/rest/src/route/`). A query is a `GET`; a name whose first word (`OperationName`, core's
reading) is `delete` or `remove` a `DELETE`; an op designating one row and taking a `patch` view
(`Partial<Post>`, which the scan reads as `Post.partial()`, alias included) or only FIELDS of that
row (`retitle(id: Post['id'], title: Post['title'])`) a `PATCH`; one taking the entity whole a
`PUT`; anything else a `POST`, which promises nothing and so cannot lie. `Repository`'s `update` merges, so
it is a `PATCH`, and the `PATCH → PUT` alias the hosts carried is gone. The fields of a change
travel in the BODY — the path designates, the body carries what changes — so `ArgumentResolver`
reads a field of the designated row from the body when neither the path nor the query holds it,
and a plain parameter never (`compiler/tests/narrow-signature.test.ts`). A `startsWith` used to
decide, and `editorPick` would have answered `PUT`. Pinned by `adapter/rest/tests/routes.test.ts`
and `core/tests/argument-resolver.test.ts`.

**What an entity keeps stays kept wherever it is** — the type of an ANSWER is read like that of an input
(`TypeReader.answer`), so `Promise<{ user: User }>` is a schema with no name, closed on the fields its
type says, and `Boundary` takes a `writeOnly` field out at any depth. An answer the scan cannot read
holding an entity with a field to keep refuses (`answer-unmasked`, `MethodReturnType.entitiesWithHiddenFields`) rather than let it out. So is a computed field read:
its type travels as an operation's does (`PresenterFieldMeta.output`), and one object says what leaves of either,
`OutputView`: what is stated is masked, what a `fronds.ts` written by hand leaves unstated is refused. The
dual on the way in: `json(Line)` carries `readOnly` in its shape, refused from a caller by path
(`InputValidator`), and a caller may not filter or sort on a field it does not see (`ListQuery.refuseHidden`), since
each answer would tell one more letter of it. Code may, and `StorageGuard` warns. Pinned by
`compiler/tests/answer-holding.test.ts` and `core/tests/hidden-fields.test.ts`.

**What an op takes outside its body is ONE schema with no name** — `ParametersSchema`
(`core/src/dispatch/`), a field per parameter, judged by the same `InputValidator` as a
body, for a request and for code alike (`ArgumentResolver.judged`), so a call hears all that is wrong at
once. A parameter carries its `shape` on the binding: a primitive, a list, a choice of words
(`tri: 'date' | 'title'`, written `oneOf('date', 'title')`), or that of the field it borrows — `age:
Sample['age']` obeys the format and the bounds of `Sample.age`, but not who fills it in a row. A request's
text is read as what the shape says (`Shapes.fromText`); code hands a value, and nothing is read for it.
Designating a row and borrowing a field's rules are two facts: the primary does both, any other field the
second. The body keeps its own schema, whose refusals name `email` and not `input.email`. Pinned by
`core/tests/argument-resolver.test.ts`.

**Operation contract, two producers** — the façade consumes `OperationContract` and
nothing else. The scan DERIVES from source, `frond.config.ts` STATES and wins. A base used to DECLARE
too (`Repository`'s `__ops`), for an installed app whose heritage the scan could not open; the scan now
reads the installed package's types, `@extends {Crud<Note>}` in JavaScript included
(`compiler/tests/crud-contract.test.ts`). Config also creates an op the scan did not find. `description` is the
method's own doc sentence, read from the AST (`HandlerMethod.firstDocSentence`, `compiler/src/operation/`).
A `fronds.ts` written by hand states a method's contract as a `DeclaredOperation`
(`core/src/frond/DeclaredOperation.ts`, read by `WrittenOperation`) — `{ params: { id: [Post, 'id'] }, output: Post }`, read by `frond()`
into the signature the boot binds from. Nothing is guessed: what the file does not list is not served,
because the boot cannot tell a method left out from one TypeScript kept `private`. `fougere check` reads
the sources and names it (`operation-unstated`, `handler-unstated`). Pinned by
`core/tests/stated-operation.test.ts` and `cli/tests/check.test.ts`.

**Call contract** (`core/src/wire/call.ts`) — a Frond call is a value `(address, op,
invocation)`. `createLocalRunner` (`boot/runner.ts`) executes locally, `createAppRunner`
follows the topology, `AppCard` (`boot/`) answers `rpc.discover`: per frond, the `entities` a served op
takes or answers (never the rest, the auth tables included), and the `facades` by address, each
op carrying its own output — titled with the entity's name when it IS one. Transports
move the value, never reshape it. Browser-safe surface: `@fougere/core/contract`.

**`Emit<T, A>` — the SECOND type is what makes an announcement wait.** `Emit<T>` hands the
event over and returns nothing; `Emit<T, Verdict>` waits for every subscriber and gives back
what each answered. Two container keys, `…Emit` and `…Await`, because they are two
relationships to one subject — no option and no mode, which is why the one case that cannot
be honoured is refused AT BOOT: a carrier reaches whoever subscribed elsewhere and brings
nothing back, so the answers would hold this process's subscribers only.

A subscriber declares nothing new: `Event<T>` answering `Promise<void>` has no opinion, any
other return is one. The ANSWER is its own entity. A subscriber that does
not answer REFUSES the announcement rather than shrinking it: an announcer handed the
survivors cannot tell them from a complete answer, and its own law then reads silence as
consent. Pinned by `tests/emit-await.test.ts` and `demos/ask-quorum`.

**An event is transformed before it is announced, never on its way** — by the announcer, with a service of its frond or
a facade of another. `Pipe<T>` did it in between, unseen by who announces and by who reads, ordered by a `pipes:` of
its own, and made announcing depend on every process a wrapper lived in. It was taken out on 2026-12-23: one demo used it.
An event is public by nature, so what must be hidden never enters one. `Event` is transparent (`= T`), so the scan keeps it
by NAME in the syntax (`TypeReader`) — the checker keeps nothing of an alias.

**`Emit<T>` / `Event<T>`** (`core/src/wire/emit.ts`, dispatched by `module/event/`, one `Announcement` per event) — every
other call names ONE recipient; an emission names a SUBJECT. Accepting an `Event<T>` IS the
subscription — no topic, no register call. It is a resolver, not a channel: nothing is
durable, and a subscriber keeps its validator, its binding and its middlewares. That is
also its PRICE, and it is what keeps a span from being one: measured 2026-09-11, an
operation costs **813 ns**, its span through a plain list of takers **53 ns**, and announced
**2408 ns** — three times the thing observed, once per operation. An event is worth a dispatch
when it crosses a boundary, not when it stays in one process. A ring is
refused, a diamond is legal. Announcing returns once every subscriber has been HANDED the
event; `app.deliver` waits for them all and REJECTS with an `AggregateError`. A field its
listener does not declare is left out and said once (`EventView`, `dispatch/`), the rest refused like any input. A listener whose code this process never READ is found on its card:
`CardOp.listens`, indexed by `RemoteRouter.listenersOf` and called through
the same remote facade; a card older than 30 s is read again (`RemoteProcess`, `boot/`), so `fougere serve blog` reaches `mail` and an `Emit<T, A>` gets its
answers back. It used to reach nobody in silence: the served process scanned `only:` its
frond, and `topology: false` — an option now gone — dropped every address besides. Pinned by
`tests/emit.test.ts` and `tests/emit-await.test.ts`.

**A family cycle is a check** — `tools/cycle-check.ts`, `pnpm arch:cycles`, run in CI beside
`pnpm arch`. `arch` asks what a file REACHES, this asks where it LIVES. It reports type-only
cycles too and marks what the emitted JS does not contain, and it prints the THIN SIDE
because that is what moves. It reads pairs, and it does not read a package's ROOT as a family — which is where the
  passes of 2026-09-10 found what it could not see: a family reaching down for a leaf that
  depends on nothing (`schema/src/lib/validation.ts`, `core/src/storage/`) while the root
  reached back up into it. Two exceptions are stated
with their reason: `field`↔`validator`, `axis`↔`field`. `entity`↔`field` went the day `FieldGroups`
moved under `field/`, since it names field names and nothing of an entity. A fourth went the day
the card stopped asking an axis how to be written: `roleOnCard` and `RoleDescriptor` sit under
`projection/card/`, so `projection` reads `axis` and nothing runs the other way.

**An imported name is a check** — `tools/import-check.ts`, `pnpm import:check`, run in CI
beside `publish:check` and `door:check`. Those two ask about the PACKAGE — what a tarball
promises, what it resolves once installed. This asks about the CALLERS: every VALUE import
of a `@fougere/*` entry anywhere in the repo, looked up in the entry it actually loads. A
`.mjs` host script, a scaffold template under `packages/cli/templates/` and a fenced block
in a README each name a door, and no tsconfig reads any of them — so the export pass of
2026-09-10, which counted callers, cut `generateSQL` and renamed `bootAppFromConfig` out
from under two of them. Both failed at their first run, the day after a green suite.

**Nuxt primitives** — `useQuery`/`useCommand` (a command on X revalidates mounted queries on
X), `useFormFor` (contract, not rendering; local validator = remote validator), `useCurrentUser`,
`invoke` (server dual, state via async context; one type for every host, `Invoke` in `app/shared/src/server/`, and the answer
read back into the types its schema promises). The key of a query follows its input: computed once, it had two
searches that began alike share their rows. A refusal crosses what Nuxt keeps of an error (`ReadFailure`), and a `NotFoundError`
makes the page a 404. Metadata is the imported entity class.

**Validation** — `@cfworker/json-schema` (edge-safe). `Entity.validate(input)` →
`{ success, data }` | `{ success: false, errors: [{path, message}] }`.

## Conventions

- TypeScript strict, ESM, ES2022, Node16 resolution ; pnpm ; vitest ; no decorators, no Zod
- **Prettier writes the layout** (`.prettierrc`, 90 columns): `pnpm format` before a commit, `pnpm format:check` in CI.
- **TS 7 (native tsc) at the root** ; `packages/core` compiles and scans with
  `@typescript/typescript6` — measured ~25 % faster than 5.9 on the scan's program, same
  answer. `unstable/` is not a destination yet, and neither is oxc while the scan reads types.
- **`packages/app/nuxt` is built by `@nuxt/module-builder`**, on a TypeScript 6 of its own, like the
  scan: the builder writes declarations through a compiler API TypeScript 7 does not offer yet. It asks for
  5.9, and its output is the same under 6. `nuxt-module-build prepare`
  writes `.nuxt/`, whose types are the real `#imports`. Its `tsconfig.json` extends `tsconfig.strict.json`
  and never `tsconfig.base.json`: an `outDir` there makes the builder write EMPTY declarations, in
  silence. Pinned by `app/nuxt/tests/published.test.ts`.
- **`.vue` files are not type-checked** — `typecheck` reads the project's root tsconfig, which covers
  the fronds and the config and stops at the SFC.
  `vue-tsc` needs `typescript/lib/tsc`, a path the native tsc no longer exports. Rejected
  2026-08-06; revisit when vue-tsc runs on TS 7.
- `"types": ["node"]` explicit in tsconfig.base — TS 7 dropped automatic @types
- `resolveStorage()` (`@fougere/defaults`) is the single place that reads `sources:`
- `graphql` deduplicated across the workspace (override + hoist)
- `better-sqlite3` bindings may need `npx prebuild-install` in its pnpm dir
- **Measure before concluding.** On a design question, run the grep or the probe FIRST and
  answer with the number.
- **The code is meant to stand on its own — two rules.** A `//` inside the code: none. If one
  is about to explain something, change the code instead. A JSDoc: on an EXPORT only, ONE
  sentence — what it is or when to call it — then, when a case surprises, ONE `Ex:` line, plus its
  `Documented:` link. No why, no history ("used to", "measured"), no explanation of the concept: the why is the doc
  page's, a behaviour is a test's. A JSDoc that needs a second sentence says the name or the
  cut is wrong. The export's sentence stays because `site/apps/web/modules/reference.ts`
  projects it into `content/reference/`. Measured 2026-11-07: 21.9 % comment lines, 79 % of
  them JSDoc, 726 blocks of four lines or more. `fougere-notes/docs/notes/style-chok.md` holds
  the rest — how a tree is cut, how a thing is named, and the words to avoid.
- **`private` by default, `protected` on a class made to be extended** — `Logger`, `Repository`, `FougereError`, `Crud`,
  `Mirror`, `Admin`: what an app writes `extends` in front of. `protected` is a promise, since renaming one breaks the class
  below it, where opening a `private` one breaks nobody. Everything else is changed by a wrapper standing in front of it.
- **A comment names its doc page when one exists** —
  `Documented: [ports](https://fougere.dev/docs/concepts/port).` on the last line of the
  block. A markdown link on the ABSOLUTE url, because that is the one an editor's hover can
  open: VS Code renders markdown in a JSDoc hover and a site-relative path resolves against
  nothing there. Never a file path — the route survives the file moving, the same reason a
  reference here is a path plus a SYMBOL and never a line number. Only where the page
  explains the concept, never as a second description of what the code already shows.
- **A fact of the docs lives in ONE page** — a number, a name, a behaviour — and the others
  link to it. A fact copied into two pages is a fact one of them will stop telling: measured
  2026-10-16, five such facts, and in every one a copy had drifted.
- **Never cite a line number in this file.** A path plus a SYMBOL survives a refactor;
  `bootstrap.ts:295` survives neither an edit nor a move. Measured 2026-08-17: five of eleven
  line references already pointed at a blank line or an unrelated comment.
- **Probe the Known issues by commit recency**, not by how old an entry looks —
  `python3 scripts/stale-notes.py --since 7`. Measured over 31 entries: the six that were
  false all cited code touched in the last seven days.
- Commits: title + 1-3 lines. Never `git add -A` (parallel sessions)
- **Everything committed here is in English** — commit messages, PR bodies, comments, tests,
  `README.md`, `CLAUDE.md`.

## Kept on purpose

A choice and what it costs, so nobody repairs it. One that a user meets is in the docs instead.

- **`reach` counts a façade crossing, never an event, and stops at the first neighbour.** `hops` is a
  width. Counting events would move a sampling rate and a load threshold, which are the operator's;
  a depth composed card by card would guess what a trace already measures.
- **The declared topology draws no edge to a frond whose code this process never loaded** — `fougere graph` reads the
  whole project, and the counted edges name such a frond at its first call or event.
- **A surface crosses in the address, `public:post`**, so a receiver that does not know the word refuses instead of
  answering the default operations. Only a call from another process may write one.
- **Migrating takes the whole project.** A process carrying one frond can check a table whose key
  names an entity it never saw, and cannot write it: `fougere migrate` boots every frond.
- **`onQuery` is a list of the MODULE** (`adapter/sql/src/query/QuerySink.ts`): the Kysely is built
  before any app exists. The async context says which operation ran a statement; two apps in one
  process share the list.
- **With no adapter imported, `adapters:` accepts anything in the TYPE** — an empty interface admits
  every value. The adapter's format refuses it at run time.
- **`expose` narrows the protocols, `surfaces:` says who is served.** `packages/decorators` holds a
  method-level `@expose` that nothing reads yet.
- **A package that registers at load lists it in `sideEffects`** — the entry an app imports AND the
  file that registers. Nitro drops an import it reads as free of effects, and the built site then
  answers `Unknown source`. `@fougere/nuxt` keeps an external import whole, where Nitro reads none.
- **Core never depends on the compiler, not even in a test**: it closes a cycle pnpm 12 refuses to
  build. A core test states its fronds with `frond()`; what the scan deduces is tested in the compiler.
- **`OperationsMap` stays an alias**: eleven files read better for it than for `Map<string, OperationContract>`.
- **A value is converted once, where a caller sends it.** What code writes is the value itself: `StorageGuard` judges it and
  only reads a date written as a text.
- **No link secret between processes**: a receiver establishes its caller with `verify`, and refuses to
  start beyond loopback without one.
- **In a test, `schema.getTypeMap()` and never `printSchema()`**: `graphql` loaded twice, ESM and CJS.

## Known issues

Only what does not work, in its own file — never a choice, never a missing feature:

@KNOWN_ISSUES.md
