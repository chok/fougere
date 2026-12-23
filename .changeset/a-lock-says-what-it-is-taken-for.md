---
'@fougere/core': minor
'@fougere/lock': minor
---

An extension answering `targetLocks` writes `whileReferencing` and `whileDeleting`, which were `whileNamed` and `whileLeaving`: the first runs while a row is written that references the targets, the second while they are deleted. An app that only lists `lock()` changes nothing.
