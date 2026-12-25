---
'@fougere/adapter-sql': minor
---

`unique` and `index` are one thing in a database, an index over one column or several, created on a table that holds rows as on a new one. Fields unique together, `unique: [['a', 'b']]`, used to be left out of a table that already existed, without a word: two rows went in where one only may.

An app does not start when its database lets in what an entity says is unique (`enrolments.student + course — not unique`): run `fougere migrate`. It names what is in the way before it touches anything: rows that share the value, or a text too long to be in an index on MySQL and SQL Server, which it shortens the column for otherwise. An index already there is recognized by its columns, whatever its name, and a frozen version may gain a `unique`.
