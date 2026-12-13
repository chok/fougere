---
'@fougere/schema': minor
'@fougere/core': minor
'@fougere/adapter-sql': patch
---

What a handler writes is judged by the validator that judges what a caller sends (`InputValidator`, with `byServer: true`): `create`, `createAll`, `upsert` and `upsertAll` refuse a row missing a required field, naming it, and an `undefined` in `update` is no change. Memory and files used to keep the incomplete row, and to erase the field set to `undefined`, where a SQL engine refused the first and ignored the second. An `update` that changes nothing answers the row on SQL, where it was a syntax error. `Crud` holds its repository as `this.repository`, where it was `this.rows`.
