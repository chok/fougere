---
'@fougere/adapter-sql': minor
'@fougere/schema': patch
'@fougere/defaults': minor
'@fougere/cli': patch
---

One declaration now migrates and reads the same on the four engines, each run against a real server.

- **SQL Server**: `list({ limit })` and `findBy` answer, a second `migrate` no longer fails on an index that exists, and a text with a `min` or a `max` creates its table.
- **MySQL**: `migrate` failed on any `unique()` or `indexed()` field. A text's `max` counts characters, where it counted bytes.
- **`unique()` is held by one index**, `<table>_<column>_idx`, where a fresh table got two. `createTableSQL` alone no longer writes it: `generateSQL` gives both statements. A database that already has the two keeps them; `<table>_<column>_key` can be dropped.
- **A group of `index:`** is created by `migrate`, which only created the indexes of single fields.
- **`integer` → `number`** is widened by a frozen step instead of refused.
