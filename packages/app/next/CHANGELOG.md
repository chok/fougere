# @fougere/next

## 0.41.0

### Patch Changes

- Updated dependencies [cf37b3c]
- Updated dependencies [87b0d87]
  - @fougere/core@0.41.0
  - @fougere/compiler@0.41.0
  - @fougere/app@0.41.0

## 0.40.0

### Patch Changes

- Updated dependencies [ffa0bc2]
  - @fougere/core@0.40.0
  - @fougere/app@0.40.0
  - @fougere/compiler@0.40.0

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

- Updated dependencies [920b1ce]
- Updated dependencies [2774920]
- Updated dependencies [84a1870]
- Updated dependencies [a61cfb5]
  - @fougere/app@0.39.0
  - @fougere/compiler@0.39.0
  - @fougere/core@0.39.0

## 0.38.0

### Patch Changes

- Updated dependencies [02a30fd]
- Updated dependencies [06658c0]
- Updated dependencies [17346b8]
  - @fougere/app@0.38.0
  - @fougere/core@0.38.0
  - @fougere/compiler@0.38.0

## 0.37.0

### Patch Changes

- Updated dependencies [c8cb3a3]
- Updated dependencies [cc5b6f5]
  - @fougere/core@0.37.0
  - @fougere/app@0.37.0
  - @fougere/compiler@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [bdf1e82]
- Updated dependencies [efde83b]
- Updated dependencies [1bc0272]
  - @fougere/core@0.36.0
  - @fougere/app@0.36.0
  - @fougere/compiler@0.36.0

## 0.35.2

### Patch Changes

- Updated dependencies [9f2bcf9]
  - @fougere/core@0.35.2
  - @fougere/compiler@0.35.2
  - @fougere/app@0.35.2

## 0.35.1

### Patch Changes

- Updated dependencies [93fa8b3]
  - @fougere/core@0.35.1
  - @fougere/app@0.35.1
  - @fougere/compiler@0.35.1

## 0.35.0

### Patch Changes

- 66eec30: - `new EntityForm(Product)` is the form an entity gives: `fields`, `opening(initial)`, `payload(values)`, `validate(values)` and `errorsIn(failure)` are what `formFieldsOf`, `openingOf`, `payloadOf` and `errorsByField` were. `new EntityTable(Product).columns` replaces `tableColumnsOf`.
  - A host of your own is written with `FacadeOperation`, `mountedReads`, `ResultPage`, `Choices` and `CurrentSession`, from `@fougere/app/client`; `new AppClient(fetcher).send(call, input)` is what `sendCall` was. A facade is named by the module the scan writes, by `facade('post')` or by `facadeOf(Post)`: a hook handed the class itself, or a bare address, from JavaScript no longer answers.
  - `useFormFor`, `useQuery`, `useCommand`, `useCurrentUser` and `configureFougere` change nothing.
- Updated dependencies [66eec30]
- Updated dependencies [47fcbf1]
- Updated dependencies [cd585d3]
- Updated dependencies [3090439]
- Updated dependencies [e5c43bc]
- Updated dependencies [bf88f0c]
- Updated dependencies [a85bc9d]
- Updated dependencies [2e0175c]
- Updated dependencies [0e29cf9]
- Updated dependencies [93200b3]
  - @fougere/app@0.35.0
  - @fougere/core@0.35.0
  - @fougere/compiler@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [b51d610]
  - @fougere/core@0.34.0
  - @fougere/app@0.34.0
  - @fougere/compiler@0.34.0

## 0.33.0

### Minor Changes

- 21cc1fd: - **A session expires.** After 30 days without a visit, or after `session: { maxAge }` seconds; the rows go as new sessions open. `stateSession` gains an `expiresAt` column: run `fougere migrate --apply`. A row written before and never visited again keeps no date, and is yours to delete.
  - **`fougere serve blog` listens on the port of its `url` only when that `url` is on this machine.** Behind a proxy it listens on `PORT`, else 4100. An `https://` url used to mean port 443.
  - **`fougere serve --host 0.0.0.0`** listens beyond this machine, which a container of its own needs. It refuses to start without `FOUGERE_ROOT_KEY`: any caller would be trusted.
  - **GraphQL answers an app that serves commands alone**, with one query field named `_empty`.
  - **Observability loads on a Cloudflare Worker with no `flushMs: 0`**: the timer the runtime refuses at load is set at the first line sent.
  - **`@fougere/vite` and `@fougere/next` read `conventions:`.** `withFougere(config)` now answers a promise, which Next awaits.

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
  - @fougere/compiler@0.33.0
  - @fougere/app@0.33.0

## 0.32.1

### Patch Changes

- Updated dependencies [c5f17eb]
  - @fougere/core@0.32.1
  - @fougere/app@0.32.1
  - @fougere/compiler@0.32.1

## 0.32.0

### Minor Changes

- fc35144: A Vite or Next build writes `.fougere/fronds.generated.ts` beside its facade, and a server whose
  install left the compiler out — a production install, the starters list it as a dev dependency —
  boots from it instead of scanning. Measured on `demos/react-router-blog`: built, compiler removed,
  `react-router-serve` answers.
- cc5048d: `fougere new` writes the project for the package manager that ran it — npm, pnpm, bun or yarn 4 — read
  off `npm create`, `pnpx`, `bunx` or `yarn dlx`, then off the project it is created in, asked when nothing
  says, `--package-manager` to state it. Its scripts, its workspace file and its build permissions are that
  tool's own. The workspace holds the apps alone (`"workspaces": ["apps/*"]`): a frond has no
  `package.json`, and no `workspace:*` names one. `@fougere/cli/package-manager` exports what each tool says for a gesture — install, add, run, create —
  reading no disk.
- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- cc5048d: `@fronds/<name>` resolves by the `paths` of `@fougere/core/tsconfig` — `fronds/<name>`, then
  `.fougere/remotes/<name>` — on every host, so a frond created while a dev server runs answers at its first
  import, with no install. A frond named apart from its directory is a `paths` entry of
  `fronds/tsconfig.json`: `fougere.frond` in a `package.json` is no longer read. `fougere sync` writes no
  `package.json`. `fougereTest()` returns a promise, and resolves `@fronds/<name>` in a test.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.
- 487f25b: Who is signed in is an operation of the auth frond, `session.get`, answering the user a call
  carries or `null`; `useCurrentUser` and the server hydrations ask it through the call envelope, and
  an app with no auth answers nobody. `/_fougere/session`, Nuxt's `/api/me` and `sessionViewOf` are
  gone — the view used to strip a `passwordHash` field by name, which better-auth's user does not
  have. `sessionOf(fetcher)` and `sessionOn(app, state)` read it from a page and from a server.

### Patch Changes

- 10ba4e0: A Nuxt build counts a relative source path from the directory its server starts in — a build runs
  elsewhere, and an image refused on `mkdir '/repo/site/.data'` while its volume sat at `/app/.data`;
  `nuxt dev` keeps the project's root. `RUNTIME_PACKAGES` moves to `@fougere/core/node`, so
  `next.config` no longer loads the compiler at `next start`. The statement writes error codes as
  `ErrorCode` members, so a host that type-checks it — Next does — accepts it.
- 0b09280: `next start` no longer scans: `withFougere` is a function of Next's phase and writes nothing when a
  production server starts, and a production boot (`NODE_ENV=production`) reads the statement its build
  wrote, whether the compiler is installed or not. `@fougere/next` and `@fougere/vite` take the compiler as
  an optional peer. Measured on an installed app: no module of the compiler or of TypeScript loads.
- 88a9890: An app's starter no longer installs `better-sqlite3` and `kysely`. A project keeps its rows in memory until it names a source, and the project that names one installs `@fougere/adapter-sql` and its driver.
- 3028713: The starters that scan state `@fougere/compiler`, which the hosts no longer bring: a dev dependency
  for Nuxt, which scans at build, and a dependency for Next, React and SvelteKit, whose server scans
  when it boots.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
- c5c3105: `writeDerived(root)` writes the statement, the facade and the names from one scan, each file renamed into place. Vite and Next call it rather than each holding a copy.
- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.
- Updated dependencies [0550658]
- Updated dependencies [4e18215]
- Updated dependencies [10ba4e0]
- Updated dependencies [1fb064c]
- Updated dependencies [f1d2704]
- Updated dependencies [863d883]
- Updated dependencies [fde298a]
- Updated dependencies [5ccd265]
- Updated dependencies [dc92a2e]
- Updated dependencies [aea7c71]
- Updated dependencies [5865037]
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
- Updated dependencies [00b592c]
- Updated dependencies [b754a83]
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
- Updated dependencies [8044dcd]
- Updated dependencies [e0666d0]
- Updated dependencies [6516404]
- Updated dependencies [2d67956]
- Updated dependencies [640b512]
- Updated dependencies [1ea472e]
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
- Updated dependencies [460a5ff]
- Updated dependencies [5865037]
- Updated dependencies [c3da0be]
- Updated dependencies [59f4fff]
- Updated dependencies [a12e105]
- Updated dependencies [57ddbb7]
- Updated dependencies [7459228]
- Updated dependencies [e9a8641]
- Updated dependencies [9e17181]
- Updated dependencies [cc5048d]
- Updated dependencies [6743c50]
- Updated dependencies [999fe55]
- Updated dependencies [9d24851]
- Updated dependencies [2478927]
- Updated dependencies [d179658]
- Updated dependencies [890af9b]
- Updated dependencies [5865037]
- Updated dependencies [89f9c87]
- Updated dependencies [525b53e]
- Updated dependencies [a6b601b]
- Updated dependencies [28e9ba0]
- Updated dependencies [c5c3105]
- Updated dependencies [2d67956]
- Updated dependencies [da26057]
- Updated dependencies [d4eab03]
- Updated dependencies [081f171]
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
  - @fougere/compiler@0.32.0
  - @fougere/app@0.32.0

## 0.31.0-alpha.1

### Patch Changes

- Updated dependencies [b754a83]
  - @fougere/compiler@0.31.0-alpha.1
  - @fougere/app@0.31.0-alpha.1
  - @fougere/core@0.31.0-alpha.1

## 0.31.0-alpha.0

### Patch Changes

- Updated dependencies [31b9608]
- Updated dependencies [954f02e]
- Updated dependencies [640b512]
  - @fougere/core@0.31.0-alpha.0
  - @fougere/app@0.31.0-alpha.0
  - @fougere/compiler@0.31.0-alpha.0

## 0.30.0-alpha.7

### Patch Changes

- @fougere/app@0.30.0-alpha.7
- @fougere/compiler@0.30.0-alpha.7
- @fougere/core@0.30.0-alpha.7

## 0.30.0-alpha.6

### Patch Changes

- Updated dependencies
  - @fougere/core@0.30.0-alpha.6
  - @fougere/app@0.30.0-alpha.6
  - @fougere/compiler@0.30.0-alpha.6

## 0.30.0-alpha.5

### Patch Changes

- @fougere/app@0.30.0-alpha.5
- @fougere/core@0.30.0-alpha.5

## 0.30.0-alpha.4

### Patch Changes

- @fougere/app@0.30.0-alpha.4
- @fougere/core@0.30.0-alpha.4

## 0.30.0-alpha.3

### Patch Changes

- Updated dependencies [e9a8641]
  - @fougere/core@0.30.0-alpha.3
  - @fougere/app@0.30.0-alpha.3

## 0.30.0-alpha.2

### Patch Changes

- Updated dependencies [8044dcd]
- Updated dependencies [d179658]
- Updated dependencies [28e9ba0]
- Updated dependencies [1835e30]
  - @fougere/core@0.30.0-alpha.2
  - @fougere/app@0.30.0-alpha.2

## 0.30.0-alpha.1

### Patch Changes

- @fougere/app@0.30.0-alpha.1
- @fougere/core@0.30.0-alpha.1

## 0.30.0-alpha.0

### Minor Changes

- 85aff54: `fougere sync` writes `remotes/<name>/` at the root of the project, and that directory is committed: only the far side can write it again, so a fresh clone compiles with no host running. `.fougere/remotes.json` is gone, since its path follows from the name and nothing read its url. Move `.fougere/remotes/` to `remotes/`, and change `.fougere/remotes/` to `remotes/` in any `paths` of your own. `SyncedRemote` has no `url` any more.
- 85aff54: A project has one `.fougere/`, at its root: the facade and the names are written there by every host, and no app holds a copy, so `fougere build` is enough before `tsc` in a CI. In an app's tsconfig, `./.fougere/facade.generated.ts` becomes `../../.fougere/facade.generated.ts`. `@fougere/core/tsconfig` now states `include` — the fronds, the config and the names — so a wrong name in `fougere.config.ts` no longer compiles: remove your own `include` to get it. Next writes the names too, and a scan that fails under Vite or Next now says so.

### Patch Changes

- c5c3105: `writeDerived(root)` writes the statement, the facade and the names from one scan, each file renamed into place. Vite and Next call it rather than each holding a copy.
- Updated dependencies [565ca0f]
- Updated dependencies [50e1b8d]
- Updated dependencies [85aff54]
- Updated dependencies [2d67956]
- Updated dependencies [85aff54]
  - @fougere/core@0.30.0-alpha.0
  - @fougere/app@0.30.0-alpha.0

## 0.29.0-alpha.3

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @fougere/core@0.29.0-alpha.3
  - @fougere/app@0.29.0-alpha.3

## 0.29.0-alpha.2

### Patch Changes

- @fougere/app@0.29.0-alpha.2
- @fougere/core@0.29.0-alpha.2

## 0.29.0-alpha.1

### Patch Changes

- 081f171: A project types its fronds from the `tsconfig.json` at its root, which covers `fougere.config.ts` too; each app under `apps/` keeps the one its tool wrote. A frond renamed by a `paths` entry is read there, no longer from `fronds/tsconfig.json`, and the starter's `typecheck` is `tsc`. `@fougere/next/route` hands Fougere the request alone: Next's own `{ params }` second argument was taken for the caller's state, and `next build` refused the route's type.
- Updated dependencies [081f171]
  - @fougere/core@0.29.0-alpha.1
  - @fougere/app@0.29.0-alpha.1

## 0.28.0-alpha.2

### Minor Changes

- c3da0be: Every host answers through `answer` (`@fougere/app/web`). Express mounts one middleware,
  `fougere()`, read through srvx's `NodeRequest` — `call()`, `rest()`, `session()` and `graphql()` are
  gone, and what is served is `protocols:` alone. Nuxt mounts one handler on each of its routes, and a
  REST or GraphQL refusal answers the same body there as on every other host. Next has one route
  subpath, `@fougere/next/route`, in place of `/call`, `/rest` and `/session`. `serveRest`, `serveRpc`,
  `refusedRpc`, `rpcParseError`, `serveGraphQL` and their `Outcome` are gone from `@fougere/app`:
  a host hands a `Request` and receives a `Response`.
- 487f25b: Who is signed in is an operation of the auth frond, `session.get`, answering the user a call
  carries or `null`; `useCurrentUser` and the server hydrations ask it through the call envelope, and
  an app with no auth answers nobody. `/_fougere/session`, Nuxt's `/api/me` and `sessionViewOf` are
  gone — the view used to strip a `passwordHash` field by name, which better-auth's user does not
  have. `sessionOf(fetcher)` and `sessionOn(app, state)` read it from a page and from a server.

### Patch Changes

- 88a9890: An app's starter no longer installs `better-sqlite3` and `kysely`. A project keeps its rows in memory until it names a source, and the project that names one installs `@fougere/adapter-sql` and its driver.
- 49cbfde: An engine is already a router, so Fougere ships none: `HttpRouter`, `createHonoRouter`,
  `createFastifyRouter`, `createExpressRouter`, `Middleware`, `PASSTHROUGH`, `httpLogger`,
  `readExpressBody` and `HttpError` leave `@fougere/http`, which keeps the words the doors share —
  `HttpMethod`, `ResponseResult`, `HttpCarrier`. `registerRoutes`, `registerDescribed` and
  `registerGraphQL` are gone with them: an app mounts on any engine with `answer(app, request)`, now
  its own subpath, `@fougere/app/answer`, which loads no boot and runs on a Worker. It answers GraphQL
  over GET too, a mutation there refused. `pageDoor` is exported from `@fougere/transport-http/receive`,
  `useFougereAuth` moves beside the boot, and `stateFor` takes the app it reads.
- a6b601b: `@fougere/app/web` answers a Web `Request` through one function: `answer(app, request)` routes it to
  the call envelope, the session, REST or GraphQL by its path and answers `undefined` when none is its
  own, and `fougere(request)` is the same for a host that routes by file — it boots the app, and a
  request no door answers is a 404 that says why. `call`, `rest`, `session`, `graphql` and
  `restAnswer` are gone. `fougere serve` now answers the session and GraphQL beside REST.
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
  - @fougere/app@1.0.0-alpha.1

## 0.8.4-alpha.0

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [32923e6]
- Updated dependencies
- Updated dependencies
- Updated dependencies [771e703]
  - @fougere/core@0.9.0-alpha.1
  - @fougere/app@0.8.3-alpha.1
  - @fougere/compiler@1.0.0-alpha.1

## 0.8.3-alpha.0

### Patch Changes

- Updated dependencies
  - @fougere/core@0.8.3-alpha.0

## 0.8.2-alpha.0

### Patch Changes

- Updated dependencies [fb256c1, c1ad40c]
  - @fougere/core@0.8.2-alpha.0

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
- Updated dependencies [7376ae7]
- Updated dependencies
- Updated dependencies
  - @fougere/core@0.6.0-alpha.1
  - @fougere/app@0.6.0-alpha.1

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
- Updated dependencies [ff3cab8]
  - @fougere/core@0.5.0
  - @fougere/app@0.35.0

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
  - @fougere/app@0.2.0-alpha.2
  - @fougere/core@0.2.0-alpha.2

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
  - @fougere/app@0.2.0-alpha.1
  - @fougere/core@0.2.0-alpha.1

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
  - @fougere/app@0.2.0-alpha.0
  - @fougere/core@0.2.0-alpha.0
