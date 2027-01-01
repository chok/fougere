---
'@fougere/core': patch
'@fougere/adapter-sql': patch
'@fougere/adapter-duckdb': patch
'@fougere/adapter-env': patch
'@fougere/app': patch
'@fougere/nuxt': patch
---

- Breaking: `new QueriedRows(schema, sql).read(rows)` of `@fougere/adapter-sql` replaces `rowsInto`, and `new Mounts(app).has(pathname)` of `@fougere/app/answer` replaces `isMounted`.
