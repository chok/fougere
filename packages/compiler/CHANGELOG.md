# @fougere/compiler

## 0.41.0

### Minor Changes

- cf37b3c: `Fact<T>` is `Event<T>`: what `Emit<T>` announces is read under the word everybody uses. Replace `Fact` by `Event` in the imports and in the signatures; a file that also imports an entity named `Event` renames one of the two at the import.

  The word moves everywhere it was written: `facts` on the identity card is `events`, a binding is `{ kind: 'event', eventName }`, the refusal is `event-contract-ambiguous`. A card is written in format `1.0`, so a process of an earlier version and one of this version refuse each other: deploy them together, and run `fougere sync` again.

  What `app.observe` hands over is a `DispatchTransition` or a `DoorTransition`, where it was a `DispatchEvent` or a `DoorEvent`.

### Patch Changes

- 87b0d87: The class that stands in front of a port is called a wrapper, where it was called a link: port, realization, wrapper. Nothing changes in the code that writes one, `implements Partial<Payment>` and an `inner`.

  Two refusals change their code: `link-unreached` is `wrapper-unreached`, and `door-link-unknown-op` is `door-wrapper-unknown-op`.

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/container@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/container@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- 920b1ce: `invoke` takes a facade, like `useQuery`: `invoke(post, 'list')`, whose operations, input and answer are checked. A date it answers is a `Date`, where it was a text under a type that said otherwise. `getSession<User>()` types who is signed in.

  An app that asks for `Collect<AuthUser>`, the user Fougere brings, starts: a class a package exports under another name is imported by that name.

  A list is filtered by a yes or no from the terminal, `product list --open`. The terminal takes a space for the colon, runs from any directory, refuses a command it does not have, and says what each flag holds, `--cents=<number>`. A refusal is said in its own words. The five operations of `Crud` say what they do, in the terminal, in OpenAPI and in GraphQL.

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/container@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/container@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/container@0.37.0
  - @fougere/schema@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/schema@0.36.0
  - @fougere/container@0.36.0

## 0.35.2

### Patch Changes

- 9f2bcf9: **Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/container@0.35.2
  - @fougere/schema@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/container@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Patch Changes

- 3090439: - Two classes of one name no longer share what they refuse: `PostHandler` in two fronds, or on two surfaces of one, each promise their own errors on the card and in the OpenAPI document. A refusal is found by the method that makes it, where it was found by `PostHandler.publish`.
  - The scan reads a project through one TypeScript program per `tsconfig.json`, where it built two. Measured over seven interleaved runs: 366 ms to 205 ms on `demos/nuxt-blog`, 694 ms to 645 ms on the site.
- bf88f0c: - Two projects scanned at once in one process no longer mix what they found: the `vocabulary/` of one was given to the other.
  - A view a handler is built on keeps its own name, `PostPublic`, in the generated `fronds.ts`, where it was cut again from its entity as a view with none.
  - Importing `@fougere/compiler` loads TypeScript when a function of it is called. What it exports is unchanged.
- 93200b3: An operation may take its input apart where it receives it, `async create({ title }: { title: string })`: `fougere build` wrote a file that did not compile.
- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0
  - @fougere/container@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/container@0.34.0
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

- dd75015: `Pipe<T>` and `pipes:` are gone. A fact is transformed before it is announced, with a service of the frond or a facade of another: `await this.published({ …, author: await this.privacy.hash(author) })`. A handler still taking a `Pipe<T>` is refused at boot.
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

- a611dc2: The `fronds.generated.ts` written from a scan imports `ErrorCode` only when an operation refuses something, so a project with `noUnusedLocals` compiles. A malformed `FOUGERE_GRANT` is named, where it failed on a JSON error.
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
  - @fougere/container@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/container@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- 0550658: What a class is built on is written as values, `extends: [Collect, User]` for `class CurrentUser extends Collect<User>`. In a `fronds.ts` written by hand it replaces `collects:`, `presents:`, `view:` and the text `extends: 'Repository<Post>'`. The type a constructor asks for is the key it is given under: `RankedStorage<Card>` used to be read as `Storage<Card>` and now refuses the boot unless something provides it. `Repository<PostCard>`, a view, is answered by the rows of `Post` wherever `PostCard` is declared, where it had to sit in the handler's own file.

  What a collector refuses is written by method, `errors: { missing: [ErrorCode.UNAUTHORIZED], collect: [ErrorCode.FORBIDDEN] }`, in place of `refuses:` and `collecting:`.

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- fde298a: What a constructor asks for names its entities as classes: `deps: [['Repository', Post], ['Facade', 'PostHandler'], 'Clock']` in a `fronds.ts`. A generic service asked for a view, `Recent<PostCard>`, is handed the repository of `Post`, where it refused the boot. A text, `'Repository<Post>'`, still reads; a view needs its class.
- aea7c71: What stands around a REST request is a link in front of `Rest`, the port REST's door declares
  (`ProtocolType.port`): `implements Partial<Rest>` around every route of a frond, `extends Rest<PostHandler>`
  with `super(inner)` around one handler's, one method per op. A refusal at a door is an answer, so a link
  outside it still decorates it. A port with a subject is keyed as written — `Rest<PostHandler>` — which no
  class name can take, and the scan reads it on every side. `DoorMiddleware`, `RestMiddleware()`, the
  `middlewares/` directory and the `middlewares:` order are gone.
- 0550658: A generic class of `services/` is built once per type it is asked for: `class Cache<T> { constructor(repository: Repository<T>) {} }` answers `Cache<Post>` with the repository of `Post` and `Cache<User>` with the one of `User`. It used to refuse the boot. In a `fronds.ts` written by hand, say the parameters TypeScript erases: `{ ctor: Cache, generics: ['T'], deps: ['Repository<T>'] }`.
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
- a56d959: A handler serves its public methods, inherited ones included. To serve the five operations of an entity's rows, extend `Crud<Post>`, an ordinary class of `@fougere/core`; a handler extending `Repository<Post>` now serves every gesture of the rows, and the boot refuses those no request can carry — ask for the repository instead, `constructor(private posts: Repository<Post>)`. `Primary<Post>`, `Create<Post>` and `Update<Post>` (`@fougere/schema`) say what designates a row, what creates one and what changes one; `id: Primary<Post>` designates a post, and a plain `id: string` no longer does in `PostHandler`. A `fronds.ts` written by hand states such a handler with `crud(PostHandler, Post)`, where it wrote `{ ctor: PostHandler, repository: Post }`.
- 10df4b0: Every container key with a subject is spelled as the type is written: `Repository<Post>`, `Storage<Post>`, `Facade<PostHandler>`, `Emit<PostPublished>`, `Emit<CanBook, Verdict>`, `Together<[Account, Ledger]>`, `Collect<User>`, `Present<Post>`. They used to be `PostRepository`, `PostStorage`, `postHandler`, `postPublishedEmit`, `canBookAwait`, `Account+LedgerTogether`, `UserCollector` and `PostPresenter`. A `fronds.ts` written by hand renames its `deps:` the same way. A class named `PostStorage` can no longer take a storage's key, so the `storage-key-is-provider` refusal is gone. A listener in a refusal is named by its address, `index.reindex`.
- 9d69fcd: A link may stand in front of a port without being one: `implements Partial<Payment>` with
  `constructor(private inner: Payment)` writes only what it changes, and every method it leaves out is
  the inner's, forwarded as it is built. The scan reads the clause TypeScript erases, the statement
  carries it as `implements`, and a `frond()` written by hand states it. Without the clause a class
  asking for a port is an ordinary service: a link is declared, never guessed. A class implementing a
  port without asking for it is still warned, `Partial<X>` included, naming the inner to take.
- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- cf0fe1e: An adapter states in its `package.json` (`sideEffects`) the entry an app imports for its effect and
  the file that registers, so a bundler keeps `import '@fougere/adapter-sql'`. `@fougere/nuxt` no longer
  reads the config with TypeScript to keep it, and `packagesImportedBy` is gone. A third party's adapter
  states its own `sideEffects`.
- 0361660: Every parameter is judged by its type. `string` let an object through, `null` too; a call from another frond was not checked at all for a plain `number` or `boolean`; `sort: 'date' | 'title'` took any word, and `tags: string[]` a single text. All the refusals of a call come together. A binding written by hand states `shape: { type: 'number' }` in place of `coerce: 'number'`, and a choice of words is `oneOf('date', 'title')`. OpenAPI publishes the rules of a parameter, and a key repeated in a query is a list.
- 5865037: A parameter typed by an entity field (`age: Sample['age']`) is checked against that field's rules at the door — format, bounds, integer — the way a body is checked.
- b754a83: In the handler named after an entity, a parameter carrying the name of its primary points at one row, whatever its type says: `PostHandler.publish(id: string)` answers `/posts/:id/publish`, like `id: Post['id']`. It used to answer `/posts/publish/:id`. An `id` that is not the post's takes another name, `authorId`.
- a281929: `Repository` and `Mirror` take their rows in their constructor, so `new PostRepository(storage)` works in a unit test. A subclass with no constructor changes nothing; one with its own asks for its storage and hands it over: `constructor(storage: Storage<Post>, private clock: Clock) { super(storage); }`. A `fronds.ts` written by hand states `deps: ['Storage<Post>']` where it wrote `repository: Post`, and `extends: 'Repository<Account, Ledger>'` beside it when the constructor asks for several storages. A refusal about a repository names its file again.
- 50e1b8d: A written statement names each file from the root of the project, not from the disk that scanned it, so a build carries no path of the machine that ran it. A `ScanResult` states its `root`.
- 1f7d49b: A value and its type share one name. `RepositoryOf<Post>` is now `Repository<Post>` — the class
  you extend is `Repository(Post)`, the type you ask for is `Repository<Post>`. `pageOf(rows)` is now
  `Page.of(rows)`, so a handler imports `Page` alone. `AggregateOf` is no longer exported: nothing
  outside core named it, and the aggregate's shape is `Aggregate<E>`.
- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

- 6516404: What an entity keeps from its callers stays kept wherever it is.

  - An answer holding an entity, `Promise<{ user: User }>`, sent its `writeOnly` fields. The scan reads the type of an answer as it reads that of an input, so the card, OpenAPI and the mask say what goes out, and a `Date` in it arrives as a `Date`. One it cannot read that holds an entity with a field to keep refuses the boot (`answer-unmasked`): answer a plain object type, or declare `output`.
  - A caller could find a `writeOnly` field out by filtering or sorting on it. A field an operation does not answer can no longer be asked about (`Unknown field`). Code may still.
  - A `readOnly` field inside `json(Line)` was taken from a caller. It is refused, `line.price: Read-only`.

  **Breaking.** An operation whose type says `{ id: string }` answers `id` alone, where a longer row went out whole.

- 2d67956: An operation answering an entity beside another type (`Promise<Account | Receipt>`, `Promise<Account | string>`) refuses the boot with `output-contract-ambiguous`. It had no view, so it left whole, a `writeOnly` field included. `Promise<Account | null>` is unchanged, and `operations:` in `frond.config.ts` may state the output.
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

- bb84f1d: The auth is a frond, and a call's state is declared.

  `auth: betterAuth({ … })` becomes `fronds: { auth: betterAuth({ … }) }`: the entry holds the
  frond, which carries its extension, so `only:` leaves the engine out of a process that does not
  serve it. An extension declares what a call's `state` may hold (`Extension.state`); the state is
  judged where it entered, a receiver marks a call `crossed`, and `Collector(User)` hands on a
  `User` rebuilt from what crossed. A date inside `json(Entity)` or `list()` is now read back as a
  `Date`.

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

- 5f1c3ca: A collector extends `Collect<User>` and a presenter `Present<Post>`, generic bases like `Repository<Post>`:
  `Collector(User)` and `Presenter(Post)`, called as functions, are gone with the views argument. The scan
  reads the erased argument, the statement writes it as a value, and a `frond()` written by hand states it —
  `{ ctor: CurrentUserCollector, collects: User }`, `{ ctor: PostPresenter, presents: Post }` — refused at
  boot when missing. What `collect()` refuses is read like `missing()`, and joins every op the collector serves.
- 4113cb3: `createApp` takes `fronds:` and nothing else — `scan:` is gone, and `emitScan` with it: every app boots
  from a statement. `writeStatement(root)` and `writtenStatement(root, { only })` (`@fougere/compiler`)
  write it from the sources and read it back; `statementIn(file, only)` (`@fougere/core/node`) reads one
  with no compiler. An operation contract the scan could not decide refuses to be written. A statement
  names an entity whose name is not its class's — `{ entity: Guest, name: 'guest' }`.
- 59f4fff: Every host boots from a statement: the `fronds.ts` a project wrote, or the one the scan writes for
  it at `.fougere/fronds.generated.ts` (`statementOf(root)`, `@fougere/defaults`). `boot()`,
  `bootApp()`, `testApp()` and the web hosts no longer hand `createApp` a scan. The statement is the
  project's, whole — `only:` filters it — and it carries `files:`, the file each value is declared
  in, so a boot refusal still names one. Measured on `demos/ports-swap`: about 20 ms more per boot
  that scans, the price of writing the file and importing it.
- 7459228: `fougere build` writes `.fougere/fronds.generated.ts` — the statement, imports and `frond()` calls —
  instead of `.fougere/scan.generated.ts`. A Worker boots from `createApp({ fronds, vocabulary })`;
  `emitStatement(scan, { outFile })` writes its imports relative to the file, so Node and esbuild
  follow them with no alias.
- cc5048d: `@fronds/<name>` resolves by the `paths` of `@fougere/core/tsconfig` — `fronds/<name>`, then
  `.fougere/remotes/<name>` — on every host, so a frond created while a dev server runs answers at its first
  import, with no install. A frond named apart from its directory is a `paths` entry of
  `fronds/tsconfig.json`: `fougere.frond` in a `package.json` is no longer read. `fougere sync` writes no
  `package.json`. `fougereTest()` returns a promise, and resolves `@fronds/<name>` in a test.
- 89f9c87: A Nuxt app that writes its `fronds.ts` builds without `@fougere/compiler`: it is an optional peer of
  `@fougere/nuxt` and `@fougere/app`, imported only to scan a project that wrote none, and kept out of
  the server bundle. `frondAliases`, `emitFacade`, `emitNames`, `facadeModule` and `codesOf` move to
  `@fougere/core/node` — they read descriptors, not sources, so a stated app writes its page types too.
- c5c3105: `writeDerived(root)` writes the statement, the facade and the names from one scan, each file renamed into place. Vite and Next call it rather than each holding a copy.
- 2d67956: `Fact<A | B>` and `Pipe<A | B>` refuse the boot with `fact-contract-ambiguous`. A binding names one fact, so such a parameter listened to a name nothing could announce, and was never called.
- ce47dae: OpenAPI publishes the answer of an operation no entity describes, a text or a number at `200`, where it said `204`. REST answers `204` for a method that answers nothing (`void`), where it sent `200` and `null`; a method answering `null` still sends it. An input may be an `interface`, what it extends and its type parameters included; a type that holds itself is not checked, and the scan says so.
- cc5048d: `fougere serve` starts what `fougere build` wrote in `.fougere/build/`, with Node alone — no loader, no
  TypeScript — and refuses without a build. `fougere dev` is what `serve --watch` was, and watches the
  fronds again: since boots read a statement, `--watch` watched nothing. `bootApp(root, { built })` boots a
  compiled project. Needs Node 22.15, or Bun.
- 6b84cec: `collectors/`, `presenters/` and `repositories/` are no longer convention directories: every class a frond injects sits in `services/`, and what it extends says what it is — `Collect<User>`, `Present<Post>`, `Repository<Post>`. Move the files there; a class left in one of the three is not scanned, and `fougere check` names the directory. `conventions: { dirs }` loses the three keys, and `providerDirsOf` is gone.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- b3212a4: The conventional boot moved from `@fougere/compiler` to `@fougere/defaults`, and it scans only when
  the project writes no `fronds.ts`.

  `import { boot } from '@fougere/defaults'` replaces `'@fougere/compiler'`. `@fougere/compiler` is
  now an optional peer of `@fougere/defaults`: a project that scans installs it, a project that writes
  its fronds by hand never loads it — nor TypeScript. `statementFileIn` (`@fougere/core/node`) is the
  one place that knows the file names a statement takes.

- ecc0021: The REST route of an operation is read off its contract. `update` answers `PATCH` (a `PUT` there answers `405`), an op taking `Partial<Post>` or only fields of the row it points at is a `PATCH` with those fields in the body, one taking a whole `Post` a `PUT`, and anything else a `POST`. A URL is three parts, each said by its owner: `protocols: { rest: { prefix } }` in `fougere.config.ts`, the frond's name (or `protocols: { rest: { path } }` in its `frond.config.ts`), then the op. A server calling `generateRoutes` now answers `/api/<frond>/posts`, like the web hosts.

  Breaking: `operations:` in `frond.config.ts` is keyed `'<address>.<op>'` — `{ 'cart.total': { kind: 'query' } }`; a bare name is refused with the keys it could have been. `generateRoutes` loses its `prefix` and `overrides` options and `rest()` its mount path: the prefix comes from `fougere.config.ts`, which may name an op's route only for a frond with no sources in the project.

  `Verbs.register('total', 'query')` in a frond's `vocabulary/` teaches a verb once, and the refusal of an op whose kind nothing tells gives the three lines that would settle it. A written scan or statement keeps `operations:` and `pipes:`, and a view derived from an entity as its cut.

- da26057: The scan is a package, and core states what it takes to fill a descriptor.

  Reading a project's source is the one thing core did that needs a filesystem and a
  TypeScript program, and it was the only reason `@typescript/typescript6` — 24 MB — was a
  dependency of every install. The bundles never carried it: the loaders were already lazy,
  so what moves is what an install downloads, not what a Worker runs.

  `scanProject`, `emitScan`, `emitStatement`, `frondAliases`, `boot` and the two AST readers
  now come from `@fougere/compiler`. `@fougere/core/node` keeps what needs a disk without a
  compiler: the config loader, the module loader, the deployment keys.

  The extraction forced a contract out of hiding. Fifteen symbols the scan reached for inside
  core leave by `@fougere/core/descriptor`, a fourth entry that says what it takes to PRODUCE
  a descriptor where the main one says what an app RUNS. `conventions` came back to core — it
  names directories and reads nothing.

- 67a8f84: `.fougere/fronds.generated.ts` states a signature the way you would by hand: `publish: { params: { id: Primary(Post), author: User }, output: Post }`. The compiler copies each type and leaves its meaning to core.

  A type from another frond is read like any other, an alias of a port asks for the port (`type Log = Emit<LogLine>`), a parameter with a default needs no annotation (`limit = 10`), a branded primitive (`Cents`) is read as the primitive, and `Pick<Post, …>` and `Omit<Post, …>` are the entity cut to those fields, where `Omit` used to take the whole entity. On a surface serving a view, `Update<AuthorPublic>` takes the fields of the view: an update used to accept a field the view hides.

  In a `fronds.ts` written by hand, a parameter that is an entity is the body without `input:` saying so, and a type no value stands for is written `{ raw: 'Map<string, number>' }`.

- 7316e2f: The statement the scan writes brings a frond back whole: its middlewares in their order, its
  extensions and its seeds by import, its `frond.config.ts` by import, and the type of each computed
  field.

  `frond()` takes `config:` — the frond's `frond.config.ts` — and reads it the way the scan does
  (`FrondConfigReading`, `@fougere/core/descriptor`), and a presenter's `fieldMeta`. Under Nuxt a
  frond booted from a statement ran none of its middlewares.

- 87a261d: What stands around a frond's calls is a link in front of `Dispatcher`: `class Wrote implements
Partial<Dispatcher>`, asking for `inner: Dispatcher`, in `services/`, handed each call as its `Call`.
  Two are ordered by `ports: { Dispatcher: [...] }` in `frond.config.ts`, outside in. `Middleware`, the
  `middlewares:` order and `middleware-not-extended` are gone.

### Patch Changes

- 10ba4e0: A Nuxt build counts a relative source path from the directory its server starts in — a build runs
  elsewhere, and an image refused on `mkdir '/repo/site/.data'` while its volume sat at `/app/.data`;
  `nuxt dev` keeps the project's root. `RUNTIME_PACKAGES` moves to `@fougere/core/node`, so
  `next.config` no longer loads the compiler at `next start`. The statement writes error codes as
  `ErrorCode` members, so a host that type-checks it — Next does — accepts it.
- 863d883: A Nuxt server build keeps every package `fougere.config.ts` imports or names in `fronds:`, whoever published it. It used to keep `@fougere/*` by name, so a third party's adapter imported for its effect was dropped from the build.
- fde298a: `implements Partial<Facade<PostHandler>>` with an `inner` stands around the calls its frond makes to that handler, method by method. The scan dropped it without a word, so it only ran from a `fronds.ts` written by hand. A link in front of something nothing answers refuses the boot (`link-unreached`).
- 5f1c3ca: `Mirror<BookCard>` is a `Repository<BookCard>` that fills itself: write `pull`, call `refresh(since)`, and
  read the copy like any rows. `Mirror(BookCard)` called as a function is gone with `MirrorConstructor` and
  `MirrorOf`; its constructor takes its rows like any repository's.
  The scan reads the entity through a generic base in between, `Mirror<T> extends Repository<T>`.
- 0a5871a: Where a parameter gets its value is read once, off the type itself, where the boot used to write the type as text and recognize it again by its name. A contract written by hand as `{ signature }` with no `binding` is refused (`operation-unbound`): state `params` instead, `{ params: { user: User } }`. A computed field states its own the same way, `fieldMeta: [{ name: 'mine', params: { reader: Reader } }]`. A parameter that is a list of entities is refused at boot, where it was served without being judged.
- 00b592c: What an operation refuses crosses a port: a call to the base's method reaches what each override
  refuses — a realization, and a link's guard before it hands over to `inner`. The walk stopped at the
  abstract method, so an op reaching its PSP through `Payment` promised none of its refusals, on the
  card and in OpenAPI alike.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- 08c7bc1: A value is read through `Env<Meili>`, the port a link stands in front of to change what a source gave:
  `class MeiliFromVault implements Partial<Env<Meili>>`, asking for `inner: Env<Meili>`, touches Meili
  alone. It is read once, at boot, and judged like what the source holds.
- a281929: `Create<User>` is always what the request sends: in a frond with a `Collect<User>`, `create(input: Create<User>)` — a `Crud<User>` included — was handed the caller instead of the body. A `frond.config.ts` importing a class of the project, as `operations: { 'post.list': { handler: OtherHandler } }` asks for, loads outside a test.
- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- 4e18215: Refusals name a frond in quotes, and the path to write in as the project spells it: `createApp` takes the `conventions` of `fougere.config.ts`, so `Add a class named Mailer in fronds/shop/services/` follows a renamed directory.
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
  - @fougere/container@0.32.0

## 0.31.0-alpha.1

### Minor Changes

- b754a83: In the handler named after an entity, a parameter carrying the name of its primary points at one row, whatever its type says: `PostHandler.publish(id: string)` answers `/posts/:id/publish`, like `id: Post['id']`. It used to answer `/posts/publish/:id`. An `id` that is not the post's takes another name, `authorId`.

### Patch Changes

- @fougere/container@0.31.0-alpha.1
- @fougere/core@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

## 0.30.0-alpha.4

## 0.30.0-alpha.3

## 0.30.0-alpha.2

## 0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 50e1b8d: A written statement names each file from the root of the project, not from the disk that scanned it, so a build carries no path of the machine that ran it. A `ScanResult` states its `root`.
- 2d67956: An operation answering an entity beside another type (`Promise<Account | Receipt>`, `Promise<Account | string>`) refuses the boot with `output-contract-ambiguous`. It had no view, so it left whole, a `writeOnly` field included. `Promise<Account | null>` is unchanged, and `operations:` in `frond.config.ts` may state the output.
- c5c3105: `writeDerived(root)` writes the statement, the facade and the names from one scan, each file renamed into place. Vite and Next call it rather than each holding a copy.
- 2d67956: `Fact<A | B>` and `Pipe<A | B>` refuse the boot with `fact-contract-ambiguous`. A binding names one fact, so such a parameter listened to a name nothing could announce, and was never called.

## 0.29.0-alpha.3

## 0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Released with every other package, so a project scaffolded at this version finds all of them.

## 0.28.0-alpha.2

### Minor Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- aea7c71: What stands around a REST request is a link in front of `Rest`, the port REST's door declares
  (`ProtocolType.port`): `implements Partial<Rest>` around every route of a frond, `extends Rest<PostHandler>`
  with `super(inner)` around one handler's, one method per op. A refusal at a door is an answer, so a link
  outside it still decorates it. A port with a subject is keyed as written — `Rest<PostHandler>` — which no
  class name can take, and the scan reads it on every side. `DoorMiddleware`, `RestMiddleware()`, the
  `middlewares/` directory and the `middlewares:` order are gone.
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
- 10df4b0: Every container key with a subject is spelled as the type is written: `Repository<Post>`, `Storage<Post>`, `Facade<PostHandler>`, `Emit<PostPublished>`, `Emit<CanBook, Verdict>`, `Together<[Account, Ledger]>`, `Collect<User>`, `Present<Post>`. They used to be `PostRepository`, `PostStorage`, `postHandler`, `postPublishedEmit`, `canBookAwait`, `Account+LedgerTogether`, `UserCollector` and `PostPresenter`. A `fronds.ts` written by hand renames its `deps:` the same way. A class named `PostStorage` can no longer take a storage's key, so the `storage-key-is-provider` refusal is gone. A listener in a refusal is named by its address, `index.reindex`.
- 9d69fcd: A link may stand in front of a port without being one: `implements Partial<Payment>` with
  `constructor(private inner: Payment)` writes only what it changes, and every method it leaves out is
  the inner's, forwarded as it is built. The scan reads the clause TypeScript erases, the statement
  carries it as `implements`, and a `frond()` written by hand states it. Without the clause a class
  asking for a port is an ordinary service: a link is declared, never guessed. A class implementing a
  port without asking for it is still warned, `Partial<X>` included, naming the inner to take.
- 5f1c3ca: A collector extends `Collect<User>` and a presenter `Present<Post>`, generic bases like `Repository<Post>`:
  `Collector(User)` and `Presenter(Post)`, called as functions, are gone with the views argument. The scan
  reads the erased argument, the statement writes it as a value, and a `frond()` written by hand states it —
  `{ ctor: CurrentUserCollector, collects: User }`, `{ ctor: PostPresenter, presents: Post }` — refused at
  boot when missing. What `collect()` refuses is read like `missing()`, and joins every op the collector serves.
- 6b84cec: `collectors/`, `presenters/` and `repositories/` are no longer convention directories: every class a frond injects sits in `services/`, and what it extends says what it is — `Collect<User>`, `Present<Post>`, `Repository<Post>`. Move the files there; a class left in one of the three is not scanned, and `fougere check` names the directory. `conventions: { dirs }` loses the three keys, and `providerDirsOf` is gone.
- 87a261d: What stands around a frond's calls is a link in front of `Dispatcher`: `class Wrote implements
Partial<Dispatcher>`, asking for `inner: Dispatcher`, in `services/`, handed each call as its `Call`.
  Two are ordered by `ports: { Dispatcher: [...] }` in `frond.config.ts`, outside in. `Middleware`, the
  `middlewares:` order and `middleware-not-extended` are gone.

### Patch Changes

- 5f1c3ca: `Mirror<BookCard>` is a `Repository<BookCard>` that fills itself: write `pull`, call `refresh(since)`, and
  read the copy like any rows. `Mirror(BookCard)` called as a function is gone with `MirrorConstructor` and
  `MirrorOf`, and so is the `Storage<T>` its constructor took — it is seated on its rows like any repository.
  The scan reads the entity through a generic base in between, `Mirror<T> extends Repository<T>`.
- 00b592c: What an operation refuses crosses a port: a call to the base's method reaches what each override
  refuses — a realization, and a link's guard before it hands over to `inner`. The walk stopped at the
  abstract method, so an op reaching its PSP through `Payment` promised none of its refusals, on the
  card and in OpenAPI alike.
- 08c7bc1: A value is read through `Env<Meili>`, the port a link stands in front of to change what a source gave:
  `class MeiliFromVault implements Partial<Env<Meili>>`, asking for `inner: Env<Meili>`, touches Meili
  alone. It is read once, at boot, and judged like what the source holds.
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

## 0.8.4-alpha.0

### Minor Changes

- The scan is a package, and core states what it takes to fill a descriptor.

  Reading a project's source is the one thing core did that needs a filesystem and a
  TypeScript program, and it was the only reason `@typescript/typescript6` — 24 MB — was a
  dependency of every install. The bundles never carried it: the loaders were already lazy,
  so what moves is what an install downloads, not what a Worker runs.

  `scanProject`, `emitScan`, `emitStatement`, `frondAliases`, `boot` and the two AST readers
  now come from `@fougere/compiler`. `@fougere/core/node` keeps what needs a disk without a
  compiler: the config loader, the module loader, the deployment keys.

  The extraction forced a contract out of hiding. Fifteen symbols the scan reached for inside
  core leave by `@fougere/core/descriptor`, a fourth entry that says what it takes to PRODUCE
  a descriptor where the main one says what an app RUNS. `conventions` came back to core — it
  names directories and reads nothing.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/core@0.9.0-alpha.1
