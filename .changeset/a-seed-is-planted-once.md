---
'@fougere/core': minor
---

Replicas booting together plant a seed once. A row with no id gets one from its place in the file (`00000000-0001-7000-8000-…`), the same in every process, and the rows of a seed are written by one `createAll`: a class standing in front of `Storage` that only changes `create` no longer sees them. An entity whose rows name each other is still written row by row.
