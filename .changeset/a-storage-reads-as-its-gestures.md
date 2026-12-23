---
'@fougere/adapter-sql': patch
'@fougere/core': patch
---

Two repairs found while `SqlStorage` was cut into its subjects:

- A value repeated in a filter, `findAllBy({ label: ['a', 'a'] })` or `findAllByKeys('label', ['a', 'a'])`, no longer brings the rows where the field is empty.
- On SQL Server, a transaction the engine ends in a deadlock answers `CONFLICT`, where the `ROLLBACK` sent after it failed and hid why. The row lock of `update(id, change)` is now tested on MySQL and SQL Server.

`@fougere/core` exports the type `SelectOption`.
