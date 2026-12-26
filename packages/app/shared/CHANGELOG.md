# @fougere/app

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/compiler@0.41.0
  - @fougere/defaults@0.41.0
  - @fougere/adapter-graphql@0.41.0
  - @fougere/adapter-memory@0.41.0
  - @fougere/transport-http@0.41.0
  - @fougere/container@0.41.0
  - @fougere/registry@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
- Updated dependencies [3d0fde8]
  - @fougere/defaults@0.40.0
  - @fougere/core@0.40.0
  - @fougere/adapter-memory@0.40.0
  - @fougere/adapter-graphql@0.40.0
  - @fougere/compiler@0.40.0
  - @fougere/transport-http@0.40.0
  - @fougere/container@0.40.0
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

- 84a1870: Sources that opened are closed when another does not, and when one refuses to close the others still do: a host retrying its start at each request no longer leaves a connection behind each time.

  The terminal, the hosts and `fougere check` hand `createApp` the same options, written once (`ProcessOptions`). `declaresStorage` is gone, nothing called it.

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [84a1870]
- Updated dependencies [a61cfb5]
  - @fougere/compiler@0.39.0
  - @fougere/core@0.39.0
  - @fougere/defaults@0.39.0
  - @fougere/transport-http@0.39.0
  - @fougere/adapter-graphql@0.39.0
  - @fougere/adapter-memory@0.39.0
  - @fougere/container@0.39.0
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

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/core@0.38.0
  - @fougere/defaults@0.38.0
  - @fougere/adapter-graphql@0.38.0
  - @fougere/adapter-memory@0.38.0
  - @fougere/compiler@0.38.0
  - @fougere/transport-http@0.38.0
  - @fougere/container@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/adapter-graphql@0.37.0
  - @fougere/adapter-memory@0.37.0
  - @fougere/compiler@0.37.0
  - @fougere/defaults@0.37.0
  - @fougere/transport-http@0.37.0
  - @fougere/container@0.37.0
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
  - @fougere/core@0.36.0
  - @fougere/defaults@0.36.0
  - @fougere/adapter-graphql@0.36.0
  - @fougere/schema@0.36.0
  - @fougere/adapter-memory@0.36.0
  - @fougere/compiler@0.36.0
  - @fougere/transport-http@0.36.0
  - @fougere/container@0.36.0

## 0.35.2

### Patch Changes

- 9f2bcf9: **Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/defaults@0.35.2
  - @fougere/compiler@0.35.2
  - @fougere/adapter-graphql@0.35.2
  - @fougere/adapter-memory@0.35.2
  - @fougere/transport-http@0.35.2
  - @fougere/container@0.35.2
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
  - @fougere/defaults@0.35.1
  - @fougere/adapter-graphql@0.35.1
  - @fougere/adapter-memory@0.35.1
  - @fougere/compiler@0.35.1
  - @fougere/container@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

- 66eec30: - `new EntityForm(Product)` is the form an entity gives: `fields`, `opening(initial)`, `payload(values)`, `validate(values)` and `errorsIn(failure)` are what `formFieldsOf`, `openingOf`, `payloadOf` and `errorsByField` were. `new EntityTable(Product).columns` replaces `tableColumnsOf`.
  - A host of your own is written with `FacadeOperation`, `mountedReads`, `ResultPage`, `Choices` and `CurrentSession`, from `@fougere/app/client`; `new AppClient(fetcher).send(call, input)` is what `sendCall` was. A facade is named by the module the scan writes, by `facade('post')` or by `facadeOf(Post)`: a hook handed the class itself, or a bare address, from JavaScript no longer answers.
  - `useFormFor`, `useQuery`, `useCommand`, `useCurrentUser` and `configureFougere` change nothing.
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

- cd585d3: - A command refreshes a list that two components show, even once one of them is gone.
  - A form opened on a row keeps its `null`, where the field's default took its place and was saved with the rest.
  - A page that could not read the app's card at its first call asks again at the next one, so its dates are dates without a reload.
  - An answer that arrives after a later question is dropped: `useQuery` in React and Svelte, and the search of a reference field on the three hosts.
  - An app that refuses to boot after `configureFougere()` replaced it no longer takes the new one with it.
  - `fougere.config.ts` is read at the root the host names (`FOUGERE_ROOT`) when none is found from the directory the app runs in.
- Updated dependencies [a8e673c]
- Updated dependencies [1a6fc45]
- Updated dependencies [0af9fb7]
- Updated dependencies [47fcbf1]
- Updated dependencies [3090439]
- Updated dependencies [e5c43bc]
- Updated dependencies [bf88f0c]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [93200b3]
  - @fougere/transport-http@0.35.0
  - @fougere/defaults@0.35.0
  - @fougere/adapter-graphql@0.35.0
  - @fougere/core@0.35.0
  - @fougere/compiler@0.35.0
  - @fougere/schema@0.35.0
  - @fougere/adapter-memory@0.35.0
  - @fougere/container@0.35.0

## 0.34.0

### Patch Changes

- b51d610: Three things a process now knows of another one:

  - A listener deployed while the announcer runs hears the facts within 30 seconds: the card of a process is read again past that age, where it was read once. A process running several fronds is asked once, and its listeners no longer receive a fact once per frond placed there.
  - A named surface answers when its frond is in another process, `/_fougere/call/admin` included, where it answered `NOT_FOUND`. The process serving it has to run this version.
  - A fact carrying a field its listener does not declare is heard without it, and a log says which one, where the whole fact was refused. A missing field and a wrong value are still refused.

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/adapter-graphql@0.34.0
  - @fougere/adapter-memory@0.34.0
  - @fougere/compiler@0.34.0
  - @fougere/defaults@0.34.0
  - @fougere/transport-http@0.34.0
  - @fougere/container@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Minor Changes

- f177e3e: An app that does not start always says why the same way: every reason found, each with a code, what it is about and where to look. An entry of `fougere.config.ts`, a missing driver, two GraphQL types of one name or a value nothing sets used to be a sentence of their own over a stack.

  - `BootError` replaces `BootRefusal`. `error.reasons` holds the reasons as data, and `error.message` reads `Fougere cannot start: 2 reasons.` where it read `Fougere boot refused: …`.
  - `refusalOf(diagnostics, what)` is `BootError.refuse(diagnostics)`.
  - `ProtocolType.built` answers `Reason[]` where it answered sentences.

- 21cc1fd: - **A session expires.** After 30 days without a visit, or after `session: { maxAge }` seconds; the rows go as new sessions open. `stateSession` gains an `expiresAt` column: run `fougere migrate --apply`. A row written before and never visited again keeps no date, and is yours to delete.
  - **`fougere serve blog` listens on the port of its `url` only when that `url` is on this machine.** Behind a proxy it listens on `PORT`, else 4100. An `https://` url used to mean port 443.
  - **`fougere serve --host 0.0.0.0`** listens beyond this machine, which a container of its own needs. It refuses to start without `FOUGERE_ROOT_KEY`: any caller would be trusted.
  - **GraphQL answers an app that serves commands alone**, with one query field named `_empty`.
  - **Observability loads on a Cloudflare Worker with no `flushMs: 0`**: the timer the runtime refuses at load is set at the first line sent.
  - **`@fougere/vite` and `@fougere/next` read `conventions:`.** `withFougere(config)` now answers a promise, which Next awaits.

### Patch Changes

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
  - @fougere/adapter-graphql@0.33.0
  - @fougere/transport-http@0.33.0
  - @fougere/schema@0.33.0
  - @fougere/container@0.33.0
  - @fougere/adapter-memory@0.33.0

## 0.32.1

### Patch Changes

- c5f17eb: A process keeps nothing a caller invents. GraphQL builds the schema of each declared surface at boot, and `/graphql/<any other name>` is no request of its own, where each name built a schema and kept it for good; two types of one name refuse the boot on every surface. An operation asked of a frond in another process is no longer kept as a route, so an invented one takes no memory and is not listed among what the address serves. The ring of errors forgets a group it dropped, whose next error was never shown again; the metrics hold 2000 series and count the rest under `otel.metric.overflow`, as OpenTelemetry does; a read that leaves the page leaves no key behind. `schemaOf(app, surface)` throws on a surface no frond declares.
- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/adapter-graphql@0.32.1
  - @fougere/adapter-memory@0.32.1
  - @fougere/compiler@0.32.1
  - @fougere/defaults@0.32.1
  - @fougere/transport-http@0.32.1
  - @fougere/container@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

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
- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

- 640b512: An app is named by its directory under `apps/`, and carries its own list with `apps: { web: { platform: [...] } }`. The Nuxt module reads the name off its `rootDir`; a terminal passes `appNameOf(root, import.meta.dirname)` to `bootApp`. An entry naming no directory refuses the boot. The `calls` and `observability` options of the Nuxt module are gone: write them in `apps.<name>.platform`.
- 1ea472e: An app reads the nearest `fougere.config.ts`, up from where it runs, and its host's options
  override it — a workspace's file and an app's are no longer folded into one (`loadCascadedConfig`
  is gone, `loadNearestConfig` and `configFileNear` take its place). The `Config` builtin is gone too:
  a value the app reads is an entity listed in `values:`, injected and judged at boot.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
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

- 4113cb3: `createApp` takes `fronds:` and nothing else — `scan:` is gone, and `emitScan` with it: every app boots
  from a statement. `writeStatement(root)` and `writtenStatement(root, { only })` (`@fougere/compiler`)
  write it from the sources and read it back; `statementIn(file, only)` (`@fougere/core/node`) reads one
  with no compiler. An operation contract the scan could not decide refuses to be written. A statement
  names an entity whose name is not its class's — `{ entity: Guest, name: 'guest' }`.
- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- 59f4fff: Every host boots from a statement: the `fronds.ts` a project wrote, or the one the scan writes for
  it at `.fougere/fronds.generated.ts` (`statementOf(root)`, `@fougere/defaults`). `boot()`,
  `bootApp()`, `testApp()` and the web hosts no longer hand `createApp` a scan. The statement is the
  project's, whole — `only:` filters it — and it carries `files:`, the file each value is declared
  in, so a boot refusal still names one. Measured on `demos/ports-swap`: about 20 ms more per boot
  that scans, the price of writing the file and importing it.
- 89f9c87: A Nuxt app that writes its `fronds.ts` builds without `@fougere/compiler`: it is an optional peer of
  `@fougere/nuxt` and `@fougere/app`, imported only to scan a project that wrote none, and kept out of
  the server bundle. `frondAliases`, `emitFacade`, `emitNames`, `facadeModule` and `codesOf` move to
  `@fougere/core/node` — they read descriptors, not sources, so a stated app writes its page types too.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- ecc0021: The REST route of an operation is read off its contract. `update` answers `PATCH` (a `PUT` there answers `405`), an op taking `Partial<Post>` or only fields of the row it points at is a `PATCH` with those fields in the body, one taking a whole `Post` a `PUT`, and anything else a `POST`. A URL is three parts, each said by its owner: `protocols: { rest: { prefix } }` in `fougere.config.ts`, the frond's name (or `protocols: { rest: { path } }` in its `frond.config.ts`), then the op. A server calling `generateRoutes` now answers `/api/<frond>/posts`, like the web hosts.

  Breaking: `operations:` in `frond.config.ts` is keyed `'<address>.<op>'` — `{ 'cart.total': { kind: 'query' } }`; a bare name is refused with the keys it could have been. `generateRoutes` loses its `prefix` and `overrides` options and `rest()` its mount path: the prefix comes from `fougere.config.ts`, which may name an op's route only for a frond with no sources in the project.

  `Verbs.register('total', 'query')` in a frond's `vocabulary/` teaches a verb once, and the refusal of an op whose kind nothing tells gives the three lines that would settle it. A written scan or statement keeps `operations:` and `pipes:`, and a view derived from an entity as its cut.

- b1b7ba4: Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.
- 487f25b: Who is signed in is an operation of the auth frond, `session.get`, answering the user a call
  carries or `null`; `useCurrentUser` and the server hydrations ask it through the call envelope, and
  an app with no auth answers nobody. `/_fougere/session`, Nuxt's `/api/me` and `sessionViewOf` are
  gone — the view used to strip a `passwordHash` field by name, which better-auth's user does not
  have. `sessionOf(fetcher)` and `sessionOn(app, state)` read it from a page and from a server.

### Patch Changes

- 5865037: **Breaking.** Code that calls another frond's facade passes the handler's own arguments and gets its typed answer back, with no cast: `await this.articles.onHand()`. Nothing is collected or presented for such a call, since the caller already holds the values. A signed call now also carries its arguments, so a call replayed with other arguments is refused. A page cannot send arguments: it goes through the collectors like any request.
- b4d449d: Operations with `cardinality: 'page'` now omit `writeOnly` fields even when each row has its own `items` field. Other operations still filter the rows in an `items` array unless the output schema declares that field. Presenters and date conversion follow the same rule.

  **Breaking.** Core no longer exports the internal `asPage` helper.

- 5865037: A boot that refuses throws a `BootRefusal`. Under Nuxt, a call reaching an app that refused to boot answers `SERVICE_UNAVAILABLE` with the reason, and no stack.
- 9421d26: A reload after `configureFougere` or `extendFougere` now releases the app they replaced. Before, the old app kept serving with its storage open.
- b666ad8: A host that states its fronds and hands its config over reads no source, so it installs no
  module loader. The guard counted only a scan: the Nuxt app of `demos/cloudflare-d1` built
  jiti under workerd and answered 500 to every call.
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

- 2a6116c: `beside` is handed srvx's `NodeRequest` — read only as far as it is asked — instead of a copy of the
  Node request, and its answer is written by `sendNodeResponse`. The envelope stays read off the Node
  stream: through a Web `Request` a peer's call answered 29 % less. A POST that declares no body —
  what `curl -X POST` writes — reads as no body before its type is judged.
- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- 5865037: `fougere serve` and `bootApp` now sign the calls they send to another process when `FOUGERE_KEY` is set, as Nuxt and Vite already did. Before, a receiver that required a signature refused them.
- 890af9b: `session.get` answers `{ user }`, `{ user: null }` when nobody is signed in — an answer, where a bare
  `null` read as a missing row and REST answered 404 for every anonymous caller.
- 5865037: Under `nuxt dev`, a source imported in `fougere.config.ts` (`@fougere/adapter-file`) is no longer dropped. A query's `data` is `null` until it answers, on Nuxt 4.6. A create form opens again once its row is saved.
- 4e18215: Refusals name a frond in quotes, and the path to write in as the project spells it: `createApp` takes the `conventions` of `fougere.config.ts`, so `Add a class named Mailer in fronds/shop/services/` follows a renamed directory.
- 1835e30: The scheme of `remote:` names the transport that carries the call: `@fougere/transport-http` registers `http`, `https` and `binding` (a Cloudflare service binding, `binding://CATALOG`), and `Transports.register('tcp', …)` adds another. A scheme nothing registered refuses the boot, naming the entry. `remoteTransport()` is gone from `@fougere/defaults`; `remoteTransport:` remains the host's way to replace the transport whole.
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
- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [fc35144]
- Updated dependencies [4c0ebd2]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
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
- Updated dependencies [2478927]
- Updated dependencies [9e6a63e]
- Updated dependencies [d179658]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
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
  - @fougere/compiler@0.32.0
  - @fougere/defaults@0.32.0
  - @fougere/schema@0.32.0
  - @fougere/adapter-graphql@0.32.0
  - @fougere/transport-http@0.32.0
  - @fougere/container@0.32.0
  - @fougere/adapter-memory@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/defaults@0.31.0-alpha.1
  - @fougere/transport-http@0.31.0-alpha.1
  - @fougere/adapter-graphql@0.31.0-alpha.1
  - @fougere/adapter-memory@0.31.0-alpha.1
  - @fougere/container@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1
  - @fougere/schema@0.31.0-alpha.1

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
  - @fougere/defaults@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0
  - @fougere/adapter-graphql@0.31.0-alpha.0
  - @fougere/adapter-memory@0.31.0-alpha.0
  - @fougere/transport-http@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-graphql@0.30.0-alpha.7
- @fougere/adapter-memory@0.30.0-alpha.7
- @fougere/adapter-rest@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/defaults@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7
- @fougere/transport-http@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-graphql@0.30.0-alpha.6
  - @fougere/adapter-memory@0.30.0-alpha.6
  - @fougere/adapter-rest@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6
  - @fougere/defaults@0.30.0-alpha.6
  - @fougere/transport-http@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.5
- @fougere/adapter-rest@0.30.0-alpha.5
- @fougere/container@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/defaults@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5
- @fougere/transport-http@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.4
- @fougere/adapter-rest@0.30.0-alpha.4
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
  - @fougere/adapter-memory@0.30.0-alpha.3
  - @fougere/adapter-rest@0.30.0-alpha.3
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
  - @fougere/adapter-memory@0.30.0-alpha.2
  - @fougere/adapter-rest@0.30.0-alpha.2
  - @fougere/container@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/adapter-memory@0.30.0-alpha.1
- @fougere/adapter-rest@0.30.0-alpha.1
- @fougere/container@0.30.0-alpha.1
- @fougere/core@0.30.0-alpha.1
- @fougere/defaults@0.30.0-alpha.1
- @fougere/schema@0.30.0-alpha.1
- @fougere/transport-http@0.30.0-alpha.1

## 0.30.0-alpha.0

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
  - @fougere/adapter-memory@0.30.0-alpha.0
  - @fougere/adapter-rest@0.30.0-alpha.0
  - @fougere/defaults@0.30.0-alpha.0
  - @fougere/transport-http@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0

## 0.29.0-alpha.3

### Minor Changes

- Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/defaults@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/adapter-rest@0.29.0-alpha.3
  - @fougere/adapter-memory@0.29.0-alpha.3
  - @fougere/transport-http@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/adapter-memory@0.29.0-alpha.2
- @fougere/adapter-rest@0.29.0-alpha.2
- @fougere/container@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/defaults@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2
- @fougere/transport-http@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/adapter-memory@0.29.0-alpha.1
  - @fougere/adapter-rest@0.29.0-alpha.1
  - @fougere/defaults@0.29.0-alpha.1
  - @fougere/transport-http@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- 1ea472e: An app reads the nearest `fougere.config.ts`, up from where it runs, and its host's options
  override it — a workspace's file and an app's are no longer folded into one (`loadCascadedConfig`
  is gone, `loadNearestConfig` and `configFileNear` take its place). The `Config` builtin is gone too:
  a value the app reads is an entity listed in `values:`, injected and judged at boot.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
- 487f25b: Who is signed in is an operation of the auth frond, `session.get`, answering the user a call
  carries or `null`; `useCurrentUser` and the server hydrations ask it through the call envelope, and
  an app with no auth answers nobody. `/_fougere/session`, Nuxt's `/api/me` and `sessionViewOf` are
  gone — the view used to strip a `passwordHash` field by name, which better-auth's user does not
  have. `sessionOf(fetcher)` and `sessionOn(app, state)` read it from a page and from a server.

### Patch Changes

- 2a6116c: `beside` is handed srvx's `NodeRequest` — read only as far as it is asked — instead of a copy of the
  Node request, and its answer is written by `sendNodeResponse`. The envelope stays read off the Node
  stream: through a Web `Request` a peer's call answered 29 % less. A POST that declares no body —
  what `curl -X POST` writes — reads as no body before its type is judged.
- 890af9b: `session.get` answers `{ user }`, `{ user: null }` when nobody is signed in — an answer, where a bare
  `null` read as a missing row and REST answered 404 for every anonymous caller.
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
  - @fougere/adapter-graphql@1.0.0-alpha.1
  - @fougere/adapter-rest@1.0.0-alpha.1
  - @fougere/defaults@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/transport-http@0.28.0-alpha.1
  - @fougere/adapter-memory@0.28.0-alpha.1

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
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/defaults@0.8.3-alpha.1
  - @fougere/adapter-memory@0.8.3-alpha.1
  - @fougere/adapter-rest@0.8.3-alpha.1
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
  - @fougere/adapter-memory@0.8.1-alpha.0
  - @fougere/adapter-rest@0.8.1-alpha.0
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

- c5f5791: A web host applies the config it read. `applyConfig` had one caller, `boot()`, and the
  front-end hosts reach `createApp` directly — so `logLevel:` was read and never acted on.
  Its default now keeps the level the process already has, instead of raising every caller
  to `debug`; and the Nuxt module says so when Nitro's console would drop that level.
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
  - @fougere/adapter-memory@0.8.0-alpha.0
  - @fougere/adapter-rest@0.8.0-alpha.0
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
- Updated dependencies
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1
  - @fougere/adapter-graphql@0.6.0-alpha.1
  - @fougere/adapter-rest@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1
  - @fougere/defaults@0.6.0-alpha.1
  - @fougere/adapter-memory@0.6.0-alpha.1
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

- ff3cab8: The published Nuxt module ships the runtime it points the host at.

  `src/runtime` sat outside the build because three of its files import `#imports`, so
  four released versions carried raw `.ts` and `nuxt dev` died in Rollup on the first
  file it bundled — reproducible in five minutes from `npm create fougere`, invisible to
  every check that reads the workspace, where pnpm links make `src/` and `dist/` alike.

  A shim states where Nuxt types its virtual barrel, and `pnpm facade:check` packs every
  package, scaffolds outside the workspace, installs the tarballs and boots: it fails on
  the four published versions and passes here.

  `@fougere/app` carried the repo's only hand-written @fougere range, `^0.3.0-alpha.0`,
  which semver does not satisfy with `0.4.0-alpha.0`.

- Updated dependencies [8f390d0]
- Updated dependencies [b1e1133]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
  - @fougere/adapter-memory@0.5.0
  - @fougere/core@0.5.0
  - @fougere/defaults@0.5.0
  - @fougere/container@0.5.0
  - @fougere/http@0.5.0
  - @fougere/schema@0.5.0
  - @fougere/adapter-graphql@0.5.0
  - @fougere/adapter-rest@0.5.0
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

- ff3cab8: The published Nuxt module ships the runtime it points the host at.

  `src/runtime` sat outside the build because three of its files import `#imports`, so
  four released versions carried raw `.ts` and `nuxt dev` died in Rollup on the first
  file it bundled — reproducible in five minutes from `npm create fougere`, invisible to
  every check that reads the workspace, where pnpm links make `src/` and `dist/` alike.

  A shim states where Nuxt types its virtual barrel, and `pnpm facade:check` packs every
  package, scaffolds outside the workspace, installs the tarballs and boots: it fails on
  the four published versions and passes here.

  `@fougere/app` carried the repo's only hand-written @fougere range, `^0.3.0-alpha.0`,
  which semver does not satisfy with `0.4.0-alpha.0`.

- Updated dependencies
- Updated dependencies [934d74d]
  - @fougere/core@0.5.0-alpha.1
  - @fougere/adapter-graphql@0.5.0-alpha.1
  - @fougere/adapter-rest@0.5.0-alpha.1
  - @fougere/container@0.5.0-alpha.1
  - @fougere/defaults@0.5.0-alpha.1
  - @fougere/http@0.5.0-alpha.1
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
  - @fougere/adapter-rest@0.2.0-alpha.2
  - @fougere/container@0.2.0-alpha.2
  - @fougere/core@0.2.0-alpha.2
  - @fougere/defaults@0.2.0-alpha.2
  - @fougere/http@0.2.0-alpha.2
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
  - @fougere/container@0.2.0-alpha.1
  - @fougere/core@0.2.0-alpha.1
  - @fougere/http@0.2.0-alpha.1
  - @fougere/runtime@0.2.0-alpha.1
  - @fougere/schema@0.2.0-alpha.1
  - @fougere/schema-rest@0.2.0-alpha.1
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
  - @fougere/http@0.2.0-alpha.0
  - @fougere/runtime@0.2.0-alpha.0
  - @fougere/schema@0.2.0-alpha.0
  - @fougere/schema-rest@0.2.0-alpha.0
  - @fougere/transport-http@0.2.0-alpha.0
