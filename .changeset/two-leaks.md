---
'@fougere/core': minor
---

Two ways a value left without anyone deciding it are closed.

- An operation written by hand in `fronds.ts` with no `output`, answering an object, is refused while an entity of the app keeps a `writeOnly` field: nothing said whether that field was in there. State its `output`. A plain value, nothing at all, and the rows of the handler's own entity still go out.
- `client({ … })` is refused when a class stands in front of `Storage` and writes no `client()`: a filter per customer was skipped. The class writes `client(entities)`, which is where it filters the query or lets it pass.
