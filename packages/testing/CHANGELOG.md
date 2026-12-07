# @fougere/testing

## 0.31.0-alpha.1

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/app@0.31.0-alpha.1
  - @fougere/defaults@0.31.0-alpha.1
  - @fougere/observability@0.31.0-alpha.1
  - @fougere/transport-http@0.31.0-alpha.1
  - @fougere/adapter-graphql@0.31.0-alpha.1
  - @fougere/adapter-memory@0.31.0-alpha.1
  - @fougere/adapter-rest@0.31.0-alpha.1
  - @fougere/adapter-sql@0.31.0-alpha.1
  - @fougere/container@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1
  - @fougere/schema@0.31.0-alpha.1

## 0.31.0-alpha.0

### Minor Changes

- 954f02e: Where a frond runs is `processes:` in `fougere.config.ts`: each process with its `url` and the fronds it runs, `{ blog: { url: 'http://127.0.0.1:4100', fronds: ['blog'] } }`. An app is every frond `processes:` places nowhere, and starts with no name; a process starts with `fougere serve <process>` or `fougere dev <process>`. A process naming a frond the project does not have refuses to start. `remote:` on a `fronds:` entry, `only:` on `bootApp` and `FOUGERE_FRONDS` are gone.

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/defaults@0.31.0-alpha.0
  - @fougere/app@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0
  - @fougere/adapter-graphql@0.31.0-alpha.0
  - @fougere/adapter-memory@0.31.0-alpha.0
  - @fougere/adapter-rest@0.31.0-alpha.0
  - @fougere/adapter-sql@0.31.0-alpha.0
  - @fougere/observability@0.31.0-alpha.0
  - @fougere/transport-http@0.31.0-alpha.0
  - @fougere/container@0.31.0-alpha.0
  - @fougere/schema@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/adapter-graphql@0.30.0-alpha.7
- @fougere/adapter-sql@0.30.0-alpha.7
- @fougere/app@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/container@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7
- @fougere/defaults@0.30.0-alpha.7
- @fougere/observability@0.30.0-alpha.7
- @fougere/schema@0.30.0-alpha.7
- @fougere/transport-http@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/adapter-graphql@0.30.0-alpha.6
  - @fougere/adapter-sql@0.30.0-alpha.6
  - @fougere/app@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6
  - @fougere/defaults@0.30.0-alpha.6
  - @fougere/observability@0.30.0-alpha.6
  - @fougere/transport-http@0.30.0-alpha.6
  - @fougere/container@0.30.0-alpha.6
  - @fougere/schema@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/app@0.30.0-alpha.5
- @fougere/compiler@0.30.0-alpha.5
- @fougere/container@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5
- @fougere/defaults@0.30.0-alpha.5
- @fougere/schema@0.30.0-alpha.5
- @fougere/transport-http@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/app@0.30.0-alpha.4
- @fougere/compiler@0.30.0-alpha.4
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
  - @fougere/app@0.30.0-alpha.3
  - @fougere/compiler@0.30.0-alpha.3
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
  - @fougere/app@0.30.0-alpha.2
  - @fougere/compiler@0.30.0-alpha.2
  - @fougere/container@0.30.0-alpha.2
  - @fougere/schema@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- cfaa0bf: `testApp()` no longer loads `@fougere/adapter-sql`: a project's config imports the adapter it names, and only `statementsOf` needs it. A required peer that yarn 4 does not install stopped a new project's `yarn test`.
  - @fougere/app@0.30.0-alpha.1
  - @fougere/compiler@0.30.0-alpha.1
  - @fougere/container@0.30.0-alpha.1
  - @fougere/core@0.30.0-alpha.1
  - @fougere/defaults@0.30.0-alpha.1
  - @fougere/schema@0.30.0-alpha.1
  - @fougere/transport-http@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.

### Patch Changes

- Updated dependencies [4c0ebd2]
- Updated dependencies [aa2be0c]
- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [85aff54]
- Updated dependencies [2d67956]
- Updated dependencies [c5c3105]
- Updated dependencies [2d67956]
- Updated dependencies [85aff54]
  - @fougere/schema@0.30.0-alpha.0
  - @fougere/core@0.30.0-alpha.0
  - @fougere/compiler@0.30.0-alpha.0
  - @fougere/app@0.30.0-alpha.0
  - @fougere/defaults@0.30.0-alpha.0
  - @fougere/transport-http@0.30.0-alpha.0
  - @fougere/container@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @fougere/schema@0.29.0-alpha.3
  - @fougere/defaults@0.29.0-alpha.3
  - @fougere/core@0.29.0-alpha.3
  - @fougere/app@0.29.0-alpha.3
  - @fougere/compiler@0.29.0-alpha.3
  - @fougere/transport-http@0.29.0-alpha.3
  - @fougere/container@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/app@0.29.0-alpha.2
- @fougere/compiler@0.29.0-alpha.2
- @fougere/container@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2
- @fougere/defaults@0.29.0-alpha.2
- @fougere/schema@0.29.0-alpha.2
- @fougere/transport-http@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- 0a4dce7: `testApp()` keeps a project's rows the way the project does: one naming no source is tested in memory, and no longer needs a SQLite driver it never installed — the starter's own boot test failed on every new project. The starter's vitest config lives in `tests/`, beside the test it runs.
- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/app@0.29.0-alpha.1
  - @fougere/compiler@0.29.0-alpha.0
  - @fougere/defaults@0.29.0-alpha.1
  - @fougere/transport-http@0.29.0-alpha.1

## 0.28.0-alpha.2

### Patch Changes

- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- d4eab03: Two fronds may each declare an entity of one name: in one source they are two views of one table, its
  union, each reading and writing its own fields; a field declared two ways refuses the boot
  (`table-contradicted`). A GraphQL type is named after its frond first — `BlogPost`, `BlogPostList`,
  `CreateBlogPostInput` — always, so two fronds' `Author` are two types; root fields keep their names.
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
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/adapter-graphql@1.0.0-alpha.1
  - @fougere/defaults@1.0.0-alpha.1
  - @fougere/schema@0.28.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/transport-http@0.28.0-alpha.1
  - @fougere/observability@1.0.0-alpha.1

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
  - @fougere/app@0.8.3-alpha.1
  - @fougere/compiler@1.0.0-alpha.1
  - @fougere/defaults@0.8.3-alpha.1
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
  - @fougere/app@0.8.1-alpha.0
  - @fougere/defaults@0.8.1-alpha.0
  - @fougere/transport-http@0.8.1-alpha.0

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
  - @fougere/defaults@0.8.0-alpha.0
  - @fougere/app@0.8.0-alpha.0
  - @fougere/transport-http@0.8.0-alpha.0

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
  - @fougere/adapter-graphql@0.6.0-alpha.1
  - @fougere/core@0.6.0-alpha.1
  - @fougere/defaults@0.6.0-alpha.1
  - @fougere/app@0.6.0-alpha.1
  - @fougere/transport-http@0.6.0-alpha.1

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
  - @fougere/defaults@0.5.0
  - @fougere/app@1.0.0
  - @fougere/container@0.5.0
  - @fougere/schema@0.5.0
  - @fougere/adapter-graphql@0.5.0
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

- Updated dependencies
- Updated dependencies [934d74d]
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0-alpha.1
  - @fougere/adapter-graphql@0.5.0-alpha.1
  - @fougere/app@1.0.0-alpha.1
  - @fougere/container@0.5.0-alpha.1
  - @fougere/defaults@0.5.0-alpha.1
  - @fougere/schema@0.5.0-alpha.1
  - @fougere/transport-http@0.5.0-alpha.1
