---
'@fougere/core': minor
'@fougere/app': patch
---

Operations with `cardinality: 'page'` now omit `writeOnly` fields even when each row has its own `items` field. Other operations still filter the rows in an `items` array unless the output schema declares that field. Presenters and date conversion follow the same rule.

**Breaking.** Core no longer exports the internal `asPage` helper.
