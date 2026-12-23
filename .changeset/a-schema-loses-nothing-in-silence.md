---
'@fougere/schema': patch
'@fougere/adapter-sql': patch
---

- `diff` sees a field added under the name another one had before it was renamed, and one named like a member every object has, `constructor`. `fougere migrate` then says when it is required and has no default, and a second run no longer renames again.
- `rename()` refuses two fields that would carry one name, naming both, where one of them was lost.
- A list is refused where a row is expected: an empty one was read as a row with no field.
- A field given as `undefined` to `create` or `update` is filled like one left out: `create({ id: undefined })` generates its id.
