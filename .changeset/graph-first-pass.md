---
'@fougere/graph': minor
'@fougere/core': minor
---

- Breaking: `Graph.order()` answers one list of all the nodes, where it answered `{ ordered, cycle }`. No order suits the nodes of a cycle: `cycles()` names them.
- Breaking: `orderSeeds()` answers `{ ordered, cycles }`: every seed is in `ordered`, what names a member of a cycle after it.
- `order()` no longer puts the first node added first among those that wait for nothing: seeds that name nothing in common may be planted in another order than they were.
- The boot names the cycle itself, `user → team → user`, and no longer what only waits on it.
- Breaking: `reachableFrom()` is `deepTargets()` and `reaching()` is `deepSources()`, and neither answers the node it starts from.
- Breaking: `outgoing()` is `edgesFrom()` and `incoming()` is `edgesTo()`.
- `cycles()` may name two cycles that cross, where it named one.
- `graph.has(name)` says whether a node is in the graph.
