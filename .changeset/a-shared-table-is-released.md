---
'@fougere/core': patch
---

Deleting a row works when two fronds share the table that names it and only one of them declares the `ref()`: the rows naming it are reached through that frond's view. It used to refuse with `Unknown field` when the other frond was listed first.
