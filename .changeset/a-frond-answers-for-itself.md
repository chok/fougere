---
'@fougere/core': minor
'@fougere/adapter-rest': patch
'@fougere/adapter-graphql': patch
---

`servedSurfaces(frond, handler)` and `isScanned(frond)` are gone: a frond of `app.fronds` is a `Frond`, which answers `frond.surfacesOf(handler)` and `frond.isScanned()`. `Fronds.list(descriptors)` makes one from a descriptor.
