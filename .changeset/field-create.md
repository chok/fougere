---
'@fougere/schema': patch
---

- Breaking: a word of your own builds its field with `Field.create(opts, …)`, which reads `default` and `description`, in place of `new Field(…).setShared(opts)`.
