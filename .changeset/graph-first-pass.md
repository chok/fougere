---
'@fougere/graph': minor
'@fougere/core': minor
---

- Breaking: what `Graph.order()` and `orderSeeds()` could not place is `blocked`, where it was `cycle`: it holds the members of a cycle and those waiting on them.
- The boot no longer calls a seed waiting on a cycle a part of it.
