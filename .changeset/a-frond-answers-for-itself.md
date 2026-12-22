---
'@fougere/core': minor
'@fougere/adapter-rest': patch
'@fougere/adapter-graphql': patch
'@fougere/workflow': minor
---

`servedSurfaces(frond, handler)` and `isScanned(frond)` are gone: a frond of `app.fronds` is a `Frond`, which answers `frond.surfacesOf(handler)` and `frond.isScanned()`. `Fronds.list(descriptors)` makes one from a descriptor. `presentedFields(frond, presenter)` is `new PresentedFields(frond, presenter).names`, and `basesOf(providers, isAnswered)` of `@fougere/core/descriptor` is `new PortCandidates(providers, isAnswered)`. `release(entity, key, releasing, visited, row)` is `new Release(releasing, entity, key, visited).run(row)`, and `releasing(rowHosts)` is no longer exported: ask for `Releasing` in a constructor. In `@fougere/core/node`, `contractOf(name, operation, collected)` is `new WrittenOperation(name, operation, collected).contract()`, and `bodiesOf(params, collected)` its `bodies()`.
