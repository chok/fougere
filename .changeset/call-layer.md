---
'@fougere/core': patch
'@fougere/app': patch
'@fougere/adapter-graphql': patch
'@fougere/adapter-rest': patch
'@fougere/compiler': patch
---

- Breaking: `new ListQuery(output).criteria` replaces `criteriaOf(output)`, `OutputView.decode(contract, answer)` replaces `decoded`, `new CallValue(target, op, input)` replaces `callValueOf`, and `WrittenType.isMarker` replaces `isTypeNode`.
