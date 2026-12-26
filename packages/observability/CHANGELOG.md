# @fougere/observability

## 0.41.0

### Minor Changes

- cf37b3c: `Fact<T>` is `Event<T>`: what `Emit<T>` announces is read under the word everybody uses. Replace `Fact` by `Event` in the imports and in the signatures; a file that also imports an entity named `Event` renames one of the two at the import.

  The word moves everywhere it was written: `facts` on the identity card is `events`, a binding is `{ kind: 'event', eventName }`, the refusal is `event-contract-ambiguous`. A card is written in format `1.0`, so a process of an earlier version and one of this version refuse each other: deploy them together, and run `fougere sync` again.

  What `app.observe` hands over is a `DispatchTransition` or a `DoorTransition`, where it was a `DispatchEvent` or a `DoorEvent`.

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/adapter-sql@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/adapter-sql@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [a61cfb5]
  - @fougere/core@0.39.0
  - @fougere/adapter-sql@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
- Updated dependencies [ffb6469]
  - @fougere/adapter-sql@0.38.0
  - @fougere/core@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/adapter-sql@0.37.0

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

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/adapter-sql@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/adapter-sql@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/adapter-sql@0.35.1

## 0.35.0

### Patch Changes

- Updated dependencies [1a6fc45]
- Updated dependencies [0abcedf]
- Updated dependencies [47fcbf1]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [3e37811]
  - @fougere/adapter-sql@0.35.0
  - @fougere/core@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
- Updated dependencies [afed316]
  - @fougere/core@0.34.0
  - @fougere/adapter-sql@0.34.0

## 0.33.0

### Minor Changes

- d92cc64: A failure has an id, the same in the log of every process it went through and in what the caller received: `#3fa9c1d2` in the logs, `id` on the error a page reads. It is written whole once, where it broke, and in one line without a stack elsewhere, where one bug behind another process used to print four stacks that nothing tied together.

  The id comes back with the error, so nothing is installed for it. `observability()` puts it on the span, as `fougere.failure`, and the panel's calls carry it. A refusal has none.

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
  - @fougere/adapter-sql@0.33.0

## 0.32.1

### Patch Changes

- c5f17eb: A process keeps nothing a caller invents. GraphQL builds the schema of each declared surface at boot, and `/graphql/<any other name>` is no request of its own, where each name built a schema and kept it for good; two types of one name refuse the boot on every surface. An operation asked of a frond in another process is no longer kept as a route, so an invented one takes no memory and is not listed among what the address serves. The ring of errors forgets a group it dropped, whose next error was never shown again; the metrics hold 2000 series and count the rest under `otel.metric.overflow`, as OpenTelemetry does; a read that leaves the page leaves no key behind. `schemaOf(app, surface)` throws on a surface no frond declares.
- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/adapter-sql@0.32.1

## 0.32.0

### Minor Changes

- e6b31be: A name says what it does. `FrondsStated`, `FrondStated` and `StatedFrond` are `FrondEntries`, `FrondEntry`
  and `KeyedFrondEntry`; `StatedOperation` is `StatementOperation`; `Carry` is `LineBuffer` (`lineBuffer` on
  `LoggerOptions`); `Hosting` is `RowHosts`; a seam is a host port (`HOST_PORTS`); `statedModules` is
  `configModules`; `BUILT` is `BUILD_DIRECTORY`. On the wire, `invocation.crossed` is `fromAnotherProcess`
  and `OperationContext.crosses` is `toAnotherProcess` — both ends move together. `FrondDescriptor.brought`
  is `fromExtension`, `CallRecord.verdict` is `status`, `state.forget(name)` is `state.delete(name)`, and a
  binding source states `bind(param)` where it stated `claim(param)`.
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

- 460a5ff: The errors and warnings of the CLI, the compiler, the adapters, the transport and the hosts say what is wrong and what to do, in plain words.
- 28e9ba0: `argumentText` writes an argument of a log line as text, and both the call panel and the OTLP log exporter read it — they wrote the same rule twice.
- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
- Updated dependencies [df73bcb]
- Updated dependencies [fde298a]
- Updated dependencies [5ccd265]
- Updated dependencies [dc92a2e]
- Updated dependencies [aea7c71]
- Updated dependencies [5865037]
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
- Updated dependencies [cf0fe1e]
- Updated dependencies [b4d449d]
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
- Updated dependencies [dc4d3ac]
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
- Updated dependencies [8044dcd]
- Updated dependencies [e0666d0]
- Updated dependencies [6516404]
- Updated dependencies [2d67956]
- Updated dependencies [640b512]
- Updated dependencies [1ea472e]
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
- Updated dependencies [460a5ff]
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
- Updated dependencies [b1b7ba4]
- Updated dependencies [a6ea665]
- Updated dependencies [2478927]
- Updated dependencies [d179658]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [28e9ba0]
- Updated dependencies [830a007]
- Updated dependencies [da26057]
- Updated dependencies [d4eab03]
- Updated dependencies [081f171]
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
- Updated dependencies [cc5048d]
- Updated dependencies [ae49d25]
- Updated dependencies [b3212a4]
- Updated dependencies [8ac4b4c]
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
  - @fougere/adapter-sql@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/adapter-sql@0.31.0-alpha.1
- @fougere/core@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/adapter-sql@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-sql@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-sql@0.30.0-alpha.6

## 0.30.0-alpha.5

## 0.30.0-alpha.4

## 0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- 28e9ba0: `argumentText` writes an argument of a log line as text, and both the call panel and the OTLP log exporter read it — they wrote the same rule twice.

## 0.30.0-alpha.1

## 0.30.0-alpha.0

## 0.29.0-alpha.3

## 0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Released with every other package, so a project scaffolded at this version finds all of them.

## 0.28.0-alpha.2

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

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/core@0.9.0-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/core@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/core@0.8.2-alpha.0

## 0.7.0-alpha.0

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
