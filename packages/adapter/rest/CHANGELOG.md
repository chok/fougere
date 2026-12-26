# @fougere/schema-rest

## 0.41.0

### Patch Changes

- 87b0d87: The class that stands in front of a port is called a wrapper, where it was called a link: port, realization, wrapper. Nothing changes in the code that writes one, `implements Partial<Payment>` and an `inner`.

  Two refusals change their code: `link-unreached` is `wrapper-unreached`, and `door-link-unknown-op` is `door-wrapper-unknown-op`.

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

- 2774920: Next 16: a production page that uses a form loads, and its form submits. The first failed on `canonicalRecord is not defined`, the second called `cX.create`, the name the build had given to `Post`. `next build` passes with a page that calls `invoke`, which runs for each visitor. A session nothing can read is refused as an outage, where the visitor was taken for nobody. Next 15 finds the fronds of the project in development.

  In development, Next, React, SvelteKit and every host on Vite serve what a changed file says and a frond written since, without a restart. A React app on Vite alone answers REST and GraphQL there.

  The terminal of `@fougere/oclif` updates a row (`product:update <id> --cents 950`), prints an operation that answers a text, takes a parameter named `user`, a list (`--tags a --tags b`), a `--no-` for what is on by default, a reference, and how a list is paged, sorted and filtered. `fougere call --help` shows these too. A choice is now a flag: `item:sort --by date`.

  `entityNamesIn` of `@fougere/vite` is gone: `new HostedProject(root).entityNames(conventions)` of `@fougere/app/project`. `nextConfigOf` of `@fougere/next/config` is gone too.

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

- f25f575: `servedSurfaces(frond, handler)` and `isScanned(frond)` are gone: a frond of `app.fronds` is a `Frond`, which answers `frond.surfacesOf(handler)` and `frond.isScanned()`. `Fronds.list(descriptors)` makes one from a descriptor. `presentedFields(frond, presenter)` is `new PresentedFields(frond, presenter).names`, and `basesOf(providers, isAnswered)` of `@fougere/core/descriptor` is `new PortCandidates(providers, isAnswered)`. `release(entity, key, releasing, visited, row)` is `new Release(releasing, entity, key, visited).run(row)`, and `releasing(rowHosts)` is no longer exported: ask for `Releasing` in a constructor. In `@fougere/core/node`, `contractOf(name, operation, collected)` is `new WrittenOperation(name, operation, collected).contract()`, and `bodiesOf(params, collected)` its `bodies()`.
- 570e38f: A method answering `Promise<void>` answers `204` on REST, and OpenAPI says so. In a handler named after an entity it answered `200` with `null`.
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

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/http@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- aea7c71: What stands around a REST request is a link in front of `Rest`, the port REST's door declares
  (`ProtocolType.port`): `implements Partial<Rest>` around every route of a frond, `extends Rest<PostHandler>`
  with `super(inner)` around one handler's, one method per op. A refusal at a door is an answer, so a link
  outside it still decorates it. A port with a subject is keyed as written — `Rest<PostHandler>` — which no
  class name can take, and the scan reads it on every side. `DoorMiddleware`, `RestMiddleware()`, the
  `middlewares/` directory and the `middlewares:` order are gone.
- 0361660: Every parameter is judged by its type. `string` let an object through, `null` too; a call from another frond was not checked at all for a plain `number` or `boolean`; `sort: 'date' | 'title'` took any word, and `tags: string[]` a single text. All the refusals of a call come together. A binding written by hand states `shape: { type: 'number' }` in place of `coerce: 'number'`, and a choice of words is `oneOf('date', 'title')`. OpenAPI publishes the rules of a parameter, and a key repeated in a query is a list.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
- 54239a8: An operation's words are written once: `OPERATION_KINDS`, `CARDINALITIES` and `PLACEMENTS`,
  each with its type, where `'query' | 'command'` was spelled ten times and the cardinality three.
  `CardOp` and `frond.config.ts`'s overrides derive from `OperationContract` and
  `OperationOverride` instead of restating them.

  An op's placement is flat — `op.frond`, `op.placement`, `op.remote` — where it was
  `op.placement.runtime`, and `reach.fronds[]` says `placement` too. `fougere explain --json`
  follows.

  `fougere sync` writes the same refusals a scan does, the framework's included: one `codesOf`
  for both. `@fougere/adapter-graphql` depends on `@fougere/core` and reads its types.

- 0fff788: Breaking. `db:` is gone: `sources:` names every place rows live, and the entry listing no `entities` holds the rest. An entry names its engine with `type:` — `sqlite` by default, `pg`, `mysql`, `mssql`, `d1`, `file`, `memory` — and `dialect` and `source:` are gone. Nothing is imported for the app: a config imports `@fougere/adapter-sql` (and `-file`, `-memory`), and that import is what makes a type available and writable; `@fougere/adapter-sql/sqlite` is gone, the entry loads on any runtime. `adapters: { rest: true }` becomes `protocols: { rest: {} }` with `import '@fougere/adapter-rest'`; naming a protocol nothing imported refuses the boot.
- ecc0021: The REST route of an operation is read off its contract. `update` answers `PATCH` (a `PUT` there answers `405`), an op taking `Partial<Post>` or only fields of the row it points at is a `PATCH` with those fields in the body, one taking a whole `Post` a `PUT`, and anything else a `POST`. A URL is three parts, each said by its owner: `protocols: { rest: { prefix } }` in `fougere.config.ts`, the frond's name (or `protocols: { rest: { path } }` in its `frond.config.ts`), then the op. A server calling `generateRoutes` now answers `/api/<frond>/posts`, like the web hosts.

  Breaking: `operations:` in `frond.config.ts` is keyed `'<address>.<op>'` — `{ 'cart.total': { kind: 'query' } }`; a bare name is refused with the keys it could have been. `generateRoutes` loses its `prefix` and `overrides` options and `rest()` its mount path: the prefix comes from `fougere.config.ts`, which may name an op's route only for a frond with no sources in the project.

  `Verbs.register('total', 'query')` in a frond's `vocabulary/` teaches a verb once, and the refusal of an op whose kind nothing tells gives the three lines that would settle it. A written scan or statement keeps `operations:` and `pipes:`, and a view derived from an entity as its cut.

- b1b7ba4: Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.

### Patch Changes

- 0275bea: A list over GraphQL takes its filters as arguments, one value per field of its rows, and how it is paged and sorted in `pagination` — `posts(status: published, pagination: { limit: 10 })` — as REST reads `?status=published&limit=10`. `posts(limit: 10)` is now `posts(pagination: { limit: 10 })`. The OpenAPI document lists both: the options of a list (`limit`, `orderBy`…) and the fields it filters by. The fields are core's `criteriaOf`.
- cf0fe1e: An adapter states in its `package.json` (`sideEffects`) the entry an app imports for its effect and
  the file that registers, so a bundler keeps `import '@fougere/adapter-sql'`. `@fougere/nuxt` no longer
  reads the config with TypeScript to keep it, and `packagesImportedBy` is gone. A third party's adapter
  states its own `sideEffects`.
- 5ccd265: An object type written in a signature is judged like an entity: `send(input: { email: Member['email']; role: 'reader' | 'writer'; until?: Date })` refuses a missing `email`, an unknown property and a role out of the union, and hands `until` over as a `Date`. It reached the method as it was sent. One that holds something JSON cannot carry is still not checked, and the scan now says so (`input-unchecked`). OpenAPI names it after its operation, `SendInput`.

  A `fougere` command refuses a flag it does not have, `fougere check --zut`, where it ignored it.

- ce47dae: OpenAPI publishes the answer of an operation no entity describes, a text or a number at `200`, where it said `204`. REST answers `204` for a method that answers nothing (`void`), where it sent `200` and `null`; a method answering `null` still sends it. An input may be an `interface`, what it extends and its type parameters included; a type that holds itself is not checked, and the scan says so.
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

### Minor Changes

- Breaking: `VALIDATION_FAILED` answers 422, as RFC 9110 has it for a well-formed body the server refuses. A REST list reads its page and its filters off the query string (`?limit=20&name=Bob`), `json(Entity)` refuses a key the entity does not declare, and a route with no prefix and no frond segment answers. Writes return their row in the same statement, a presenter does not compute a field the answer already carries, and an operation builds no event nobody observes.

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

- aea7c71: What stands around a REST request is a link in front of `Rest`, the port REST's door declares
  (`ProtocolType.port`): `implements Partial<Rest>` around every route of a frond, `extends Rest<PostHandler>`
  with `super(inner)` around one handler's, one method per op. A refusal at a door is an answer, so a link
  outside it still decorates it. A port with a subject is keyed as written — `Rest<PostHandler>` — which no
  class name can take, and the scan reads it on every side. `DoorMiddleware`, `RestMiddleware()`, the
  `middlewares/` directory and the `middlewares:` order are gone.

### Minor Changes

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
- Updated dependencies
- Updated dependencies
- Updated dependencies [7376ae7]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [47513d2]
  - @fougere/schema@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1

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

- Updated dependencies [8f390d0]
- Updated dependencies [b1e1133]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
  - @fougere/core@0.5.0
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

- Updated dependencies
- Updated dependencies [934d74d]
  - @fougere/core@0.5.0-alpha.1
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
  - @fougere/core@0.2.0-alpha.2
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
  - @fougere/core@0.2.0-alpha.1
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
  - @fougere/core@0.2.0-alpha.0
  - @fougere/http@0.2.0-alpha.0
  - @fougere/schema@0.2.0-alpha.0

## 0.1.0-alpha.0

### Minor Changes

- cf5b52e: Apply decoded inputs and declared outputs at the facade boundary, harden public transports,
  correct HTTP and GraphQL semantics, and make scaffolds and published artifacts reproducible.

### Patch Changes

- Updated dependencies [cf5b52e]
  - @fougere/core@0.1.0-alpha.0
  - @fougere/http@0.1.0-alpha.0
  - @fougere/schema@0.1.0-alpha.0
