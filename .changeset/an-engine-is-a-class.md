---
'@fougere/adapter-sql': minor
---

An engine is a class: `Sqlite`, `Postgres`, `MySql` and `SqlServer` each say what they do their own way, where the name was compared in the DDL, the migration, the storage and the driver. `dialects.pg` answers its class, whose `returnsRows` was `supportsReturning`; `columnTypeFor(dialect, column, keyed)` is `dialect.columnType(column, keyed)`, and `compiler(name)` is `dialects[name].compiler`.
