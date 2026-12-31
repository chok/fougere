---
'@fougere/graph': patch
---

- The order of a large graph full of loops is no longer slow: 7 ms for 32,000 nodes, where it took 800.
- An order no longer reads the loops of a graph, which are read when `cycles()` asks for them.
