---
'@fougere/core': minor
'@fougere/cli': patch
---

`buildGraph`, `clusterEntities` and `suggestSplit` leave core: only `fougere graph` and `fougere check` asked which domains the entities of a frond fall into. Core exports `relationGraph`, the graph of the `ref()` they are read off.
