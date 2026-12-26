# @fougere/core

## 0.41.0

### Minor Changes

- cf37b3c: `Fact<T>` is `Event<T>`: what `Emit<T>` announces is read under the word everybody uses. Replace `Fact` by `Event` in the imports and in the signatures; a file that also imports an entity named `Event` renames one of the two at the import.

  The word moves everywhere it was written: `facts` on the identity card is `events`, a binding is `{ kind: 'event', eventName }`, the refusal is `event-contract-ambiguous`. A card is written in format `1.0`, so a process of an earlier version and one of this version refuse each other: deploy them together, and run `fougere sync` again.

  What `app.observe` hands over is a `DispatchTransition` or a `DoorTransition`, where it was a `DispatchEvent` or a `DoorEvent`.

- 87b0d87: The class that stands in front of a port is called a wrapper, where it was called a link: port, realization, wrapper. Nothing changes in the code that writes one, `implements Partial<Payment>` and an `inner`.

  Two refusals change their code: `link-unreached` is `wrapper-unreached`, and `door-link-unknown-op` is `door-wrapper-unknown-op`.

### Patch Changes

- @fougere/container@0.41.0
- @fougere/error@0.41.0
- @fougere/graph@0.41.0
- @fougere/registry@0.41.0
- @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- ffa0bc2: `fougere check` names the driver a database needs and nobody installed, where it said "Nothing to report" of a project that could not start. It still opens nothing, and asks for no variable of the environment.
  - @fougere/container@0.40.0
  - @fougere/error@0.40.0
  - @fougere/graph@0.40.0
  - @fougere/registry@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Minor Changes

- 920b1ce: `invoke` takes a facade, like `useQuery`: `invoke(post, 'list')`, whose operations, input and answer are checked. A date it answers is a `Date`, where it was a text under a type that said otherwise. `getSession<User>()` types who is signed in.

  An app that asks for `Collect<AuthUser>`, the user Fougere brings, starts: a class a package exports under another name is imported by that name.

  A list is filtered by a yes or no from the terminal, `product list --open`. The terminal takes a space for the colon, runs from any directory, refuses a command it does not have, and says what each flag holds, `--cents=<number>`. A refusal is said in its own words. The five operations of `Crud` say what they do, in the terminal, in OpenAPI and in GraphQL.

- 2774920: Next 16: a production page that uses a form loads, and its form submits. The first failed on `canonicalRecord is not defined`, the second called `cX.create`, the name the build had given to `Post`. `next build` passes with a page that calls `invoke`, which runs for each visitor. A session nothing can read is refused as an outage, where the visitor was taken for nobody. Next 15 finds the fronds of the project in development.

  In development, Next, React, SvelteKit and every host on Vite serve what a changed file says and a frond written since, without a restart. A React app on Vite alone answers REST and GraphQL there.

  The terminal of `@fougere/oclif` updates a row (`product:update <id> --cents 950`), prints an operation that answers a text, takes a parameter named `user`, a list (`--tags a --tags b`), a `--no-` for what is on by default, a reference, and how a list is paged, sorted and filtered. `fougere call --help` shows these too. A choice is now a flag: `item:sort --by date`.

  `entityNamesIn` of `@fougere/vite` is gone: `new HostedProject(root).entityNames(conventions)` of `@fougere/app/project`. `nextConfigOf` of `@fougere/next/config` is gone too.

### Patch Changes

- a61cfb5: `file()` listed twice writes to both files, where the last one alone was written. Lines are in the order they were written, and an error in a line keeps its message, its stack and its cause, where it was `{}`.

  Two requests of one visitor that write at the same time both keep what they wrote in the session. Its cookie lasts as long as the session, 30 days when nothing says, where it went with the browser.

  A call kept for later that fails says so, and one process alone makes it. Two containers no longer drive the same release, both being process 1.

  `update(id, change)` runs on D1: the row is written if it is still what was read, and read again otherwise.
  - @fougere/container@0.39.0
  - @fougere/error@0.39.0
  - @fougere/graph@0.39.0
  - @fougere/registry@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Minor Changes

- 02a30fd: Signing in through Google, GitHub or any OpenID Connect provider works: it always came back on an error page. So does the list of one's sessions. better-auth is 1.7: a provider under `oidc` is started at `/auth/sign-in/social` and comes back on `/auth/callback/<name>`, so its address changes where it is registered.

  A forgotten password can be reset: extend `AuthMailer`, which says what to send, and hand the class to `betterAuth({ mailer })`.

  An empty `secret` stops the start (`auth-secret-missing`). A field of the user marked `readOnly` travels with whoever is signed in: every call of theirs was refused.

  One address is one account. `AuthUser.email` and the token of a session are unique, so `fougere migrate` creates an index, and names the rows to settle first when two share an address.

  A sign-up that breaks halfway leaves nothing behind. Whoever visits stays signed in: the cookie is extended with the session. Sessions that cannot be read answer `SERVICE_UNAVAILABLE`, where the visitor used to be nobody. Under Express, the app reads the cookie itself when no middleware said who calls.

- 06658c0: Under Nuxt, a sign-in served elsewhere than `/auth` and the page of an extension listed in `platform:` answer, in development and once built. `nuxt dev` starts again when `fougere.config.ts` changes or a frond is added. A page asks for the session only when somebody is signed in, and a server that closes releases its app (`releaseFougere`).

  A source that does not open refuses the boot (`source-unopened`), naming its entry. A Nuxt app used to start with no rows and say so on its console alone.

- 17346b8: `useQuery` under Nuxt keeps the rows of each search apart: two that began alike used to change each other, and a page could show the rows of the search made before it. It is read without `await` too. Its `error` is the `FougereError` the app wrote, with its `code` and `id`, and a row nobody finds makes the page a 404.

  A call is typed by its operation: a parameter of another name, a filter on a field the rows do not have, and a query that deletes or writes a row no longer compile. The codes of an operation now hold what its collectors refuse, `UNAUTHORIZED`, and `BAD_REQUEST` for a command.

  A form that edits a row opens on its date and on its reference, however many rows the target holds; `values` holds a date as the text of its control, no longer as a `Date`. A refusal shown under its field is no longer in `error` too, and a double click sends once.

  When somebody else is signed in, or nobody any more, `refresh()` of `useCurrentUser` reads again what is on screen. A query that is refused no longer keeps its rows, in React and Svelte as under Nuxt.

### Patch Changes

- @fougere/container@0.38.0
- @fougere/error@0.38.0
- @fougere/graph@0.38.0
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

- @fougere/container@0.37.0
- @fougere/error@0.37.0
- @fougere/graph@0.37.0
- @fougere/registry@0.37.0
- @fougere/schema@0.37.0

## 0.36.0

### Minor Changes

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

- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/schema@0.36.0
  - @fougere/container@0.36.0
  - @fougere/error@0.36.0
  - @fougere/graph@0.36.0
  - @fougere/registry@0.36.0

## 0.35.2

### Patch Changes

- 9f2bcf9: **Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
  - @fougere/container@0.35.2
  - @fougere/error@0.35.2
  - @fougere/graph@0.35.2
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
  - @fougere/container@0.35.1
  - @fougere/error@0.35.1
  - @fougere/graph@0.35.1
  - @fougere/registry@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

- 47fcbf1: An extension answering `targetLocks` writes `whileReferencing` and `whileDeleting`, which were `whileNamed` and `whileLeaving`: the first runs while a row is written that references the targets, the second while they are deleted. An app that only lists `lock()` changes nothing.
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
- a85bc9d: Two repairs found while `SqlStorage` was cut into its subjects:

  - A value repeated in a filter, `findAllBy({ label: ['a', 'a'] })` or `findAllByKeys('label', ['a', 'a'])`, no longer brings the rows where the field is empty.
  - On SQL Server, a transaction the engine ends in a deadlock answers `CONFLICT`, where the `ROLLBACK` sent after it failed and hid why. The row lock of `update(id, change)` is now tested on MySQL and SQL Server.

  `@fougere/core` exports the type `SelectOption`.

- 2e0175c: `NamedTerm.isRegistered()` is what `NamedTerm.answered()` was: whether this process has something under the name an entity writes. An app that only declares entities changes nothing.
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [2e0175c]
  - @fougere/schema@0.35.0
  - @fougere/container@0.35.0
  - @fougere/error@0.35.0
  - @fougere/graph@0.35.0
  - @fougere/registry@0.35.0

## 0.34.0

### Minor Changes

- b51d610: Three things a process now knows of another one:

  - A listener deployed while the announcer runs hears the facts within 30 seconds: the card of a process is read again past that age, where it was read once. A process running several fronds is asked once, and its listeners no longer receive a fact once per frond placed there.
  - A named surface answers when its frond is in another process, `/_fougere/call/admin` included, where it answered `NOT_FOUND`. The process serving it has to run this version.
  - A fact carrying a field its listener does not declare is heard without it, and a log says which one, where the whole fact was refused. A missing field and a wrong value are still refused.

### Patch Changes

- @fougere/container@0.34.0
- @fougere/error@0.34.0
- @fougere/graph@0.34.0
- @fougere/registry@0.34.0
- @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- f177e3e: An app that does not start always says why the same way: every reason found, each with a code, what it is about and where to look. An entry of `fougere.config.ts`, a missing driver, two GraphQL types of one name or a value nothing sets used to be a sentence of their own over a stack.

  - `BootError` replaces `BootRefusal`. `error.reasons` holds the reasons as data, and `error.message` reads `Fougere cannot start: 2 reasons.` where it read `Fougere boot refused: …`.
  - `refusalOf(diagnostics, what)` is `BootError.refuse(diagnostics)`.
  - `ProtocolType.built` answers `Reason[]` where it answered sentences.

- d92cc64: A failure has an id, the same in the log of every process it went through and in what the caller received: `#3fa9c1d2` in the logs, `id` on the error a page reads. It is written whole once, where it broke, and in one line without a stack elsewhere, where one bug behind another process used to print four stacks that nothing tied together.

  The id comes back with the error, so nothing is installed for it. `observability()` puts it on the span, as `fougere.failure`, and the panel's calls carry it. A refusal has none.

- f25f575: `servedSurfaces(frond, handler)` and `isScanned(frond)` are gone: a frond of `app.fronds` is a `Frond`, which answers `frond.surfacesOf(handler)` and `frond.isScanned()`. `Fronds.list(descriptors)` makes one from a descriptor. `presentedFields(frond, presenter)` is `new PresentedFields(frond, presenter).names`, and `basesOf(providers, isAnswered)` of `@fougere/core/descriptor` is `new PortCandidates(providers, isAnswered)`. `release(entity, key, releasing, visited, row)` is `new Release(releasing, entity, key, visited).run(row)`, and `releasing(rowHosts)` is no longer exported: ask for `Releasing` in a constructor. In `@fougere/core/node`, `contractOf(name, operation, collected)` is `new WrittenOperation(name, operation, collected).contract()`, and `bodiesOf(params, collected)` its `bodies()`.
- 4bcb80e: Replicas booting together plant a seed once. A row with no id gets one from its place in the file (`00000000-0001-7000-8000-…`), the same in every process, and the rows of a seed are written by one `createAll`: a class standing in front of `Storage` that only changes `create` no longer sees them. An entity whose rows name each other is still written row by row.
- 833e4ca: An error is a class, and what it extends says who may read it. An app names its own by extending a family, with nothing to register: `class SoldOutError extends ConflictError { override readonly code = 'SOLD_OUT'; }` answers 409 on REST, and its code is read by GraphQL, OpenAPI, a page, the traces and another process.

  - Two families are new: `PaymentRequiredError` (402) and `UnavailableForLegalReasonsError` (451).
  - `new FougereError({ code: 'CONFLICT', message })` is `new ConflictError(message)`: one class per family, `cause`, `details`, `address` and `operation` in the second argument.
  - `FougereError` itself is now for what a caller may not read: it answers `Internal error`, and the log holds it whole. `PublicError` is the readable one.
  - `ErrorCode` is a type and no longer an enum: `ErrorCode.CONFLICT` is `'CONFLICT'`.
  - `toHttpError` is gone: `statusOf` of `@fougere/http` gives the status, `toPublicError` the body.
  - The metric attribute `fougere.outcome` has a third value, `refused`. A refusal no longer counts as an `error`, so an alert on the error rate stops ringing for a missing article.
  - The card is format 2.1: a refusal is a code, or `{ code, family }` for one an app wrote.
  - `fougere sync` escapes the names a remote card gives before writing them into `facade.ts`. Run it again for a frond synced before this version: its `facade.ts` names the enum.

- 34d9bd6: Four rules core wrote in several places are written once: which gestures of a `Storage` write (`StorageWrite`), whether an answer is a row, a list or a page, what a source can do (`SourceRouting`), and how a container key is spelled.

  - `Key` replaces the key functions: `transactionKeyOf(…)` is `Key.transaction(…)`, `storageKeyOf(…)` is `Key.storage(…)`, and `new Key('Emit<PostPublished>')` reads one.
  - `PartialInvocation` is `Partial<InvocationContext>`, and `APPS` is no longer exported.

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
- fac750a: What makes a write naming a row and the deletion of that row wait for each other, when two sources hold them, is a package: `platform: [lock()]` of `@fougere/lock`. Every app with two sources had it, its `fougere_targets` table and its cost.

  Without it a reference across two sources is still checked before the write and a deletion still refused; the boot says that the two at the same instant are not (`reference-not-locked`). An app that had it and keeps it adds the line. One that does not may drop its `fougere_targets` table.

  An extension may bring locks of its own: `Extension.targetLocks`.

- aca6553: `logLevel` decides what the console prints, and nothing else: a destination receives every line, `debug` included. `fougere call`, which prints from `warn` up, used to take every `info` away from an audit. A destination that wants less reads `line.level`.

  A class standing in front of `Logger` stands in front of its children too: `child()` handed back a bare logger, so a masked token came out in clear from `logger.child('job')`.

- dd75015: `Pipe<T>` and `pipes:` are gone. A fact is transformed before it is announced, with a service of the frond or a facade of another: `await this.published({ …, author: await this.privacy.hash(author) })`. A handler still taking a `Pipe<T>` is refused at boot.
- 43499a6: A repository read inside `Transaction.run()` sees the rows as the transaction does, listed or not. On SQLite it waited forever for the one connection the transaction holds.

  A write by any other way than what `run()` hands is still refused. An app asking for a `Transaction` on a runtime with no async context, a Worker without `nodejs_compat` or a browser, is refused at boot: it was warned and its transactions ran one at a time.

  `Ambient` is `degraded` and `slot`: `enterFrame` and `beforeAnnounce` are gone.

- 6375950: What goes wrong is read the same way in the log, in the terminal and at the start of an app.

  - A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
  - `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
  - A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
  - What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
  - A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
  - `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.

- d83e11e: `Together<[Account, Ledger]>` is `Transaction<[Account, Ledger]>`, `togetherKeyOf` is `Key.transaction`, and the refusals named `together-*` are `transaction-*`. What it does has not moved: a real transaction where one source holds every entity it lists, and otherwise writes taken back by hand, which the boot says line by line.
- 2390750: Two ways a value left without anyone deciding it are closed.

  - An operation written by hand in `fronds.ts` with no `output`, answering an object, is refused while an entity of the app keeps a `writeOnly` field: nothing said whether that field was in there. State its `output`. A plain value, nothing at all, and the rows of the handler's own entity still go out.
  - `client({ … })` is refused when a class stands in front of `Storage` and writes no `client()`: a filter per customer was skipped. The class writes `client(entities)`, which is where it filters the query or lets it pass.

### Patch Changes

- de09317: Deleting a row asks the processes whose rows may name it, and no other. Every declared process was asked twice for every deletion, so one that was down refused the deletion of a row nothing in it could name.
- 65216b3: Deleting a row works when two fronds share the table that names it and only one of them declares the `ref()`: the rows naming it are reached through that frond's view. It used to refuse with `Unknown field` when the other frond was listed first.
- 71cba61: The boot knows none of the subjects an app stands on by name: relations, transactions, facts, collectors, presenters, values and state are modules it calls at each moment. Nothing changes for an app. A need no module keeps is refused at boot, naming who asks for it.
- 93fe6ba: Announcing a fact with `Emit<T>` no longer waits for a process that does not answer. Each announcement asked it again whether it listens, and waited up to the transport's timeout, ten seconds by default, before serving even the listeners of its own process. `Emit<T, A>` still waits, since it needs every answer.
- 0c633ef: `fougere graph` says which facts tie two fronds, and when one goes to another process: `blog  local  → mail (postPublished, to another process)`. Nothing states it: a frond announces with `Emit<T>`, another listens with `Fact<T>`.
- 310b2a8: What a middleware writes in `context.invocation` reaches the handler wherever it runs. It did when the frond answered in another process, and was ignored when it answered in this one.
- b23a505: A refusal about where a frond answers names `processes:`, the key that places it, instead of `fronds:`.
- a611dc2: The `fronds.generated.ts` written from a scan imports `ErrorCode` only when an operation refuses something, so a project with `noUnusedLocals` compiles. A malformed `FOUGERE_GRANT` is named, where it failed on a JSON error.
- 8631b6b: A Nuxt app whose `tsconfig.json` extends `.nuxt/tsconfig.json` starts after a clone: the module read that file before Nuxt had written it, and stopped on `File './.nuxt/tsconfig.json' not found`.
- Updated dependencies [d92cc64]
- Updated dependencies [833e4ca]
- Updated dependencies [d9cd601]
- Updated dependencies [6375950]
  - @fougere/error@0.33.0
  - @fougere/schema@0.33.0
  - @fougere/registry@0.33.0
  - @fougere/container@0.33.0
  - @fougere/graph@0.33.0

## 0.32.1

### Patch Changes

- c5f17eb: A process keeps nothing a caller invents. GraphQL builds the schema of each declared surface at boot, and `/graphql/<any other name>` is no request of its own, where each name built a schema and kept it for good; two types of one name refuse the boot on every surface. An operation asked of a frond in another process is no longer kept as a route, so an invented one takes no memory and is not listed among what the address serves. The ring of errors forgets a group it dropped, whose next error was never shown again; the metrics hold 2000 series and count the rest under `otel.metric.overflow`, as OpenTelemetry does; a read that leaves the page leaves no key behind. `schemaOf(app, surface)` throws on a surface no frond declares.
  - @fougere/container@0.32.1
  - @fougere/graph@0.32.1
  - @fougere/registry@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- 0550658: What a class is built on is written as values, `extends: [Collect, User]` for `class CurrentUser extends Collect<User>`. In a `fronds.ts` written by hand it replaces `collects:`, `presents:`, `view:` and the text `extends: 'Repository<Post>'`. The type a constructor asks for is the key it is given under: `RankedStorage<Card>` used to be read as `Storage<Card>` and now refuses the boot unless something provides it. `Repository<PostCard>`, a view, is answered by the rows of `Post` wherever `PostCard` is declared, where it had to sit in the handler's own file.

  What a collector refuses is written by method, `errors: { missing: [ErrorCode.UNAUTHORIZED], collect: [ErrorCode.FORBIDDEN] }`, in place of `refuses:` and `collecting:`.

- 4e18215: A collector in another frond no longer refuses the boot: the parameter is read from the request, and the boot warns, with both ways out. A binding declared in `frond.config.ts` silences it, and names only the parameters it changes — the others keep what Fougere derives.
- 1fb064c: A card says what each operation takes (`params`, card format `2.0`), and `fougere sync` writes it: `findById(id: string)` in place of `findById(invocation?: Invocation)`, which refused the call that works and accepted the one that fails. **Breaking.** A card of format `1` is refused, naming the address: upgrade both sides, then run `fougere sync` again in a project reading another repository. A frond written in another language states `params` on each operation. The card of an `update` no longer says a field is required, since a patch may leave any out.
- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- fde298a: What a constructor asks for names its entities as classes: `deps: [['Repository', Post], ['Facade', 'PostHandler'], 'Clock']` in a `fronds.ts`. A generic service asked for a view, `Recent<PostCard>`, is handed the repository of `Post`, where it refused the boot. A text, `'Repository<Post>'`, still reads; a view needs its class.
- 5ccd265: `contexts` left an effective operation and `fougere explain --json`: a parameter already says it is given the `InvocationContext`. GraphQL builds its arguments from the binding alone, so `registerOperations` called by hand needs one — `contractOf` writes it.
- aea7c71: What stands around a REST request is a link in front of `Rest`, the port REST's door declares
  (`ProtocolType.port`): `implements Partial<Rest>` around every route of a frond, `extends Rest<PostHandler>`
  with `super(inner)` around one handler's, one method per op. A refusal at a door is an answer, so a link
  outside it still decorates it. A port with a subject is keyed as written — `Rest<PostHandler>` — which no
  class name can take, and the scan reads it on every side. `DoorMiddleware`, `RestMiddleware()`, the
  `middlewares/` directory and the `middlewares:` order are gone.
- 5865037: **Breaking.** Code that calls another frond's facade passes the handler's own arguments and gets its typed answer back, with no cast: `await this.articles.onHand()`. Nothing is collected or presented for such a call, since the caller already holds the values. A signed call now also carries its arguments, so a call replayed with other arguments is refused. A page cannot send arguments: it goes through the collectors like any request.
- 0afe4a9: Inside `Together.run()`, only what the frame can take back runs: a write through what `run()` hands. A write through any other rows — a service's repository, a mirror's pages, an entity the frame does not list — is refused at the call, and so is a call to another frond. A service writing through `Repository<Post>` used to keep its write after the block threw, and on SQLite to hang the call. A deletion cascading onto a listed entity is taken back with the rest.

  **Breaking.** A `Together` lists entities only: `Together<[Item], [LineRepository]>` refuses the boot (`together-lists-a-class`), and `run()` hands one list. A service whose writes must stand or fall as one opens its own `Together`.

- 54239a8: What `frond()` takes derives from what the scan produces: the five entries share `Subject`
  (`ctor`, `deps`, `filePath`), and `DeclaredSubject`, `DeclaredHandler` and `Declared` pick
  from them. `pipes`, `surfaces` and `reads` are `FrondConfig`'s, read by the descriptor and the
  declaration alike.

  `FrondConfig.bindings` is gone: nothing read it, and `ports:` is what binds an
  implementation.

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
- 5b1ad11: `Dispatcher<PostHandler>` stands around that handler's calls alone, inside the frond's `Dispatcher`:
  `class PostAudit implements Partial<Dispatcher<PostHandler>>`, asking for `inner: Dispatcher<PostHandler>`.
- 5f1c3ca: A handler is a container key in its own frond: a class beside it asking for `PostHandler` is handed the
  instance its facade calls. Asked for from another frond, the boot refuses (`handler-of-another-frond`),
  pointing at `Facade<PostHandler>` — the bare handler skips validation, middlewares and placement.
- a56d959: A handler serves its public methods, inherited ones included. To serve the five operations of an entity's rows, extend `Crud<Post>`, an ordinary class of `@fougere/core`; a handler extending `Repository<Post>` now serves every gesture of the rows, and the boot refuses those no request can carry — ask for the repository instead, `constructor(private posts: Repository<Post>)`. `Primary<Post>`, `Create<Post>` and `Update<Post>` (`@fougere/schema`) say what designates a row, what creates one and what changes one; `id: Primary<Post>` designates a post, and a plain `id: string` no longer does in `PostHandler`. A `fronds.ts` written by hand states such a handler with `crud(PostHandler, Post)`, where it wrote `{ ctor: PostHandler, repository: Post }`.
- 891a244: A key has one owner in a scope. `register` and `registerValue` refuse a name the scope already holds, where they used to replace it in silence; `replace` and `replaceValue` stand in place of what answers, here or in a parent, and refuse a name nothing holds. A child scope may still register a name its parent holds.

  Breaking: code that registered the same name twice in one scope now throws — call `replace` where standing in its place is the point.

  A boot whose check already refused a frond now names every frond that breaks a rule, not the first. Refusals that cited `--fronds` and `remotes:` name `only:` and `fronds: { <frond>: { remote } }`.

- 10df4b0: Every container key with a subject is spelled as the type is written: `Repository<Post>`, `Storage<Post>`, `Facade<PostHandler>`, `Emit<PostPublished>`, `Emit<CanBook, Verdict>`, `Together<[Account, Ledger]>`, `Collect<User>`, `Present<Post>`. They used to be `PostRepository`, `PostStorage`, `postHandler`, `postPublishedEmit`, `canBookAwait`, `Account+LedgerTogether`, `UserCollector` and `PostPresenter`. A `fronds.ts` written by hand renames its `deps:` the same way. A class named `PostStorage` can no longer take a storage's key, so the `storage-key-is-provider` refusal is gone. A listener in a refusal is named by its address, `index.reindex`.
- 9d69fcd: A link may stand in front of a port without being one: `implements Partial<Payment>` with
  `constructor(private inner: Payment)` writes only what it changes, and every method it leaves out is
  the inner's, forwarded as it is built. The scan reads the clause TypeScript erases, the statement
  carries it as `implements`, and a `frond()` written by hand states it. Without the clause a class
  asking for a port is an ordinary service: a link is declared, never guessed. A class implementing a
  port without asking for it is still warned, `Partial<X>` included, naming the inner to take.
- 4da370e: `new Logger(inner)` takes the logger it stands in front of and writes with its line, carry and operation,
  so `class Masking extends Logger { constructor(inner: Logger) { super(inner) } }` loses nothing it leaves
  out. A name still makes a fresh one — `new Logger('app')`.
- 5f1c3ca: `Mirror<BookCard>` is a `Repository<BookCard>` that fills itself: write `pull`, call `refresh(since)`, and
  read the copy like any rows. `Mirror(BookCard)` called as a function is gone with `MirrorConstructor` and
  `MirrorOf`; its constructor takes its rows like any repository's.
  The scan reads the entity through a generic base in between, `Mirror<T> extends Repository<T>`.
- da26057: A mirror resumes from the mark its caller kept, not from its own rows.

  `freshness()` read the newest `updated()` stamp, which says when WE wrote a row — a source
  compares `?since=` against its own clock and often never puts it on one. A pass that threw
  halfway still pushed the mark past its own gap, and the rows changed in between were never
  asked for again.

  `refresh(since?)` takes it. `freshness()`, `ageFieldOf()` and the refusal of a shape without
  an `updated()` field are gone with the reading that needed them, so a shape that dates
  nothing can be copied. `demos/mirror-catalog` keeps the mark in `PartnerCatalog` and moves
  it only after a pass returns.

- 4e7832e: What a handler writes is judged by the validator that judges what a caller sends (`InputValidator`, with `byServer: true`): `create`, `createAll`, `upsert` and `upsertAll` refuse a row missing a required field, naming it, and an `undefined` in `update` is no change. Memory and files used to keep the incomplete row, and to erase the field set to `undefined`, where a SQL engine refused the first and ignored the second. An `update` that changes nothing answers the row on SQL, where it was a syntax error. `Crud` holds its repository as `this.repository`, where it was `this.rows`.
- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
- b4d449d: Operations with `cardinality: 'page'` now omit `writeOnly` fields even when each row has its own `items` field. Other operations still filter the rows in an `items` array unless the output schema declares that field. Presenters and date conversion follow the same rule.

  **Breaking.** Core no longer exports the internal `asPage` helper.

- 0a5871a: Where a parameter gets its value is read once, off the type itself, where the boot used to write the type as text and recognize it again by its name. A contract written by hand as `{ signature }` with no `binding` is refused (`operation-unbound`): state `params` instead, `{ params: { user: User } }`. A computed field states its own the same way, `fieldMeta: [{ name: 'mine', params: { reader: Reader } }]`. A parameter that is a list of entities is refused at boot, where it was served without being judged.
- 0361660: Every parameter is judged by its type. `string` let an object through, `null` too; a call from another frond was not checked at all for a plain `number` or `boolean`; `sort: 'date' | 'title'` took any word, and `tags: string[]` a single text. All the refusals of a call come together. A binding written by hand states `shape: { type: 'number' }` in place of `coerce: 'number'`, and a choice of words is `oneOf('date', 'title')`. OpenAPI publishes the rules of a parameter, and a key repeated in a query is a list.
- 5865037: A parameter typed by an entity field (`age: Sample['age']`) is checked against that field's rules at the door — format, bounds, integer — the way a body is checked.
- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- 07c6cdc: `this.client({ post: Post, author: Author })` in a repository is a read-only Kysely typed by those entities, all of the repository's own frond, for a join or a `group by`; `.$call(into(AuthorViews))` ends the query on a schema, dates and booleans converted. `this.client` is now a method: `this.client()` answers the raw instance. `this.output(PostCard)` answers rows typed as `PostCard`.
- 4e18215: An operation is a query when every verb its name uses is a read verb, and a command otherwise. A name with no known verb, or with a write after a read (`getOrCreate`), no longer refuses the boot: it is a command, which answers over POST and is never cached. The list of write verbs is gone, and `isReadOp` and `resolveIsReadOp` with it.
- a281929: `Repository` and `Mirror` take their rows in their constructor, so `new PostRepository(storage)` works in a unit test. A subclass with no constructor changes nothing; one with its own asks for its storage and hands it over: `constructor(storage: Storage<Post>, private clock: Clock) { super(storage); }`. A `fronds.ts` written by hand states `deps: ['Storage<Post>']` where it wrote `repository: Post`, and `extends: 'Repository<Account, Ledger>'` beside it when the constructor asks for several storages. A refusal about a repository names its file again.
- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

- 565ca0f: An operation written by hand can state what it refuses: `{ params: {…}, output: Post, errors: [ErrorCode.CONFLICT] }`. The list reaches the card and OpenAPI as a scanned one does.
- 50e1b8d: A written statement names each file from the root of the project, not from the disk that scanned it, so a build carries no path of the machine that ran it. A `ScanResult` states its `root`.
- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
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

- d8c0f34: A `fronds.ts` written by hand states a signature with the types themselves: `params: { id: Primary(Post), input: Create(Post), state: State }`, `output: Page(Post)`, `output: { type: Post, optional: true }`. `State` replaces the string `'State'`. `Markers` (`@fougere/core`) holds what each of these types means. In a binding plan, `{ kind: 'context' }` and `{ kind: 'state' }` are now `{ kind: 'value', type: 'InvocationContext' }` and `{ kind: 'value', type: 'State' }`. GraphQL reads how much an operation answers off its contract, so a page or a list stated by hand is one.
- 1f7d49b: A value and its type share one name. `RepositoryOf<Post>` is now `Repository<Post>` — the class
  you extend is `Repository(Post)`, the type you ask for is `Repository<Post>`. `pageOf(rows)` is now
  `Page.of(rows)`, so a handler imports `Page` alone. `AggregateOf` is no longer exported: nothing
  outside core named it, and the aggregate's shape is `Aggregate<E>`.
- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.
- 08c7bc1: A value is read through `Env<Meili>`, the port a link stands in front of to change what a source gave:
  `class MeiliFromVault implements Partial<Env<Meili>>`, asking for `inner: Env<Meili>`, touches Meili
  alone. It is read once, at boot, and judged like what the source holds.
- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.
- 6516404: What an entity keeps from its callers stays kept wherever it is.

  - An answer holding an entity, `Promise<{ user: User }>`, sent its `writeOnly` fields. The scan reads the type of an answer as it reads that of an input, so the card, OpenAPI and the mask say what goes out, and a `Date` in it arrives as a `Date`. One it cannot read that holds an entity with a field to keep refuses the boot (`answer-unmasked`): answer a plain object type, or declare `output`.
  - A caller could find a `writeOnly` field out by filtering or sorting on it. A field an operation does not answer can no longer be asked about (`Unknown field`). Code may still.
  - A `readOnly` field inside `json(Line)` was taken from a caller. It is refused, `line.price: Read-only`.

  **Breaking.** An operation whose type says `{ id: string }` answers `id` alone, where a longer row went out whole.

- 640b512: An app is named by its directory under `apps/`, and carries its own list with `apps: { web: { platform: [...] } }`. The Nuxt module reads the name off its `rootDir`; a terminal passes `appNameOf(root, import.meta.dirname)` to `bootApp`. An entry naming no directory refuses the boot. The `calls` and `observability` options of the Nuxt module are gone: write them in `apps.<name>.platform`.
- 1ea472e: An app reads the nearest `fougere.config.ts`, up from where it runs, and its host's options
  override it — a workspace's file and an app's are no longer folded into one (`loadCascadedConfig`
  is gone, `loadNearestConfig` and `configFileNear` take its place). The `Config` builtin is gone too:
  a value the app reads is an entity listed in `values:`, injected and judged at boot.
- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- 6d694d1: An entry of `fronds:` is an object, never a string: `blog: { remote: 'http://…' }` for a frond that answers elsewhere, `'@fougere/log': { options: './lines.jsonl' }` for a module key. The string used to mean an address under one key and an argument under another; it now refuses, naming the object to write.
- 5f1c3ca: An extension states `up`, `down`, `fronds` and `state`: `install` and `steps` leave the public `Extension`,
  which nothing outside core read. They stay the doors a module of the kernel plugs in through
  (`ModuleExtension`, `presenters()` among them), and a module stating only them is no longer taken for an
  extension.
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

- 5865037: An operation whose name starts with `can` or `is` (`canPublish`, `isAvailable`) is read as a query. `cancelOrder` is not: the word must be whole.
- 5f1c3ca: A collector extends `Collect<User>` and a presenter `Present<Post>`, generic bases like `Repository<Post>`:
  `Collector(User)` and `Presenter(Post)`, called as functions, are gone with the views argument. The scan
  reads the erased argument, the statement writes it as a value, and a `frond()` written by hand states it —
  `{ ctor: CurrentUserCollector, collects: User }`, `{ ctor: PostPresenter, presents: Post }` — refused at
  boot when missing. What `collect()` refuses is read like `missing()`, and joins every op the collector serves.
- d7cde0c: `Collect<User>` and `Present<Post>` are ports. A collector or a presenter realizes its key, and a link stands in front of either: `implements Partial<Collect<User>>` with `inner: Collect<User>`, or `implements Partial<Present<Post>>` with `inner`, whose methods are fields of its own. Two collectors of one type refuse with `port-implemented-twice` (`collector-ambiguous` is gone) and `ports:` settles them. A field two classes of one chain compute refuses with `presenter-field-twice`. `ModuleExtension`, its `install` and `steps`, and the `presenters` extension are gone: `app.extensions()` no longer lists `presenters`.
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
- a12e105: Every entry of `sources:` writes its `type`. An entry with none used to be SQLite once
  `@fougere/adapter-sql` was imported, and `{}` a SQLite file named `fougere.db` — a meaning that
  depended on what the config happened to import. It is refused now, naming the types the process
  answers: `sources.main has no \`type\`. This process answers sqlite, pg, mysql, mssql, d1.`

  Write `main: { type: 'sqlite', path: '.data/app.db' }`. The only default left is no `sources:` at
  all, which keeps the rows in memory and says so. `Sources.byConvention` is removed.

- 57ddbb7: A service extending `Repository<Post>` answers `Repository<Post>` whatever its name, beside its own — the way
  `StripePayment` answers `Payment`. It used to answer only when it was called `PostRepository`. Two such
  services refuse the boot (`repository-twice`).
- e9a8641: A global `fougere` runs the project's own CLI when there is one, and a message naming a command says how to run it without a global install (`WITHOUT_GLOBAL_INSTALL`).
- 9e17181: `fougere points` is `fougere ports`: each port of a frond with its links outside in and the realization they
  reach — `the rest of the call`, `the source`, said where no class is it — the class answering
  `Repository<Post>`, `Collect<User>` and `Present<Post>`, and `served at` for a frond another process serves.
- cc5048d: `@fronds/<name>` resolves by the `paths` of `@fougere/core/tsconfig` — `fronds/<name>`, then
  `.fougere/remotes/<name>` — on every host, so a frond created while a dev server runs answers at its first
  import, with no install. A frond named apart from its directory is a `paths` entry of
  `fronds/tsconfig.json`: `fougere.frond` in a `package.json` is no longer read. `fougere sync` writes no
  `package.json`. `fougereTest()` returns a promise, and resolves `@fronds/<name>` in a test.
- 89f9c87: A Nuxt app that writes its `fronds.ts` builds without `@fougere/compiler`: it is an optional peer of
  `@fougere/nuxt` and `@fougere/app`, imported only to scan a project that wrote none, and kept out of
  the server bundle. `frondAliases`, `emitFacade`, `emitNames`, `facadeModule` and `codesOf` move to
  `@fougere/core/node` — they read descriptors, not sources, so a stated app writes its page types too.
- 28e9ba0: `argumentText` writes an argument of a log line as text, and both the call panel and the OTLP log exporter read it — they wrote the same rule twice.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.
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

- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.
- cc5048d: `fougere serve` starts what `fougere build` wrote in `.fougere/build/`, with Node alone — no loader, no
  TypeScript — and refuses without a build. `fougere dev` is what `serve --watch` was, and watches the
  fronds again: since boots read a statement, `--watch` watched nothing. `bootApp(root, { built })` boots a
  compiled project. Needs Node 22.15, or Bun.
- 6b84cec: `collectors/`, `presenters/` and `repositories/` are no longer convention directories: every class a frond injects sits in `services/`, and what it extends says what it is — `Collect<User>`, `Present<Post>`, `Repository<Post>`. Move the files there; a class left in one of the three is not scanned, and `fougere check` names the directory. `conventions: { dirs }` loses the three keys, and `providerDirsOf` is gone.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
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

- b3212a4: The conventional boot moved from `@fougere/compiler` to `@fougere/defaults`, and it scans only when
  the project writes no `fronds.ts`.

  `import { boot } from '@fougere/defaults'` replaces `'@fougere/compiler'`. `@fougere/compiler` is
  now an optional peer of `@fougere/defaults`: a project that scans installs it, a project that writes
  its fronds by hand never loads it — nor TypeScript. `statementFileIn` (`@fougere/core/node`) is the
  one place that knows the file names a statement takes.

- 8ac4b4c: `Container.unresolved()` and the `Unresolved` type are removed. The boot still refuses a dependency that nothing provides, but it now checks this itself with `has()`, against what each class declares. The container goes back to registering and resolving.
- 891a244: The core is cut into modules over two primitives, with no change to what an app declares. A binding source (`BindingSources`) says where a parameter's value comes from beyond the request — a fact, a link, a collector — and is asked before the request's own parts. An answer step runs over a handler's answer before its view projects it; a presenter is one. Relations, facts, frames and the declared topology each live in one place, and the checks fail when two of them start reading each other.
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

- b1b7ba4: Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.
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

- 87a261d: What stands around a frond's calls is a link in front of `Dispatcher`: `class Wrote implements
Partial<Dispatcher>`, asking for `inner: Dispatcher`, in `services/`, handed each call as its `Call`.
  Two are ordered by `ports: { Dispatcher: [...] }` in `frond.config.ts`, outside in. `Middleware`, the
  `middlewares:` order and `middleware-not-extended` are gone.
- f7ccbed: `server: { use: [cors()] }` in `fougere.config.ts` stands srvx middlewares around what `fougere serve`
  answers beside its envelope — REST, GraphQL, and a request none of them claims, which a middleware
  may answer itself. Outside in, and never around the envelope its peers call. `serve()` takes the
  same list as `use`.
- b1b7ba4: A row changed from what it holds: `update(id, (row) => …)` reads and writes it with no other write in between (`FOR UPDATE` on Postgres and MySQL), and `updateByKeys(ids, change)` holds a whole set at once, in key order, so two blocks taking the same rows cannot cross. Writers wait their turn per key in the process, which Postgres does not keep. `createAll(inputs)` writes a set in one statement, and so does `updateByKeys` on Postgres. A deadlock the engine breaks answers `CONFLICT`.

### Patch Changes

- 10ba4e0: A Nuxt build counts a relative source path from the directory its server starts in — a build runs
  elsewhere, and an image refused on `mkdir '/repo/site/.data'` while its volume sat at `/app/.data`;
  `nuxt dev` keeps the project's root. `RUNTIME_PACKAGES` moves to `@fougere/core/node`, so
  `next.config` no longer loads the compiler at `next start`. The statement writes error codes as
  `ErrorCode` members, so a host that type-checks it — Next does — accepts it.
- dc92a2e: Following `endCursor` reads every row once: a page without `orderBy` comes out by key, in memory and in SQL, where rows came out as written and `after` skipped those whose key was smaller. A page `orderBy` sorts hands no `endCursor`, since `after` refuses to follow it, and neither does a list nothing pages.
- 5865037: `Together<[Ledger]>` no longer reaches an entity an aggregate owns. Like `LedgerStorage`, it is refused at boot unless the aggregate itself asks for it.
- ad92778: Over a table two fronds declare, `Together` reads and writes through the view of the frond that opens it, where it took the union of the table: a field its frond requires is required, a field only the other frond declares is refused. A frond with no view takes the one this process holds, or the whole table. A delete inside a frame reads the whole table, so a `set null` declared by the other view is carried out. The admin reads a resource's rows in its own frond first.
- fde298a: `implements Partial<Facade<PostHandler>>` with an `inner` stands around the calls its frond makes to that handler, method by method. The scan dropped it without a word, so it only ran from a `fronds.ts` written by hand. A link in front of something nothing answers refuses the boot (`link-unreached`).
- 0275bea: A list over GraphQL takes its filters as arguments, one value per field of its rows, and how it is paged and sorted in `pagination` — `posts(status: published, pagination: { limit: 10 })` — as REST reads `?status=published&limit=10`. `posts(limit: 10)` is now `posts(pagination: { limit: 10 })`. The OpenAPI document lists both: the options of a list (`limit`, `orderBy`…) and the fields it filters by. The fields are core's `criteriaOf`.
- 45cc8e5: A dependency nothing answers refuses the boot, naming the class and its file — it used to answer
  `'X' is not registered` at the first call. `Container.unresolved()` asks every registration's
  dependencies without building one, after the extensions have risen. A seam link is no longer
  registered under its own name, which nothing could resolve.
- 4e18215: A collector of the frond a frond extends hands its parameter, the way a provider of that frond already resolves: a `user?: User` under a parent that collects `User` comes from the collector, never from the request.
- 5878426: A question to the rows answers alike in memory and in SQL, case in `contains` apart: `after` pages by the key in memory too, where it handed the first page again; `null` is read as a value by `ne`, `notIn`, an equality and a list; `%` and `_` are searched as characters; a date is compared by its instant, where `where: { at: date }` answered every row; `limit: 0` answers none. `after` with `orderBy`, and an `order` other than `asc` or `desc`, are refused.
- da26057: A boot that refuses releases what it took, from its first line — and a scope closes every
  sibling.

  `createApp` held the whole installation inline, 324 lines between reading the model and
  assembling the app, so its `try` could only open where `release` was already in scope: at
  the ascent. Everything before it opened sources and built storages and walked out holding
  them. `installFrond(frond, assembly)` names what a frond is put into — one container, one
  route table, one emission list — and `release` moved up beside the container, so before the
  app exists it runs the two levels that do.

  In the container, closing a child splices it out of `children` and the loop walked that same
  array: `[first, second]` released `second`, and `first` stayed open with whatever it held for
  the life of the process.

- 5865037: A boot that refuses throws a `BootRefusal`. Under Nuxt, a call reaching an app that refused to boot answers `SERVICE_UNAVAILABLE` with the reason, and no stack.
- 3c28e93: A surface's card announces what the surface answers: a surface naming an address in `surfaces:` lists the default operations it serves, where the card said nothing, and a handler of its own under `handlers/<surface>/` answers whether `surfaces:` names the address or not. The card lists, per frond, what that frond answers in this process, and a page's card leaves out a `Pipe<T>` link. A frond named like a property of `Object.prototype` is no longer read as one placed elsewhere.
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

- e0666d0: Two fronds answering one address refuse the boot (`frond-key-taken`) even on different surfaces, where REST served each other's operations under both names and GraphQL failed. A call or a GraphQL request names its surface whole: `/_fougere/call/public.v2` reached `public`. Another process calling an address a surface has not is told every address that surface answers.
- 2d67956: An operation answering an entity beside another type (`Promise<Account | Receipt>`, `Promise<Account | string>`) refuses the boot with `output-contract-ambiguous`. It had no view, so it left whole, a `writeOnly` field included. `Promise<Account | null>` is unchanged, and `operations:` in `frond.config.ts` may state the output.
- 4386639: An error names itself with a literal, so a bundler cannot rename it.

  `new.target.name` is mangled in a browser bundle: measured in the site's build, `SchemaError`
  ships as `class e extends Error`, and every refusal raised there was named `e`.

- 3cbed8c: `nuxt dev` keeps `import '@fougere/adapter-sql'` in the config: Nitro reads no `sideEffects` of a
  module it leaves external, and dropped it, so the boot found no source type. The refusal for an
  untyped source now says the bundler may have dropped the import, and names the types the process
  answers.
- 475ee4f: A source with no `type` and no SQL adapter loaded is refused with the import to add:
  `sources.main needs @fougere/adapter-sql. Add import '@fougere/adapter-sql' to fougere.config.ts.`
- 6ec8e59: A provider's container key is written down. It was read at boot off `ctor.name`, which
  held until a bundler lowered a `static readonly` field and renamed the declaration doing
  it: the provider registered as `_Communes` and every handler asking for `Communes` met a
  container miss. The scan reads the name from source, both emitters write it, and
  `ctor.name` answers only where nobody wrote it down.

  Measured on a real app: five operations depending on renamed providers answer with no
  bundler setting at all.

- 9cd7d45: `@fougere/core` and `@fougere/schema` are exact peers of every package that extends them: a version mismatch refuses at install rather than loading a second core.
- a281929: `Create<User>` is always what the request sends: in a frond with a `Collect<User>`, `create(input: Create<User>)` — a `Crud<User>` included — was handed the caller instead of the body. A `frond.config.ts` importing a class of the project, as `operations: { 'post.list': { handler: OtherHandler } }` asks for, loads outside a test.
- 6743c50: A GraphQL enum is named after the type of the entity whose field it is — `BlogAuthorStatus` — and the input that writes the field shares it. Two types that would take one name — an entity `AuthorStatus` beside that field, or an operation `status` answering a type of its own — refuse the boot, naming both: the schema is built at boot, through a protocol's new `built(app)`, and kept for the requests. An input took `SchemaStatus`, and two fronds declaring one entity name with different values fell back to `String`. `registerInput` takes an `owner`, the type whose enums it shares.
- 999fe55: A list over GraphQL answers what the same list over REST answers: `limit`, `offset`, `page`, `after`, `orderBy` and `order` reach the operation, where `posts(limit: 1)` answered every row, and a bad option is refused the same way. `total` is counted when `count: true` asks for it, as `?count=true` does, in the same call. The option names and shapes are core's `LIST_OPTION_SHAPES`.
- 9d24851: A stated collector is keyed the way a binding looks one up. The scan writes `lowerFirst`
  of the type it answers for, `frond()` wrote the class name as-is, and the boot asks for
  the key `computeBindingPlan` derives from a parameter's type — which is lowerFirst. So a
  host booting from a written statement held `User` while every lookup asked for `user`: a
  handler taking one fell through to the request input, and the boot refused a contract it
  had everything to resolve.

  Measured on `demos/nuxt-blog` with its hand-written `fronds.ts` set aside: `publish`,
  `mine` and `searchByTitle` answer.

- 2478927: A statement carries the operations the scan read. `frond()` posted an empty Map, so a
  host booting from a written statement — which is what `@fougere/nuxt` hands its runtime —
  served a prefab's five CRUD ops and nothing an author had written. The scan reads a
  method's contract from source and a class carries none of it at runtime, so the statement
  is where it has to survive; `emitStatement` now writes it, beside the `deps` it already
  wrote for the same reason.

  A prefab's own `__ops` still answer, and a method written over one wins.

- d179658: The boot no longer warns that a source with no transactions holds its relation lock in this process.
- 525b53e: An operation contract is written down in one place. `emitScan` held the serializer for
  contracts and schema references; `emitStatement`, which the Nuxt module writes from, held
  none and carried no operations at all. The half they can share now lives beside them,
  asking of each emitter's imports only what it needs: an alias for a value already
  imported, a named import, and the entity a class name belongs to.

  No output changes — a real scan renders byte for byte what it did before.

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

- 089ebb9: A statement carries what `frond.config.ts` states. The file is read BY the scan, so a
  host booting from a written statement never saw it — and it is the only answer for the
  kind of an operation whose name leads with no known verb, and for a method inherited from
  an installed base class. Renaming a method to please the scan was the workaround; the
  right word can stay now.
- 4496a1f: Refusals and warnings say what is wrong and the line to write, without explaining the mechanism:
  `ItemHandler asks for ItemStorage. Ask for the repository instead: constructor(private item: Repository<Item>) {}.`
- 4e18215: Refusals name a frond in quotes, and the path to write in as the project spells it: `createApp` takes the `conventions` of `fougere.config.ts`, so `Add a class named Mailer in fronds/shop/services/` follows a renamed directory.
- f9b5837: The door check asks for an operation someone wrote. It asked `post.list` — a prefab op,
  whose contract is a static that survives any build — and called the door fine while every
  hand-written operation of a fresh project went unserved. `post.listPublished` is read
  from source at scan time and carried by nothing at runtime, so it answers only when the
  statement the host boots from carried it across.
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

- c5f5791: A web host applies the config it read. `applyConfig` had one caller, `boot()`, and the
  front-end hosts reach `createApp` directly — so `logLevel:` was read and never acted on.
  Its default now keeps the level the process already has, instead of raising every caller
  to `debug`; and the Nuxt module says so when Nitro's console would drop that level.
- 4287ac9: A filter is judged the way a write is. `where` was the one entrance to the read port with
  no judge at all — a field the entity does not declare passed, and so did a value the field
  would refuse on the way in — while the admin door copies a browser's filter into it
  verbatim. A criterion may still name a set, which is the one thing the write door refuses:
  an array is judged member by member, since that is what `IN` binds.

  And a filter on a field the door does not hand back is SAID, not refused: `output(schema)`
  narrows what is returned and has never narrowed what is asked, so refusing it today would
  break a GraphQL relation batch on the way to closing a hole. Measured across the
  repository: zero warnings, which is what a refusal will need before it can be one.

- Updated dependencies [4c0ebd2]
- Updated dependencies [1fb064c]
- Updated dependencies [26f7987]
- Updated dependencies [faa1c8c]
- Updated dependencies [a55a925]
- Updated dependencies [a56d959]
- Updated dependencies [891a244]
- Updated dependencies [45cc8e5]
- Updated dependencies [4e7832e]
- Updated dependencies [e6b31be]
- Updated dependencies [aa2be0c]
- Updated dependencies [03ab24b]
- Updated dependencies [da26057]
- Updated dependencies [54239a8]
- Updated dependencies [d8c0f34]
- Updated dependencies [97fbc58]
- Updated dependencies [da26057]
- Updated dependencies [f22fcd4]
- Updated dependencies [6f0b370]
- Updated dependencies [6516404]
- Updated dependencies [3b036de]
- Updated dependencies [fafb1a0]
- Updated dependencies [c2cc0fc]
- Updated dependencies [54239a8]
- Updated dependencies [4386639]
- Updated dependencies [bb84f1d]
- Updated dependencies [32923e6]
- Updated dependencies [5865037]
- Updated dependencies [b1b7ba4]
- Updated dependencies [830a007]
- Updated dependencies [da26057]
- Updated dependencies [e6d62db]
- Updated dependencies [4496a1f]
- Updated dependencies [8ac4b4c]
- Updated dependencies [9ad8db7]
- Updated dependencies [ecc0021]
- Updated dependencies [67a8f84]
- Updated dependencies [771e703]
- Updated dependencies [b1b7ba4]
  - @fougere/schema@0.32.0
  - @fougere/container@0.32.0
  - @fougere/graph@0.32.0
  - @fougere/registry@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/container@0.31.0-alpha.1
- @fougere/graph@0.31.0-alpha.1
- @fougere/registry@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Minor Changes

- 31b9608: What a process carries is `platform:`: the extensions it mounts, imported from their package — `platform: [log()]`. A process of `processes:` states its own list or carries the config's, exactly the list; to add to the default, spread it. An extension written under `fronds:` (`'@fougere/log': {}`) now refuses the boot, naming the `platform:` line to write.
- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.
- 640b512: An app is named by its directory under `apps/`, and carries its own list with `apps: { web: { platform: [...] } }`. The Nuxt module reads the name off its `rootDir`; a terminal passes `appNameOf(root, import.meta.dirname)` to `bootApp`. An entry naming no directory refuses the boot. The `calls` and `observability` options of the Nuxt module are gone: write them in `apps.<name>.platform`.

### Patch Changes

- @fougere/container@0.31.0-alpha.0
- @fougere/graph@0.31.0-alpha.0
- @fougere/registry@0.31.0-alpha.0
- @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/container@0.30.0-alpha.7
- @fougere/graph@0.30.0-alpha.7
- @fougere/registry@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- `@fougere/core` and `@fougere/schema` are exact peers of every package that extends them: a version mismatch refuses at install rather than loading a second core.
  - @fougere/container@0.30.0-alpha.6
  - @fougere/graph@0.30.0-alpha.6
  - @fougere/registry@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/container@0.30.0-alpha.5
- @fougere/graph@0.30.0-alpha.5
- @fougere/registry@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/container@0.30.0-alpha.4
- @fougere/graph@0.30.0-alpha.4
- @fougere/registry@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4

## 0.30.0-alpha.3

### Minor Changes

- e9a8641: A global `fougere` runs the project's own CLI when there is one, and a message naming a command says how to run it without a global install (`WITHOUT_GLOBAL_INSTALL`).

### Patch Changes

- @fougere/container@0.30.0-alpha.3
- @fougere/graph@0.30.0-alpha.3
- @fougere/registry@0.30.0-alpha.3
- @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Minor Changes

- 8044dcd: A `ref()` across two sources is arbitrated: a write and the delete of its target wait on a row of `fougere_targets`, which `fougere migrate` creates, and one is refused. A release asks every refusal of its tree before a row moves, and a foreign key is read off `sources:` alone, so two processes sharing a database leave the reference to it. `Journal` gains `leave`, `rpc.holds` refuses for an entity this process does not hold, and D1 no longer declares transactions it refuses.
- 28e9ba0: `argumentText` writes an argument of a log line as text, and both the call panel and the OTLP log exporter read it — they wrote the same rule twice.
- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.

### Patch Changes

- d179658: The boot no longer warns that a source with no transactions holds its relation lock in this process.
  - @fougere/container@0.30.0-alpha.2
  - @fougere/graph@0.30.0-alpha.2
  - @fougere/registry@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/container@0.30.0-alpha.1
- @fougere/graph@0.30.0-alpha.1
- @fougere/registry@0.30.0-alpha.1
- @fougere/schema@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 565ca0f: An operation written by hand can state what it refuses: `{ params: {…}, output: Post, errors: [ErrorCode.CONFLICT] }`. The list reaches the card and OpenAPI as a scanned one does.
- 50e1b8d: A written statement names each file from the root of the project, not from the disk that scanned it, so a build carries no path of the machine that ran it. A `ScanResult` states its `root`.
- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.

### Patch Changes

- 2d67956: An operation answering an entity beside another type (`Promise<Account | Receipt>`, `Promise<Account | string>`) refuses the boot with `output-contract-ambiguous`. It had no view, so it left whole, a `writeOnly` field included. `Promise<Account | null>` is unchanged, and `operations:` in `frond.config.ts` may state the output.
- Updated dependencies [4c0ebd2]
- Updated dependencies [aa2be0c]
  - @fougere/schema@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0
  - @fougere/graph@0.30.0-alpha.0
  - @fougere/registry@0.30.0-alpha.0

## 0.29.0-alpha.3

### Minor Changes

- Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.
- A row changed from what it holds: `update(id, (row) => …)` reads and writes it with no other write in between (`FOR UPDATE` on Postgres and MySQL), and `updateByKeys(ids, change)` holds a whole set at once, in key order, so two blocks taking the same rows cannot cross. Writers wait their turn per key in the process, which Postgres does not keep. `createAll(inputs)` writes a set in one statement, and so does `updateByKeys` on Postgres. A deadlock the engine breaks answers `CONFLICT`.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3
  - @fougere/graph@0.29.0-alpha.3
  - @fougere/registry@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/container@0.29.0-alpha.2
- @fougere/graph@0.29.0-alpha.2
- @fougere/registry@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2

## 0.29.0-alpha.1

### Minor Changes

- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.

## 0.28.0-alpha.2

### Minor Changes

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
- 5f1c3ca: `Mirror<BookCard>` is a `Repository<BookCard>` that fills itself: write `pull`, call `refresh(since)`, and
  read the copy like any rows. `Mirror(BookCard)` called as a function is gone with `MirrorConstructor` and
  `MirrorOf`, and so is the `Storage<T>` its constructor took — it is seated on its rows like any repository.
  The scan reads the entity through a generic base in between, `Mirror<T> extends Repository<T>`.
- 5f1c3ca: An extension states `up`, `down`, `fronds` and `state`: `install` and `steps` leave the public `Extension`,
  which nothing outside core read. They stay the doors a module of the kernel plugs in through
  (`ModuleExtension`, `presenters()` among them), and a module stating only them is no longer taken for an
  extension.
- 5f1c3ca: A collector extends `Collect<User>` and a presenter `Present<Post>`, generic bases like `Repository<Post>`:
  `Collector(User)` and `Presenter(Post)`, called as functions, are gone with the views argument. The scan
  reads the erased argument, the statement writes it as a value, and a `frond()` written by hand states it —
  `{ ctor: CurrentUserCollector, collects: User }`, `{ ctor: PostPresenter, presents: Post }` — refused at
  boot when missing. What `collect()` refuses is read like `missing()`, and joins every op the collector serves.
- 87a261d: What stands around a frond's calls is a link in front of `Dispatcher`: `class Wrote implements
Partial<Dispatcher>`, asking for `inner: Dispatcher`, in `services/`, handed each call as its `Call`.
  Two are ordered by `ports: { Dispatcher: [...] }` in `frond.config.ts`, outside in. `Middleware`, the
  `middlewares:` order and `middleware-not-extended` are gone.

### Minor Changes

- f1d2704: A chain is read whole. What a link in front of `Collect<User>` refuses joins the `errors` of every op asking for a `User`, beside the collector's. GraphQL types the fields of a `Present<Post>` chain, the link's included (`presentedFields`). The names file quotes a port with a subject (`'Collect<User>'`), so `ports:` may choose one. A seated class is no longer reported as a port of itself. The CLI resolves its commands by address again, which the new facade keys had broken.
- 5b1ad11: `Dispatcher<PostHandler>` stands around that handler's calls alone, inside the frond's `Dispatcher`:
  `class PostAudit implements Partial<Dispatcher<PostHandler>>`, asking for `inner: Dispatcher<PostHandler>`.
- 5f1c3ca: A handler is a container key in its own frond: a class beside it asking for `PostHandler` is handed the
  instance its facade calls. Asked for from another frond, the boot refuses (`handler-of-another-frond`),
  pointing at `Facade<PostHandler>` — the bare handler skips validation, middlewares and placement.
- 10df4b0: Every container key with a subject is spelled as the type is written: `Repository<Post>`, `Storage<Post>`, `Facade<PostHandler>`, `Emit<PostPublished>`, `Emit<CanBook, Verdict>`, `Together<[Account, Ledger]>`, `Collect<User>`, `Present<Post>`. They used to be `PostRepository`, `PostStorage`, `postHandler`, `postPublishedEmit`, `canBookAwait`, `Account+LedgerTogether`, `UserCollector` and `PostPresenter`. A `fronds.ts` written by hand renames its `deps:` the same way. A class named `PostStorage` can no longer take a storage's key, so the `storage-key-is-provider` refusal is gone. A listener in a refusal is named by its address, `index.reindex`.
- 9d69fcd: A link may stand in front of a port without being one: `implements Partial<Payment>` with
  `constructor(private inner: Payment)` writes only what it changes, and every method it leaves out is
  the inner's, forwarded as it is built. The scan reads the clause TypeScript erases, the statement
  carries it as `implements`, and a `frond()` written by hand states it. Without the clause a class
  asking for a port is an ordinary service: a link is declared, never guessed. A class implementing a
  port without asking for it is still warned, `Partial<X>` included, naming the inner to take.
- 4da370e: `new Logger(inner)` takes the logger it stands in front of and writes with its line, carry and operation,
  so `class Masking extends Logger { constructor(inner: Logger) { super(inner) } }` loses nothing it leaves
  out. A name still makes a fresh one — `new Logger('app')`.
- 97fbc58: `sources:` lists `rows:` and `values:`, where it listed `entities:`. An entity in `values:` is
  injected as ONE value — `constructor(meili: Meili)` — read, completed by its defaults and judged at
  boot. `@fougere/adapter-env` reads it from `MEILI_URL`; a source holding rows keeps it as a
  `FougereValue` row, a file source as one file. The default source is the writable entry with no
  `rows:`; when every entry lists its rows, an entity left out refuses the boot.
- 08c7bc1: A value is read through `Env<Meili>`, the port a link stands in front of to change what a source gave:
  `class MeiliFromVault implements Partial<Env<Meili>>`, asking for `inner: Env<Meili>`, touches Meili
  alone. It is read once, at boot, and judged like what the source holds.
- 1ea472e: An app reads the nearest `fougere.config.ts`, up from where it runs, and its host's options
  override it — a workspace's file and an app's are no longer folded into one (`loadCascadedConfig`
  is gone, `loadNearestConfig` and `configFileNear` take its place). The `Config` builtin is gone too:
  a value the app reads is an entity listed in `values:`, injected and judged at boot.
- 6d694d1: An entry of `fronds:` is an object, never a string: `blog: { remote: 'http://…' }` for a frond that answers elsewhere, `'@fougere/log': { options: './lines.jsonl' }` for a module key. The string used to mean an address under one key and an argument under another; it now refuses, naming the object to write.
- d7cde0c: `Collect<User>` and `Present<Post>` are ports. A collector or a presenter realizes its key, and a link stands in front of either: `implements Partial<Collect<User>>` with `inner: Collect<User>`, or `implements Partial<Present<Post>>` with `inner`, whose methods are fields of its own. Two collectors of one type refuse with `port-implemented-twice` (`collector-ambiguous` is gone) and `ports:` settles them. A field two classes of one chain compute refuses with `presenter-field-twice`. `ModuleExtension`, its `install` and `steps`, and the `presenters` extension are gone: `app.extensions()` no longer lists `presenters`.
- 57ddbb7: A service extending `Repository<Post>` answers `Repository<Post>` whatever its name, beside its own — the way
  `StripePayment` answers `Payment`. It used to answer only when it was called `PostRepository`. Two such
  services refuse the boot (`repository-twice`).
- 9e17181: `fougere points` is `fougere ports`: each port of a frond with its links outside in and the realization they
  reach — `the rest of the call`, `the source`, said where no class is it — the class answering
  `Repository<Post>`, `Collect<User>` and `Present<Post>`, and `served at` for a frond another process serves.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
- 6b84cec: `collectors/`, `presenters/` and `repositories/` are no longer convention directories: every class a frond injects sits in `services/`, and what it extends says what it is — `Collect<User>`, `Present<Post>`, `Repository<Post>`. Move the files there; a class left in one of the three is not scanned, and `fougere check` names the directory. `conventions: { dirs }` loses the three keys, and `providerDirsOf` is gone.
- f7ccbed: `server: { use: [cors()] }` in `fougere.config.ts` stands srvx middlewares around what `fougere serve`
  answers beside its envelope — REST, GraphQL, and a request none of them claims, which a middleware
  may answer itself. Outside in, and never around the envelope its peers call. `serve()` takes the
  same list as `use`.

### Patch Changes

- Updated dependencies [97fbc58]
  - @fougere/schema@0.28.0-alpha.1

## 0.8.4-alpha.0

### Minor Changes

- A mirror resumes from the mark its caller kept, not from its own rows.

  `freshness()` read the newest `updated()` stamp, which says when WE wrote a row — a source
  compares `?since=` against its own clock and often never puts it on one. A pass that threw
  halfway still pushed the mark past its own gap, and the rows changed in between were never
  asked for again.

  `refresh(since?)` takes it. `freshness()`, `ageFieldOf()` and the refusal of a shape without
  an `updated()` field are gone with the reading that needed them, so a shape that dates
  nothing can be copied. `demos/mirror-catalog` keeps the mark in `PartnerCatalog` and moves
  it only after a pass returns.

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

- A boot that refuses releases what it took, from its first line — and a scope closes every
  sibling.

  `createApp` held the whole installation inline, 324 lines between reading the model and
  assembling the app, so its `try` could only open where `release` was already in scope: at
  the ascent. Everything before it opened sources and built storages and walked out holding
  them. `installFrond(frond, assembly)` names what a frond is put into — one container, one
  route table, one emission list — and `release` moved up beside the container, so before the
  app exists it runs the two levels that do.

  In the container, closing a child splices it out of `children` and the loop walked that same
  array: `[first, second]` released `second`, and `first` stayed open with whatever it held for
  the life of the process.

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
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/schema@0.9.0-alpha.1
  - @fougere/container@0.8.3-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- `handler-declaration` names the two addresses instead of describing one of them.

  It said "a module beside its entities" while `outside-convention` — the same question one
  file higher — said `rules/`. Two messages, one rule, and the reader was left to invent a
  place: inventing one is the drift both report. Both now read the names in force, so a
  project that restated `rules/` sees its own word.

- The provider scan's refusal names `rules/` too. It said "move it beside the directory, at
  the frond's root" — which is where `outside-convention` now reports a module, so the two
  messages sent a reader back and forth. Found by an agent given the check's output and
  nothing else: it followed one message into a blocking error, and the error sent it back.

## 0.8.2-alpha.0

### Minor Changes

- fb256c1: A frond's directories are a closed list, and `rules/` is the ninth.

  The eight names were closed for READING and open for writing: a scan steps over a
  directory it does not know, in silence, so an invented one was never refused — it was
  unseen. `rules/` names what the domain computes with nothing injected — a threshold, a
  formula, a word list. It is read into the type program, because a handler names one of
  its types in a signature, and it registers nothing: no class there answers a container
  key. `outsideConventions` reports what still sits outside them, naming the addresses
  rather than describing them.

  `Conventions.dirs` gains a required key. `ConventionsInput` stays partial, so no
  `fougere.config.ts` is affected.

- c1ad40c: A handler declares nothing but its handler.

  `handlerDeclarations` reads what a handler file holds besides its class and says where it
  goes, by the one question that separates the natures: does it arrive INJECTED or
  IMPORTED? Measured on one application: 15 declarations in three handlers, and zero in
  the five others — the destination already existed, the code drifted anyway.

## 0.8.1-alpha.0

### Patch Changes

- 9d24851: A stated collector is keyed the way a binding looks one up. The scan writes `lowerFirst`
  of the type it answers for, `frond()` wrote the class name as-is, and the boot asks for
  the key `computeBindingPlan` derives from a parameter's type — which is lowerFirst. So a
  host booting from a written statement held `User` while every lookup asked for `user`: a
  handler taking one fell through to the request input, and the boot refused a contract it
  had everything to resolve.

  Measured on `demos/nuxt-blog` with its hand-written `fronds.ts` set aside: `publish`,
  `mine` and `searchByTitle` answer.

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

- 6ec8e59: A provider's container key is written down. It was read at boot off `ctor.name`, which
  held until a bundler lowered a `static readonly` field and renamed the declaration doing
  it: the provider registered as `_Communes` and every handler asking for `Communes` met a
  container miss. The scan reads the name from source, both emitters write it, and
  `ctor.name` answers only where nobody wrote it down.

  Measured on a real app: five operations depending on renamed providers answer with no
  bundler setting at all.

- 2478927: A statement carries the operations the scan read. `frond()` posted an empty Map, so a
  host booting from a written statement — which is what `@fougere/nuxt` hands its runtime —
  served a prefab's five CRUD ops and nothing an author had written. The scan reads a
  method's contract from source and a class carries none of it at runtime, so the statement
  is where it has to survive; `emitStatement` now writes it, beside the `deps` it already
  wrote for the same reason.

  A prefab's own `__ops` still answer, and a method written over one wins.

- 525b53e: An operation contract is written down in one place. `emitScan` held the serializer for
  contracts and schema references; `emitStatement`, which the Nuxt module writes from, held
  none and carried no operations at all. The half they can share now lives beside them,
  asking of each emitter's imports only what it needs: an alias for a value already
  imported, a named import, and the entity a class name belongs to.

  No output changes — a real scan renders byte for byte what it did before.

- 089ebb9: A statement carries what `frond.config.ts` states. The file is read BY the scan, so a
  host booting from a written statement never saw it — and it is the only answer for the
  kind of an operation whose name leads with no known verb, and for a method inherited from
  an installed base class. Renaming a method to please the scan was the workaround; the
  right word can stay now.
- f9b5837: The facade check asks for an operation someone wrote. It asked `post.list` — a prefab op,
  whose contract is a static that survives any build — and called the facade fine while every
  hand-written operation of a fresh project went unserved. `post.listPublished` is read
  from source at scan time and carried by nothing at runtime, so it answers only when the
  statement the host boots from carried it across.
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

- c5f5791: A web host applies the config it read. `applyConfig` had one caller, `boot()`, and the
  front-end hosts reach `createApp` directly — so `logLevel:` was read and never acted on.
  Its default now keeps the level the process already has, instead of raising every caller
  to `debug`; and the Nuxt module says so when Nitro's console would drop that level.
- 4287ac9: A filter is judged the way a write is. `where` was the one entrance to the read port with
  no judge at all — a field the entity does not declare passed, and so did a value the field
  would refuse on the way in — while the admin facade copies a browser's filter into it
  verbatim. A criterion may still name a set, which is the one thing the write facade refuses:
  an array is judged member by member, since that is what `IN` binds.

  And a filter on a field the facade does not hand back is SAID, not refused: `output(schema)`
  narrows what is returned and has never narrowed what is asked, so refusing it today would
  break a GraphQL relation batch on the way to closing a hole. Measured across the
  repository: zero warnings, which is what a refusal will need before it can be one.

## 0.7.0-alpha.0

### Minor Changes

- `fougere check` reports an adapter name no dependency answers to.

  A process only knows the adapters it loaded, so an entity stating a Postgres column type
  in an app running on `adapter/memory` cannot be told from a typo. The project can: its
  dependencies name every adapter it could load. `adaptersOf` reads them, the finding is
  `unknown-adapter`, and four real demos report zero.

### Patch Changes

- A realization may narrow the port, and the container key does not move.

  `depKeyOf` compared the type name to `Storage` exactly, so a handler asking for
  `RankedStorage<Card>` asked the container for `RankedStorage` and the boot refused. The
  subject is in the GENERIC. A class named `FileStorage` carries none and is untouched.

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

- The unwind's check reported a detection it cannot make.

  It catches a write that landed before the re-read; one that lands after is overwritten
  unseen, because reading and restoring are two statements and a frame exists precisely
  where no engine can make them one.

- Updated dependencies
- Updated dependencies
- Updated dependencies [7376ae7]
- Updated dependencies
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1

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

- b1e1133: An edge bundle no longer drags `node:path` in through `frond()`.

  `frond()` sits in `index` so an app can state what it hosts without a scanner, and it
  reached `conventions.ts`, whose one `join` put `node:path` in front of esbuild — which
  refused the Worker by name. `watchPathsOf` turns convention names into disk paths, so it
  now sits beside the scan that reads them.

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
  - @fougere/container@0.5.0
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

- An edge bundle no longer drags `node:path` in through `frond()`.

  `frond()` sits in `index` so an app can state what it hosts without a scanner, and it
  reached `conventions.ts`, whose one `join` put `node:path` in front of esbuild — which
  refused the Worker by name. `watchPathsOf` turns convention names into disk paths, so it
  now sits beside the scan that reads them.

- Updated dependencies [934d74d]
  - @fougere/container@0.5.0-alpha.1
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
  - @fougere/container@0.2.0-alpha.2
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
  - @fougere/container@0.2.0-alpha.1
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
  - @fougere/container@0.2.0-alpha.0
  - @fougere/schema@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/container@0.1.0-alpha.0
  - @fougere/schema@0.1.0-alpha.0
