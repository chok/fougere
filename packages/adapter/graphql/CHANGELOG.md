# @fougere/schema-graphql

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/http@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
- Updated dependencies [3d0fde8]
  - @fougere/core@0.40.0
  - @fougere/http@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/http@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/http@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/http@0.37.0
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

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/schema@0.36.0
  - @fougere/http@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/http@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/http@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

- 0af9fb7: Cases where GraphQL published or answered something else than the operation does:

  - Two fronds that declare an entity under one name no longer read each other's rows when one query follows a relation of both.
  - The children of an entity are found whatever its primary key is called; they were always empty unless it was `id`.
  - A date inside a `json(Line)` or a `list(date())` is written as ISO, as one at the top level is, where it was a number of milliseconds.
  - An operation answering `Page<PostCard>` publishes a page of `PostCard`, beside a `list` or without one; without one, the app refused to start.
  - A parameter is published as what it is: `number` is a `Float`, `string[]` a list. **A document that declares `$price: Int!` for one now declares `Float!`.**
  - An operation taking `Update<Post>` asks only for what changes, and no longer offers `id`, whatever it is called.
  - An operation called `update` that takes a whole `Post` now asks for all of it.
  - A `list()` inside a `json(Line)` is published as a list; it was a text, and reading it failed.
  - A `many()` whose target is served without a `list` is left out of the type, where asking for it failed.
  - When two operations have one root field, the refusal gives a line the boot accepts: `operations: { 'chapter.ofBook': { graphql: '…' } }`.
  - **A field its entity requires is published as required**: `title: String!`, where only dates and lists were. A client that generates its types no longer has to check for `null`. A handler that leaves such a field out of its answer is told so by GraphQL, and the row around it becomes `null`: answer a view, `Post.pick('id', 'title')`, for a row that is not whole.

### Patch Changes

- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0
  - @fougere/http@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/http@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- f177e3e: An app that does not start always says why the same way: every reason found, each with a code, what it is about and where to look. An entry of `fougere.config.ts`, a missing driver, two GraphQL types of one name or a value nothing sets used to be a sentence of their own over a stack.

  - `BootError` replaces `BootRefusal`. `error.reasons` holds the reasons as data, and `error.message` reads `Fougere cannot start: 2 reasons.` where it read `Fougere boot refused: …`.
  - `refusalOf(diagnostics, what)` is `BootError.refuse(diagnostics)`.
  - `ProtocolType.built` answers `Reason[]` where it answered sentences.

- 833e4ca: An error is a class, and what it extends says who may read it. An app names its own by extending a family, with nothing to register: `class SoldOutError extends ConflictError { override readonly code = 'SOLD_OUT'; }` answers 409 on REST, and its code is read by GraphQL, OpenAPI, a page, the traces and another process.

  - Two families are new: `PaymentRequiredError` (402) and `UnavailableForLegalReasonsError` (451).
  - `new FougereError({ code: 'CONFLICT', message })` is `new ConflictError(message)`: one class per family, `cause`, `details`, `address` and `operation` in the second argument.
  - `FougereError` itself is now for what a caller may not read: it answers `Internal error`, and the log holds it whole. `PublicError` is the readable one.
  - `ErrorCode` is a type and no longer an enum: `ErrorCode.CONFLICT` is `'CONFLICT'`.
  - `toHttpError` is gone: `statusOf` of `@fougere/http` gives the status, `toPublicError` the body.
  - The metric attribute `fougere.outcome` has a third value, `refused`. A refusal no longer counts as an `error`, so an alert on the error rate stops ringing for a missing article.
  - The card is format 2.1: a refusal is a code, or `{ code, family }` for one an app wrote.
  - `fougere sync` escapes the names a remote card gives before writing them into `facade.ts`. Run it again for a frond synced before this version: its `facade.ts` names the enum.

### Patch Changes

- d92cc64: A failure has an id, the same in the log of every process it went through and in what the caller received: `#3fa9c1d2` in the logs, `id` on the error a page reads. It is written whole once, where it broke, and in one line without a stack elsewhere, where one bug behind another process used to print four stacks that nothing tied together.

  The id comes back with the error, so nothing is installed for it. `observability()` puts it on the span, as `fougere.failure`, and the panel's calls carry it. A refusal has none.

- f25f575: `servedSurfaces(frond, handler)` and `isScanned(frond)` are gone: a frond of `app.fronds` is a `Frond`, which answers `frond.surfacesOf(handler)` and `frond.isScanned()`. `Fronds.list(descriptors)` makes one from a descriptor. `presentedFields(frond, presenter)` is `new PresentedFields(frond, presenter).names`, and `basesOf(providers, isAnswered)` of `@fougere/core/descriptor` is `new PortCandidates(providers, isAnswered)`. `release(entity, key, releasing, visited, row)` is `new Release(releasing, entity, key, visited).run(row)`, and `releasing(rowHosts)` is no longer exported: ask for `Releasing` in a constructor. In `@fougere/core/node`, `contractOf(name, operation, collected)` is `new WrittenOperation(name, operation, collected).contract()`, and `bodiesOf(params, collected)` its `bodies()`.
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

- 21cc1fd: - **A session expires.** After 30 days without a visit, or after `session: { maxAge }` seconds; the rows go as new sessions open. `stateSession` gains an `expiresAt` column: run `fougere migrate --apply`. A row written before and never visited again keeps no date, and is yours to delete.
  - **`fougere serve blog` listens on the port of its `url` only when that `url` is on this machine.** Behind a proxy it listens on `PORT`, else 4100. An `https://` url used to mean port 443.
  - **`fougere serve --host 0.0.0.0`** listens beyond this machine, which a container of its own needs. It refuses to start without `FOUGERE_ROOT_KEY`: any caller would be trusted.
  - **GraphQL answers an app that serves commands alone**, with one query field named `_empty`.
  - **Observability loads on a Cloudflare Worker with no `flushMs: 0`**: the timer the runtime refuses at load is set at the first line sent.
  - **`@fougere/vite` and `@fougere/next` read `conventions:`.** `withFougere(config)` now answers a promise, which Next awaits.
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
  - @fougere/http@0.33.0
  - @fougere/schema@0.33.0

## 0.32.1

### Patch Changes

- c5f17eb: A process keeps nothing a caller invents. GraphQL builds the schema of each declared surface at boot, and `/graphql/<any other name>` is no request of its own, where each name built a schema and kept it for good; two types of one name refuse the boot on every surface. An operation asked of a frond in another process is no longer kept as a route, so an invented one takes no memory and is not listed among what the address serves. The ring of errors forgets a group it dropped, whose next error was never shown again; the metrics hold 2000 series and count the rest under `otel.metric.overflow`, as OpenTelemetry does; a read that leaves the page leaves no key behind. `schemaOf(app, surface)` throws on a surface no frond declares.
- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/http@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- 73e04cd: A field holding `json(Entity)` is a GraphQL type on both sides, at any depth, where it was a `String` on its own. Selecting one now needs subfields, and an input takes an object. A `writeOnly` field stays out of the output type. A bare `json()` remains a `String`.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- 73e04cd: Every operation has its GraphQL field, whatever it answers. A `string` or a `number` answer has its scalar, `void` a nullable `Boolean`, and an object no schema states is a `String` holding its JSON. Such an op used to be left out in silence, or typed as its handler's entity, which it did not answer.
- 54239a8: An operation's words are written once: `OPERATION_KINDS`, `CARDINALITIES` and `PLACEMENTS`,
  each with its type, where `'query' | 'command'` was spelled ten times and the cardinality three.
  `CardOp` and `frond.config.ts`'s overrides derive from `OperationContract` and
  `OperationOverride` instead of restating them.

  An op's placement is flat — `op.frond`, `op.placement`, `op.remote` — where it was
  `op.placement.runtime`, and `reach.fronds[]` says `placement` too. `fougere explain --json`
  follows.

  `fougere sync` writes the same refusals a scan does, the framework's included: one `codesOf`
  for both. `@fougere/adapter-graphql` depends on `@fougere/core` and reads its types.

- 7c8e2c3: The root field of a `list` takes the plural a table and a REST route already use: `Person` answers `people` where it answered `persons`, and `Day` answers `days` where it answered `daies`. A client querying those names changes with it, or the frond names the field in `operations:`.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- ecc0021: The REST route of an operation is read off its contract. `update` answers `PATCH` (a `PUT` there answers `405`), an op taking `Partial<Post>` or only fields of the row it points at is a `PATCH` with those fields in the body, one taking a whole `Post` a `PUT`, and anything else a `POST`. A URL is three parts, each said by its owner: `protocols: { rest: { prefix } }` in `fougere.config.ts`, the frond's name (or `protocols: { rest: { path } }` in its `frond.config.ts`), then the op. A server calling `generateRoutes` now answers `/api/<frond>/posts`, like the web hosts.

  Breaking: `operations:` in `frond.config.ts` is keyed `'<address>.<op>'` — `{ 'cart.total': { kind: 'query' } }`; a bare name is refused with the keys it could have been. `generateRoutes` loses its `prefix` and `overrides` options and `rest()` its mount path: the prefix comes from `fougere.config.ts`, which may name an op's route only for a frond with no sources in the project.

  `Verbs.register('total', 'query')` in a frond's `vocabulary/` teaches a verb once, and the refusal of an op whose kind nothing tells gives the three lines that would settle it. A written scan or statement keeps `operations:` and `pipes:`, and a view derived from an entity as its cut.

### Patch Changes

- 5ccd265: `contexts` left an effective operation and `fougere explain --json`: a parameter already says it is given the `InvocationContext`. GraphQL builds its arguments from the binding alone, so `registerOperations` called by hand needs one — `contractOf` writes it.
- 0275bea: A list over GraphQL takes its filters as arguments, one value per field of its rows, and how it is paged and sorted in `pagination` — `posts(status: published, pagination: { limit: 10 })` — as REST reads `?status=published&limit=10`. `posts(limit: 10)` is now `posts(pagination: { limit: 10 })`. The OpenAPI document lists both: the options of a list (`limit`, `orderBy`…) and the fields it filters by. The fields are core's `criteriaOf`.
- cf0fe1e: An adapter states in its `package.json` (`sideEffects`) the entry an app imports for its effect and
  the file that registers, so a bundler keeps `import '@fougere/adapter-sql'`. `@fougere/nuxt` no longer
  reads the config with TypeScript to keep it, and `packagesImportedBy` is gone. A third party's adapter
  states its own `sideEffects`.
- d8c0f34: A `fronds.ts` written by hand states a signature with the types themselves: `params: { id: Primary(Post), input: Create(Post), state: State }`, `output: Page(Post)`, `output: { type: Post, optional: true }`. `State` replaces the string `'State'`. `Markers` (`@fougere/core`) holds what each of these types means. In a binding plan, `{ kind: 'context' }` and `{ kind: 'state' }` are now `{ kind: 'value', type: 'InvocationContext' }` and `{ kind: 'value', type: 'State' }`. GraphQL reads how much an operation answers off its contract, so a page or a list stated by hand is one.
- e0666d0: Two fronds answering one address refuse the boot (`frond-key-taken`) even on different surfaces, where REST served each other's operations under both names and GraphQL failed. A call or a GraphQL request names its surface whole: `/_fougere/call/public.v2` reached `public`. Another process calling an address a surface has not is told every address that surface answers.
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
- 6743c50: A GraphQL enum is named after the type of the entity whose field it is — `BlogAuthorStatus` — and the input that writes the field shares it. Two types that would take one name — an entity `AuthorStatus` beside that field, or an operation `status` answering a type of its own — refuse the boot, naming both: the schema is built at boot, through a protocol's new `built(app)`, and kept for the requests. An input took `SchemaStatus`, and two fronds declaring one entity name with different values fell back to `String`. `registerInput` takes an `owner`, the type whose enums it shares.
- 999fe55: A list over GraphQL answers what the same list over REST answers: `limit`, `offset`, `page`, `after`, `orderBy` and `order` reach the operation, where `posts(limit: 1)` answered every row, and a bad option is refused the same way. `total` is counted when `count: true` asks for it, as `?count=true` does, in the same call. The option names and shapes are core's `LIST_OPTION_SHAPES`.
- 0275bea: An app, or a surface, that serves no command answers over GraphQL, where every request heard `Type Mutation must define one or more fields.`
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
  - @fougere/http@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/core@0.31.0-alpha.1
- @fougere/http@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/http@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/core@0.30.0-alpha.7
- @fougere/http@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/http@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/core@0.30.0-alpha.5
- @fougere/http@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/core@0.30.0-alpha.4
- @fougere/http@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/http@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Minor Changes

- 7c8e2c3: The root field of a `list` takes the plural a table and a REST route already use: `Person` answers `people` where it answered `persons`, and `Day` answers `days` where it answered `daies`. A client querying those names changes with it, or the frond names the field in `operations:`.

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/http@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/core@0.30.0-alpha.1
- @fougere/http@0.30.0-alpha.1
- @fougere/schema@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 73e04cd: A field holding `json(Entity)` is a GraphQL type on both sides, at any depth, where it was a `String` on its own. Selecting one now needs subfields, and an input takes an object. A `writeOnly` field stays out of the output type. A bare `json()` remains a `String`.
- 73e04cd: Every operation has its GraphQL field, whatever it answers. A `string` or a `number` answer has its scalar, `void` a nullable `Boolean`, and an object no schema states is a `String` holding its JSON. Such an op used to be left out in silence, or typed as its handler's entity, which it did not answer.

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
  - @fougere/http@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/http@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/core@0.29.0-alpha.2
- @fougere/http@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.

### Minor Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.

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
- Updated dependencies [49cbfde]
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
  - @fougere/http@0.28.0-alpha.1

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

- Updated dependencies [26f7987]
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/schema@0.9.0-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/schema@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/schema@0.8.2-alpha.0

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
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1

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

- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
  - @fougere/http@0.5.0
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
  - @fougere/http@0.5.0-alpha.1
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
  - @fougere/http@0.2.0-alpha.2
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
  - @fougere/http@0.2.0-alpha.1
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
  - @fougere/http@0.2.0-alpha.0
  - @fougere/schema@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/http@0.1.0-alpha.0
  - @fougere/schema@0.1.0-alpha.0
