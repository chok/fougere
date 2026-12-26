# @fougere/schema

## 0.41.0

### Patch Changes

- @fougere/error@0.41.0
- @fougere/registry@0.41.0

## 0.40.0

### Patch Changes

- @fougere/error@0.40.0
- @fougere/registry@0.40.0

## 0.39.0

### Patch Changes

- @fougere/error@0.39.0
- @fougere/registry@0.39.0

## 0.38.0

### Patch Changes

- @fougere/error@0.38.0
- @fougere/registry@0.38.0

## 0.37.0

### Patch Changes

- @fougere/error@0.37.0
- @fougere/registry@0.37.0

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

- @fougere/error@0.36.0
- @fougere/registry@0.36.0

## 0.35.2

### Patch Changes

- @fougere/error@0.35.2
- @fougere/registry@0.35.2

## 0.35.1

### Patch Changes

- @fougere/error@0.35.1
- @fougere/registry@0.35.1

## 0.35.0

### Minor Changes

- e5c43bc: - **Two operations at one REST address refuse the boot**, naming both and the line that gives one its own: `operations: { 'post.findById': { rest: { path: '/…' } } }`. The first used to answer for both, in silence: `list(tag)` and `findById(id)` are both `/posts/:x`.
  - **A list is sent in the query**, `/posts/find-many?ids=a&ids=b`, where its address held one value only, `/posts/find-many/a`.
  - `?tags=a` is a list of one, and `?rank=3` a number where the field may be `null`; both were refused.
  - An address that cannot be decoded, `/posts/%E0%A4%A`, is a `400` where it was a `500`.
  - `HEAD` answers what `GET` does, without the body.
  - `prefix: 'v1'` and `'/v1/'` are `/v1` everywhere, `openapi.json` included.
  - The OpenAPI document says `200` and the row for a removal that answers it, and puts a parameter in the query when that is where it is read.
  - `Shapes.fromQuery(shape, value)` reads what a query string holds, a list included.
  - The document says `201` wherever the door answers it: both read one rule.
  - `new RouteTable(…).match(method, path)` is what `matchRoute(table, method, segmentsOf(path))` was, and `new PublishedApi(app)` what `describedAt` and `describedPaths` were: `at(method, path)` and `paths`.
- 2e0175c: `NamedTerm.isRegistered()` is what `NamedTerm.answered()` was: whether this process has something under the name an entity writes. An app that only declares entities changes nothing.

### Patch Changes

- 78b58d3: - `diff` sees a field added under the name another one had before it was renamed, and one named like a member every object has, `constructor`. `fougere migrate` then says when it is required and has no default, and a second run no longer renames again.
  - `rename()` refuses two fields that would carry one name, naming both, where one of them was lost.
  - A list is refused where a row is expected: an empty one was read as a row with no field.
  - A field given as `undefined` to `create` or `update` is filled like one left out: `create({ id: undefined })` generates its id.
  - @fougere/error@0.35.0
  - @fougere/registry@0.35.0

## 0.34.0

### Patch Changes

- @fougere/error@0.34.0
- @fougere/registry@0.34.0

## 0.33.0

### Minor Changes

- 6375950: What goes wrong is read the same way in the log, in the terminal and at the start of an app.

  - A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
  - `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
  - A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
  - What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
  - A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
  - `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.

### Patch Changes

- d9cd601: One declaration now migrates and reads the same on the four engines, each run against a real server.

  - **SQL Server**: `list({ limit })` and `findBy` answer, a second `migrate` no longer fails on an index that exists, and a text with a `min` or a `max` creates its table.
  - **MySQL**: `migrate` failed on any `unique()` or `indexed()` field. A text's `max` counts characters, where it counted bytes.
  - **`unique()` is held by one index**, `<table>_<column>_idx`, where a fresh table got two. `createTableSQL` alone no longer writes it: `generateSQL` gives both statements. A database that already has the two keeps them; `<table>_<column>_key` can be dropped.
  - **A group of `index:`** is created by `migrate`, which only created the indexes of single fields.
  - **`integer` → `number`** is widened by a frozen step instead of refused.

- Updated dependencies [d92cc64]
- Updated dependencies [833e4ca]
- Updated dependencies [6375950]
  - @fougere/error@0.33.0
  - @fougere/registry@0.33.0

## 0.32.1

### Patch Changes

- @fougere/registry@0.32.1

## 0.32.0

### Minor Changes

- 26f7987: A derivation states what it clears once, and the group of two has the owner its own
  commit named.

  Four of the seven ways to build a `SchemaDefinition` were writing `previous: undefined,
anchored: false` by hand — the same re-threading that once dropped a member from the list
  without anyone noticing. `derived` states it for all four, and `restated` is its dual:
  `declares` and `anchor` cut nothing, so what they do not name is kept by construction.

  `SchemaConstraints` becomes a class. `deduplicated` — a free function in `FieldSet` with
  four callers — and `constraintsRenamed` — private on `SchemaDefinition` — were both
  deciding about a composite `unique` from outside it; they are now `SchemaConstraints.of`
  and `.renamed`, and the three `as CompositeUnique<Fields> | undefined` casts are gone with
  them. `FieldSet.declaring` answers `groups`, the composites it leaves to the schema, and
  no longer deduplicates on the way out.

  `Schema.of({ constraints })` now takes a `SchemaConstraints`, built with
  `SchemaConstraints.of([['tenant', 'email']])` rather than an object literal. Nothing
  outside the package was importing the type.

- faa1c8c: A format carries the type it admits, so a key is stated once.

  `Format<T>` and `Accepted<F>` replace the four interfaces an axis wrote beside its format —
  `LifecycleRules`, `RoleRules`, `BoundaryRules` and `Meta` are derived now. What JSON Schema
  cannot say passes through one door, `Format.text.as<GeneratorRef>()`. A reading holds its rules
  whole rather than copying their keys, and `role.relation.to` is required by the format, so an
  absent target is refused by the document and a target that is not a function by `Role.refusals`.

- a55a925: `Format` writes the JSON Schema, so an axis states its keys and never a document.

  `Format.of('axis/lifecycle').key('create', …).closed()` produces the `$id`, the `$ref`, the
  `$defs` and the closing; `LIFECYCLE_FORMAT`, `ROLE_FORMAT`, `BOUNDARY_FORMAT` and the adapter's
  `adapter.schema.json` are gone with the literals they held. An object closes with
  `propertyNames`, so an unknown key is refused under its own name and the message lists the legal
  ones: `lifecycle.craete: Instance does not match any of ["create","update"]`.

- a56d959: A handler serves its public methods, inherited ones included. To serve the five operations of an entity's rows, extend `Crud<Post>`, an ordinary class of `@fougere/core`; a handler extending `Repository<Post>` now serves every gesture of the rows, and the boot refuses those no request can carry — ask for the repository instead, `constructor(private posts: Repository<Post>)`. `Primary<Post>`, `Create<Post>` and `Update<Post>` (`@fougere/schema`) say what designates a row, what creates one and what changes one; `id: Primary<Post>` designates a post, and a plain `id: string` no longer does in `PostHandler`. A `fronds.ts` written by hand states such a handler with `crud(PostHandler, Post)`, where it wrote `{ ctor: PostHandler, repository: Post }`.
- 4e7832e: What a handler writes is judged by the validator that judges what a caller sends (`InputValidator`, with `byServer: true`): `create`, `createAll`, `upsert` and `upsertAll` refuse a row missing a required field, naming it, and an `undefined` in `update` is no change. Memory and files used to keep the incomplete row, and to erase the field set to `undefined`, where a SQL engine refused the first and ignored the second. An `update` that changes nothing answers the row on SQL, where it was a syntax error. `Crud` holds its repository as `this.repository`, where it was `this.rows`.
- 03ab24b: A page importing a facade and no entity loads in `dev`: `pluralize` was CommonJS, which a browser refused. Its ES module replaces it; the one entity name it spells otherwise is `Canvas`, whose table becomes `canvases`.
- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

- d8c0f34: A `fronds.ts` written by hand states a signature with the types themselves: `params: { id: Primary(Post), input: Create(Post), state: State }`, `output: Page(Post)`, `output: { type: Post, optional: true }`. `State` replaces the string `'State'`. `Markers` (`@fougere/core`) holds what each of these types means. In a binding plan, `{ kind: 'context' }` and `{ kind: 'state' }` are now `{ kind: 'value', type: 'InvocationContext' }` and `{ kind: 'value', type: 'State' }`. GraphQL reads how much an operation answers off its contract, so a page or a list stated by hand is one.
- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.
- da26057: A value is admitted and handed back in the domain's form, once.

  `validate`, then `null`, then `Boundary.decode` was written three times — the client door
  and both of the storage guard's. `FieldValueValidator.parse` is the door for the sequence,
  and the only judgement it carries is that `null` never reaches a codec.

  Two doors decode, which is the policy and not an oversight: the client one on what arrives,
  the guard on what a handler writes, because both hand the storage a parsed value. That asks
  the decoder for idempotence, which the shipped one happens to give on its first line and
  nothing required — `Decoder` says so now, and a test holds it.

  And a derived gesture writes through the store rather than the front door: `upsertAll`
  reached `upsert` on `this`, so a caller that wrapped the port was traversed twice and a
  non-idempotent codec halved the row it stored.

- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

- 6f0b370: A word of the vocabulary refuses an option it does not know, under its own name: `text({ minn: 1 })` and `text({ boundary: 'writeOnly' })` used to pass at run time with the key dropped. `text`, `number`, `bool` and `date` are declared as one table their options type, their format and their shape derive from.
- 6516404: What an entity keeps from its callers stays kept wherever it is.

  - An answer holding an entity, `Promise<{ user: User }>`, sent its `writeOnly` fields. The scan reads the type of an answer as it reads that of an input, so the card, OpenAPI and the mask say what goes out, and a `Date` in it arrives as a `Date`. One it cannot read that holds an entity with a field to keep refuses the boot (`answer-unmasked`): answer a plain object type, or declare `output`.
  - A caller could find a `writeOnly` field out by filtering or sorting on it. A field an operation does not answer can no longer be asked about (`Unknown field`). Code may still.
  - A `readOnly` field inside `json(Line)` was taken from a caller. It is refused, `line.price: Read-only`.

  **Breaking.** An operation whose type says `{ id: string }` answers `id` alone, where a longer row went out whole.

- 3b036de: An axis is its class: `static format` states what it admits, the instance reads it.

  `lifecycleAxis`, `boundaryAxis` and `roleAxis` are gone — `Lifecycle`, `Boundary` and `Role`
  carry the format and, for `role` alone, the two conversions a card needs. `Axis.slot` is gone
  with them: the key a registration states is the slot, so the name lives in one place.

- fafb1a0: An axis is one file, and the conversion a card needs is stated only by the axis that has one.

  `LifecycleRules`, `LifecycleAxis` and `Lifecycle` were one subject in three files; so were the
  role and boundary trios. `Axis.describe` and `Axis.reconstruct` are optional: `role` states them
  because its card carries a name where its declaration carries a function, and the other two stop
  writing `(value) => value` twice.

- c2cc0fc: An axis registers, and the format of a field is what the registry holds.

  `Axes` is a `Registry<Axis>` carrying `role`, `lifecycle` and `boundary`, and
  `Axes.register('tenancy', tenancyAxis)` is how a package outside `@fougere/schema` declares a
  fourth: its key becomes legal, its format judges it, its slot is kept on the field and carried
  by the card. `EXTENSION_AXES` and `EXTENSION_SLOTS` are gone — `Axes.all` and `Axes.names` say
  the same thing and move when a registration does. `FougereFieldAxes` types what a declaration may
  state, as `FougereEntityAdapters` already does for `adapters:`; reading a slot stays what the
  three core axes do — `Lifecycle.of(field)` asks for the shape it reads, never for a `Field`.

- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- bb84f1d: The auth is a frond, and a call's state is declared.

  `auth: betterAuth({ … })` becomes `fronds: { auth: betterAuth({ … }) }`: the entry holds the
  frond, which carries its extension, so `only:` leaves the engine out of a process that does not
  serve it. An extension declares what a call's `state` may hold (`Extension.state`); the state is
  judged where it entered, a receiver marks a call `crossed`, and `Collector(User)` hands on a
  `User` rebuilt from what crossed. A date inside `json(Entity)` or `list()` is now read back as a
  `Date`.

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

- b1b7ba4: Breaking: `primary()` generates a UUIDv7 — `cuid2` cost about 90 µs an id — stored as `uuid` on Postgres, as is every `ref()` to it. A table made before keeps its key as `text`, and the boot refuses it by name: convert the column, or keep `primary({ generate: 'cuid2' })`. A project that froze its schema freezes again. Table and route names share one pluralization (`categorys` is now `categories`), and a `bigint` column reads back as a number.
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

- e6d62db: `Formats` is `StringFormats`, because `Format` now names what writes a JSON Schema.

  The registry holds the predicates behind the `format` keyword — `slug`, `siret` — and the word
  was doing two jobs since `Format.of(…)` arrived.

- 9ad8db7: The card knows how to write an axis; an axis knows nothing of the card.

  `Axis.describe` and `Axis.reconstruct` are gone. `CardForms` — a registry the card holds —
  names the axes whose card form differs from their declaration, and `role` is the only one
  today. An axis absent from it travels as itself, which is what `lifecycle`, `boundary` and
  anything registered from outside do, and a third party states its own form on the card side
  without touching the axis. The `axis`↔`projection` cycle went with it: one import ran that way
  against twenty the other.

- ecc0021: The REST route of an operation is read off its contract. `update` answers `PATCH` (a `PUT` there answers `405`), an op taking `Partial<Post>` or only fields of the row it points at is a `PATCH` with those fields in the body, one taking a whole `Post` a `PUT`, and anything else a `POST`. A URL is three parts, each said by its owner: `protocols: { rest: { prefix } }` in `fougere.config.ts`, the frond's name (or `protocols: { rest: { path } }` in its `frond.config.ts`), then the op. A server calling `generateRoutes` now answers `/api/<frond>/posts`, like the web hosts.

  Breaking: `operations:` in `frond.config.ts` is keyed `'<address>.<op>'` — `{ 'cart.total': { kind: 'query' } }`; a bare name is refused with the keys it could have been. `generateRoutes` loses its `prefix` and `overrides` options and `rest()` its mount path: the prefix comes from `fougere.config.ts`, which may name an op's route only for a frond with no sources in the project.

  `Verbs.register('total', 'query')` in a frond's `vocabulary/` teaches a verb once, and the refusal of an op whose kind nothing tells gives the three lines that would settle it. A written scan or statement keeps `operations:` and `pipes:`, and a view derived from an entity as its cut.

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

- b1b7ba4: Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.

### Patch Changes

- 4c0ebd2: A descriptor's `enum` holds strings and numbers. It was typed `null[]`, so an entity `fougere sync` wrote from a card with a `oneOf` field did not compile.
- 1fb064c: A card says what each operation takes (`params`, card format `2.0`), and `fougere sync` writes it: `findById(id: string)` in place of `findById(invocation?: Invocation)`, which refused the call that works and accepted the one that fails. **Breaking.** A card of format `1` is refused, naming the address: upgrade both sides, then run `fougere sync` again in a project reading another repository. A frond written in another language states `params` on each operation. The card of an `update` no longer says a field is required, since a patch may leave any out.
- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- aa2be0c: A `writeOnly` field inside `json(Entity)` no longer leaves in an answer, at any depth. `json()` writes `writeOnly: true` on the property, so a card carries it, and a write keeps the field.
- 4386639: An error names itself with a literal, so a bundler cannot rename it.

  `new.target.name` is mangled in a browser bundle: measured in the site's build, `SchemaError`
  ships as `class e extends Error`, and every refusal raised there was named `e`.

- 5865037: A date is read back as a `Date` when its field is `readOnly`, and when it comes from the file source. Both used to hand back a string.
- da26057: Four rules that were written twice, and the families that had no home.

  The surfaces a handler answers on — its own, or the default and every surface naming it
  without a door of its own — was written in the effective model and again inline in the boot
  that registers the routes. They agreed on the rule and not on the name of the absence.
  `servedSurfaces` is where it lives, and `undefined` is the default surface as every key
  already spelled it.

  A presenter reads its binding plan when its façade is built, the way a handler already did:
  `computeBindingPlan` says of itself that it is decided once at boot and replayed per call,
  and the presenter rebuilt one per presentation from facts that were already settled.

  Two families were reaching down into a package root for a leaf that depends on nothing while
  the root reached back up into them — `storage` and the verdict's vocabulary. `core` keeps its
  storage port, its store frame and its criteria under `storage/`, an emission is a call and
  lives in `wire/`, and `schema` keeps `ValidationError` where `Registry` already was.
  Intra-package family cycles: core 5 → 2, schema 9 → 6, and what is left is stated.

- 4496a1f: Refusals and warnings say what is wrong and the line to write, without explaining the mechanism:
  `ItemHandler asks for ItemStorage. Ask for the repository instead: constructor(private item: Repository<Item>) {}.`
- 67a8f84: `.fougere/fronds.generated.ts` states a signature the way you would by hand: `publish: { params: { id: Primary(Post), author: User }, output: Post }`. The compiler copies each type and leaves its meaning to core.

  A type from another frond is read like any other, an alias of a port asks for the port (`type Log = Emit<LogLine>`), a parameter with a default needs no annotation (`limit = 10`), a branded primitive (`Cents`) is read as the primitive, and `Pick<Post, …>` and `Omit<Post, …>` are the entity cut to those fields, where `Omit` used to take the whole entity. On a surface serving a view, `Update<AuthorPublic>` takes the fields of the view: an update used to accept a field the view hides.

  In a `fronds.ts` written by hand, a parameter that is an entity is the body without `input:` saying so, and a type no value stands for is written `{ raw: 'Map<string, number>' }`.

- Updated dependencies [f22fcd4]
- Updated dependencies [4496a1f]
  - @fougere/registry@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/registry@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- @fougere/registry@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/registry@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- @fougere/registry@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/registry@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/registry@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- @fougere/registry@0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- @fougere/registry@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/registry@0.30.0-alpha.1

## 0.30.0-alpha.0

### Patch Changes

- 4c0ebd2: A descriptor's `enum` holds strings and numbers. It was typed `null[]`, so an entity `fougere sync` wrote from a card with a `oneOf` field did not compile.
- aa2be0c: A `writeOnly` field inside `json(Entity)` no longer leaves in an answer, at any depth. `json()` writes `writeOnly: true` on the property, so a card carries it, and a write keeps the field.
  - @fougere/registry@0.30.0-alpha.0

## 0.29.0-alpha.3

### Minor Changes

- Breaking: `primary()` generates a UUIDv7 — `cuid2` cost about 90 µs an id — stored as `uuid` on Postgres, as is every `ref()` to it. A table made before keeps its key as `text`, and the boot refuses it by name: convert the column, or keep `primary({ generate: 'cuid2' })`. A project that froze its schema freezes again. Table and route names share one pluralization (`categorys` is now `categories`), and a `bigint` column reads back as a number.
- Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.

### Patch Changes

- @fougere/registry@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/registry@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Released with every other package, so a project scaffolded at this version finds all of them.

## 0.28.0-alpha.2

### Minor Changes

- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.

## 0.8.4-alpha.0

### Minor Changes

- 26f7987: A derivation states what it clears once, and the group of two has the owner its own
  commit named.

  Four of the seven ways to build a `SchemaDefinition` were writing `previous: undefined,
anchored: false` by hand — the same re-threading that once dropped a member from the list
  without anyone noticing. `derived` states it for all four, and `restated` is its dual:
  `declares` and `anchor` cut nothing, so what they do not name is kept by construction.

  `SchemaConstraints` becomes a class. `deduplicated` — a free function in `FieldSet` with
  four callers — and `constraintsRenamed` — private on `SchemaDefinition` — were both
  deciding about a composite `unique` from outside it; they are now `SchemaConstraints.of`
  and `.renamed`, and the three `as CompositeUnique<Fields> | undefined` casts are gone with
  them. `FieldSet.declaring` answers `groups`, the composites it leaves to the schema, and
  no longer deduplicates on the way out.

  `Schema.of({ constraints })` now takes a `SchemaConstraints`, built with
  `SchemaConstraints.of([['tenant', 'email']])` rather than an object literal. Nothing
  outside the package was importing the type.

- A value is admitted and handed back in the domain's form, once.

  `validate`, then `null`, then `Boundary.decode` was written three times — the client facade
  and both of the storage guard's. `FieldValueValidator.parse` is the facade for the sequence,
  and the only judgement it carries is that `null` never reaches a codec.

  Two facades decode, which is the policy and not an oversight: the client one on what arrives,
  the guard on what a handler writes, because both hand the storage a parsed value. That asks
  the decoder for idempotence, which the shipped one happens to give on its first line and
  nothing required — `Decoder` says so now, and a test holds it.

  And a derived gesture writes through the store rather than the front facade: `upsertAll`
  reached `upsert` on `this`, so a caller that wrapped the port was traversed twice and a
  non-idempotent codec halved the row it stored.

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

### Patch Changes

- Four rules that were written twice, and the families that had no home.

  The surfaces a handler answers on — its own, or the default and every surface naming it
  without a facade of its own — was written in the effective model and again inline in the boot
  that registers the routes. They agreed on the rule and not on the name of the absence.
  `servedSurfaces` is where it lives, and `undefined` is the default surface as every key
  already spelled it.

  A presenter reads its binding plan when its façade is built, the way a handler already did:
  `computeBindingPlan` says of itself that it is decided once at boot and replayed per call,
  and the presenter rebuilt one per presentation from facts that were already settled.

  Two families were reaching down into a package root for a leaf that depends on nothing while
  the root reached back up into them — `storage` and the verdict's vocabulary. `core` keeps its
  storage port, its store frame and its criteria under `storage/`, an emission is a call and
  lives in `wire/`, and `schema` keeps `ValidationError` where `Registry` already was.
  Intra-package family cycles: core 5 → 2, schema 9 → 6, and what is left is stated.

## 0.8.2-alpha.0

### Patch Changes

- A word of the vocabulary says which of three things it is: `primitive/` builds a field,
  `preset/` states one member more on another word, `rule/` takes a field and adds a
  statement — the seven `vocabulary()` makes. `RoleRules` joins `LifecycleRules` and
  `BoundaryRef` at the facade, and `Meta` leaves `axis/`: it had one reader, `Field`, and
  says `description`, which no axis reads. Import paths inside the package moved; the
  package's facade did not — it publishes `"."` alone.

## 0.7.0-alpha.0

### Minor Changes

- A descriptor is converted at the facade, and a schema circulates.

  `SchemaOrCard` had the four adapters announce they took either form, and `toTable`
  rebuilt the schema twice for the one nobody passed them — `boot/remote.ts` already
  converted at discovery, through `Card.fromDescriptor(…).toSchema()`. The adapters read
  `SchemaView`, and the union is gone from `@fougere/schema` with the two functions that
  only existed to collapse it, `schemaOf` and `fieldsOf`. The `schemaOf` of
  `@fougere/adapter-graphql`, which builds a `GraphQLSchema` from an app, is a different
  function and is untouched.

- An adapter states the format of its entry, as data.

  The level below a field name had no judge: `adapter/sql` read it with `?.` and degraded
  in silence on a typo. `adapter/sql/src/adapter.schema.json` is that format, imported with
  `with { type: 'json' }`, and `SqlField` is derived from it. `AdapterFieldValidator` takes
  a format and refuses what it does not admit, where the adapter READS — at `toTable`, not
  at `entity()`, which runs at its own module's evaluation. `EntityAdapterSet` owns the two
  levels an entry is addressed by, adapter name then field name, and always exists, so
  `getAdapters()` is never `undefined`.

- 7376ae7: A composite unique constraint belongs to the schema it constrains, not to each of its
  members.

  `FieldGroup` and `Unique` are gone from the public surface. A field carries
  `role.unique` as a boolean, read through `Role.of(field).isUnique`; a group spanning
  several fields lives once in `SchemaConstraints`, answered by `getUnique()` as before.
  The wire format is unchanged in both directions, pinned byte for byte by the v1 fixtures.

  With the sentinel gone — `unique()` no longer writes an empty group waiting to learn its
  key — `FieldGroup.isSelf`, `resolvedOn`, `Role.resolvedOn` and `Field.rename` had nothing
  left to do.

- 47513d2: `EntityTypes` and `FacadeTypes` move to the CLI, which was their only reader.

  Neither derives from anything the schema owns: `EntityTypes` reads a `SchemaDescriptor`
  and touches no field, no axis and no validator, while `FacadeTypes` writes the name
  `Invocation`, which belongs to the call contract. Their two copies of `propertyKey` and
  `docCommentOf` become one. Removed from the `@fougere/schema` root with no deprecated
  re-export.

### Patch Changes

- Four things a card or a declaration lost in silence.

  A declaration that mentions no `unique` KEEPS the groups it had; an empty list still
  clears them. A group is identified by its members, not by `join(' ')`. The card reads a
  shape back whole, as it wrote it — the keyword list it walked instead was a second
  inventory of the shape. And `description` is an annotation, so changing it no longer
  reports a `reshaped` that SQL reads as a bound that moved.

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

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.
