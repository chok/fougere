---
'@fougere/core': minor
'@fougere/compiler': patch
'@fougere/defaults': patch
---

Four rules core wrote in several places are written once: which gestures of a `Storage` write (`StorageWrite`), whether an answer is a row, a list or a page, what a source can do (`SourceRouting`), and how a container key is spelled.

- `Key` replaces the key functions: `transactionKeyOf(…)` is `Key.transaction(…)`, `storageKeyOf(…)` is `Key.storage(…)`, and `new Key('Emit<PostPublished>')` reads one.
- `PartialInvocation` is `Partial<InvocationContext>`, and `APPS` is no longer exported.
