---
'@fougere/adapter-sql': patch
---

`createAll` keeps its word on a large page: past what one statement may bind, its inserts share a transaction, where a conflict on the last one left the first ones in the table. D1 has no transaction, so a page that large is refused there.
