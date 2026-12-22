---
'@fougere/error': minor
'@fougere/core': minor
'@fougere/http': minor
'@fougere/compiler': minor
'@fougere/observability': minor
'@fougere/adapter-rest': minor
'@fougere/adapter-graphql': minor
'@fougere/testing': patch
'@fougere/cli': patch
---

An error is a class, and what it extends says who may read it. An app names its own by extending a family, with nothing to register: `class SoldOutError extends ConflictError { override readonly code = 'SOLD_OUT'; }` answers 409 on REST, and its code is read by GraphQL, OpenAPI, a page, the traces and another process.

- Two families are new: `PaymentRequiredError` (402) and `UnavailableForLegalReasonsError` (451).
- `new FougereError({ code: 'CONFLICT', message })` is `new ConflictError(message)`: one class per family, `cause`, `details`, `address` and `operation` in the second argument.
- `FougereError` itself is now for what a caller may not read: it answers `Internal error`, and the log holds it whole. `PublicError` is the readable one.
- `ErrorCode` is a type and no longer an enum: `ErrorCode.CONFLICT` is `'CONFLICT'`.
- `toHttpError` is gone: `statusOf` of `@fougere/http` gives the status, `toPublicError` the body.
- The metric attribute `fougere.outcome` has a third value, `refused`. A refusal no longer counts as an `error`, so an alert on the error rate stops ringing for a missing article.
- The card is format 2.1: a refusal is a code, or `{ code, family }` for one an app wrote.
- `fougere sync` escapes the names a remote card gives before writing them into `facade.ts`. Run it again for a frond synced before this version: its `facade.ts` names the enum.
