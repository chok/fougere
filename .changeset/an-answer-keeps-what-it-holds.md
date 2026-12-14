---
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/schema': minor
---

What an entity keeps from its callers stays kept wherever it is.

- An answer holding an entity, `Promise<{ user: User }>`, sent its `writeOnly` fields. The scan reads the type of an answer as it reads that of an input, so the card, OpenAPI and the mask say what goes out, and a `Date` in it arrives as a `Date`. One it cannot read that holds an entity with a field to keep refuses the boot (`answer-unmasked`): answer a plain object type, or declare `output`.
- A caller could find a `writeOnly` field out by filtering or sorting on it. A field an operation does not answer can no longer be asked about (`Unknown field`). Code may still.
- A `readOnly` field inside `json(Line)` was taken from a caller. It is refused, `line.price: Read-only`.

**Breaking.** An operation whose type says `{ id: string }` answers `id` alone, where a longer row went out whole.
