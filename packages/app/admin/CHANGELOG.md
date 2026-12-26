# @fougere/admin

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/app@0.41.0
  - @fougere/schema@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/app@0.40.0
  - @fougere/schema@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [84a1870]
- Updated dependencies [a61cfb5]
  - @fougere/app@0.39.0
  - @fougere/core@0.39.0
  - @fougere/schema@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/app@0.38.0
  - @fougere/core@0.38.0
  - @fougere/schema@0.38.0

## 0.37.0

### Minor Changes

- 21232e2: **The admin panel shows rows as one looks for them**, and still reads all of it off the code.

  - The resources of a frond hang from its name, in the menu and on the home page, and the title says where you are: `Shop / Orders`.
  - A list opens on the newest row, where there is a `created()`. A reference is filtered beside the search, and no longer sorts by a key nobody sees.
  - A row opens on its name, whose it is, where it stands and how much; an action recalls them. The identifier is at the bottom, to copy.
  - Rows are added from the row they belong to, and lead back to it. Those with no text of their own leave the menu: `hidden: false` puts them back.
  - Names are plural, choices are in words, amounts line up, and a day has no hour.
  - A form left with changes asks first, a phone shows whose each row is, and the dark theme is dark everywhere.

  For whoever draws a field with `renderers`: what a resource shows is `resource.list` and `resource.page`, their columns under `all`, where it was `columns` and `details`.

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/app@0.37.0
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

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/app@0.36.0
  - @fougere/schema@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/app@0.35.2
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
  - @fougere/core@0.35.1
  - @fougere/app@0.35.1
  - @fougere/schema@0.35.1

## 0.35.0

### Minor Changes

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

- 66eec30: - `new EntityForm(Product)` is the form an entity gives: `fields`, `opening(initial)`, `payload(values)`, `validate(values)` and `errorsIn(failure)` are what `formFieldsOf`, `openingOf`, `payloadOf` and `errorsByField` were. `new EntityTable(Product).columns` replaces `tableColumnsOf`.
  - A host of your own is written with `FacadeOperation`, `mountedReads`, `ResultPage`, `Choices` and `CurrentSession`, from `@fougere/app/client`; `new AppClient(fetcher).send(call, input)` is what `sendCall` was. A facade is named by the module the scan writes, by `facade('post')` or by `facadeOf(Post)`: a hook handed the class itself, or a bare address, from JavaScript no longer answers.
  - `useFormFor`, `useQuery`, `useCommand`, `useCurrentUser` and `configureFougere` change nothing.
- Updated dependencies [66eec30]
- Updated dependencies [47fcbf1]
- Updated dependencies [cd585d3]
- Updated dependencies [e5c43bc]
- Updated dependencies [78b58d3]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
  - @fougere/app@0.35.0
  - @fougere/core@0.35.0
  - @fougere/schema@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/app@0.34.0
  - @fougere/schema@0.34.0

## 0.33.0

### Patch Changes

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
  - @fougere/app@0.33.0
  - @fougere/schema@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/app@0.32.1
  - @fougere/schema@0.32.1

## 0.32.0

### Minor Changes

- 54239a8: A source is handed its entities, not the app: `SourceView` is the schemas it holds by name,
  and the names another source holds. `sourceViewOf(fronds, holds?)` builds it.

  `generateSQL`, `autoMigrate`, `migrate`, `pendingOf`, `desiredTables` and `toTables` take that
  view — `generateSQL(sourceViewOf(app.fronds))` where it was `generateSQL(app)`. `AppLike` and
  `FrondLike` are gone.

  `FormEntity` was another name for `SchemaView`, which `@fougere/app` now exports under its own.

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

- 54239a8: An entity class, whichever its fields, is `Entity` — a schema that can be built.
  `EntityConstructor` is gone, and so are the copies that stood for it: graphql's `EntityClass`,
  duckdb's `ShapeClass`, better-auth's `LiveEntity`. The casts between them fall.
  `OperationOverride.handler` is a `Ctor`: a handler is not an entity.

  `FieldExtension` and the `restated` change follow the registered axes, so a fourth axis is
  typed on a card and in a diff. The card envelope and the `unique`/`index` pair have one
  owner. A call's `state` is a schema extended by each extension that declares it.

- 54239a8: An operation's words are written once: `OPERATION_KINDS`, `CARDINALITIES` and `PLACEMENTS`,
  each with its type, where `'query' | 'command'` was spelled ten times and the cardinality three.
  `CardOp` and `frond.config.ts`'s overrides derive from `OperationContract` and
  `OperationOverride` instead of restating them.

  An op's placement is flat — `op.frond`, `op.placement`, `op.remote` — where it was
  `op.placement.runtime`, and `reach.fronds[]` says `placement` too. `fougere explain --json`
  follows.

  `fougere sync` writes the same refusals a scan does, the framework's included: one `codesOf`
  for both. `@fougere/adapter-graphql` depends on `@fougere/core` and reads its types.

### Patch Changes

- ad92778: Over a table two fronds declare, `Together` reads and writes through the view of the frond that opens it, where it took the union of the table: a field its frond requires is required, a field only the other frond declares is refused. A frond with no view takes the one this process holds, or the whole table. A delete inside a frame reads the whole table, so a `set null` declared by the other view is carried out. The admin reads a resource's rows in its own frond first.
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
- Updated dependencies [9421d26]
- Updated dependencies [a281929]
- Updated dependencies [54239a8]
- Updated dependencies [b666ad8]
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
- Updated dependencies [c3da0be]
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
- Updated dependencies [890af9b]
- Updated dependencies [5865037]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [a6b601b]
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
- Updated dependencies [487f25b]
- Updated dependencies [4287ac9]
- Updated dependencies [b1b7ba4]
  - @fougere/core@0.32.0
  - @fougere/schema@0.32.0
  - @fougere/app@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- @fougere/app@0.31.0-alpha.1
- @fougere/core@0.31.0-alpha.1
- @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/app@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/app@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/app@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/app@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/app@0.30.0-alpha.4
- @fougere/core@0.30.0-alpha.4
- @fougere/schema@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/app@0.30.0-alpha.3
  - @fougere/schema@0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/app@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/app@0.30.0-alpha.1
- @fougere/core@0.30.0-alpha.1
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
  - @fougere/app@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/app@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/app@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/app@0.29.0-alpha.1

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
- Updated dependencies [49cbfde]
- Updated dependencies [6d694d1]
- Updated dependencies [5f1c3ca]
- Updated dependencies [2a6116c]
- Updated dependencies [5f1c3ca]
- Updated dependencies [d7cde0c]
- Updated dependencies [c3da0be]
- Updated dependencies [57ddbb7]
- Updated dependencies [9e17181]
- Updated dependencies [890af9b]
- Updated dependencies [a6b601b]
- Updated dependencies [d4eab03]
- Updated dependencies [6b84cec]
- Updated dependencies [87a261d]
- Updated dependencies [f7ccbed]
- Updated dependencies [487f25b]
  - @fougere/core@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/app@1.0.0-alpha.1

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
  - @fougere/app@0.8.3-alpha.1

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
  - @fougere/app@0.8.1-alpha.0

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
  - @fougere/app@0.8.0-alpha.0

## 0.7.0-alpha.0

### Patch Changes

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
  - @fougere/app@0.6.0-alpha.1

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

### Patch Changes

- Updated dependencies [8f390d0]
- Updated dependencies [b1e1133]
- Updated dependencies [5076973]
- Updated dependencies [cf5b52e]
- Updated dependencies [8f21270]
- Updated dependencies [6f08e19]
- Updated dependencies [934d74d]
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0
  - @fougere/app@0.35.0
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
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/schema@0.5.0-alpha.1
