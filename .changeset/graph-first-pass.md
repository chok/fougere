---
'@fougere/graph': minor
'@fougere/core': minor
---

- Breaking: what `Graph.order()` and `orderSeeds()` could not place is `blocked`, where it was `cycle`: it holds the members of a cycle and those waiting on them.
- `order()` no longer puts the first node added first among those that wait for nothing: seeds that name nothing in common may be planted in another order than they were.
- The boot no longer calls a seed waiting on a cycle a part of it.
- Breaking: `reachableFrom()` is `deepTargets()` and `reaching()` is `deepSources()`, and neither answers the node it starts from.
- Breaking: `outgoing()` is `edgesFrom()` and `incoming()` is `edgesTo()`.
- `graph.has(name)` says whether a node is in the graph.
