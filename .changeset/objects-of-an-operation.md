---
'@fougere/core': patch
'@fougere/testing': patch
'@fougere/adapter-rest': patch
'@fougere/adapter-sql': patch
'@fougere/compiler': patch
'@fougere/cli': patch
---

- Breaking: what an operation refuses is always `{ code, kind }`, an error class being one: `errors: ['CONFLICT']` is `errors: [ConflictError]`, and a card writes both members. Redeploy the processes together.
- Breaking: `new CardDrift(mine, theirs, 'blog')` has `lines` and `isEmpty()`, in place of `driftOf`, `explain` and `agrees`.
- Breaking, for who reads operations: `OperationName`, `OperationRefusals`, `Criterion` and `Key.address` replace `wordsOf`, `inferOperationKind`, `refusalsOf`, `eachOnce`, `codeOf`, `kindOf`, `comparisonOf`, `comparisonsIn` and `addressOf`.
