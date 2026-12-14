---
'@fougere/core': patch
'@fougere/adapter-sql': patch
---

A question to the rows answers alike in memory and in SQL, case in `contains` apart: `after` pages by the key in memory too, where it handed the first page again; `null` is read as a value by `ne`, `notIn`, an equality and a list; `%` and `_` are searched as characters; a date is compared by its instant, where `where: { at: date }` answered every row; `limit: 0` answers none. `after` with `orderBy`, and an `order` other than `asc` or `desc`, are refused.
