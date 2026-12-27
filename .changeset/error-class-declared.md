---
'@fougere/error': minor
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/adapter-rest': minor
'@fougere/http': minor
'@fougere/testing': minor
'@fougere/defaults': patch
---

An error states its code on its class, and what an operation refuses is the class itself.

- Breaking: write `static override readonly code = 'SOLD_OUT'` where you wrote `override readonly code = 'SOLD_OUT'`. TypeScript refuses the old form.
- The generated `fronds.ts` imports the classes, `errors: [SoldOutError]`, and a card still writes `{ code, kind }`. A list of codes stays accepted.
- Breaking: an error an operation throws has to be exported by its file. The scan refuses one that is not, `error-not-exported`.
- `familyOf` is gone from `@fougere/error`: read `ConflictError.kind`.
- Breaking: `family` is `kind`, on an error, on the wire and on a card, and the type `Family` is `ErrorKind`. Redeploy the processes of an app together.
- Breaking: `errorFrom(json)` is `ErrorParser.parse(json)`.
- An error is named after its class, `SoldOutError` where it was `ConflictError`. `errorName` is gone, and `instanceof` is the plain one again: `@fougere/error` is loaded once.
- `outcomeOf(thrown)` is gone: a `FougereError` answers `isRefusal()`.
- `FougereError.from(thrown)` makes any thrown value a `FougereError`: itself when it is one, a bug holding it otherwise.
- An error of the project is caught under its own class when its frond answers in another process: `error instanceof SoldOutError` is true there too. Elsewhere it is the nearest class Fougere knows, with its code.
- Breaking: `Failure` is gone. A `FougereError` carries its `id`, and `log.error('…', error)` writes it with what broke first.
- Breaking: what a facade throws is always a `FougereError`, as it already was from another process. A `TypeError` is its `cause`, and it keeps its name and its stack.
- The stack of a failure is written once, by the door that answers, and `log()` writes a line without it for each operation it goes through.
- Every error has an `id`, a refusal too, and the caller receives it. Tell a failure from a refusal with `error.isRefusal()`, no longer by the presence of an id.
- Breaking: `FougereError` takes no type parameter. The error a page reads is a `RefusedError<Address, Op>`, whose `code` is one of those the operation can refuse with.
- The code of an error is written the same way everywhere: `BOOT_REFUSED`, `SCHEMA_REFUSED`, `CONTAINER_REFUSED`, `REGISTRY_REFUSED` and `ROW_UNNAMED` were in lower case. The codes of the reasons a boot gives do not change.
