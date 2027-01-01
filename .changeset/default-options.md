---
'@fougere/schema': patch
---

- The options every word takes are `FieldOptions<T>`, and those that give a default `DefaultOptions<T>`. In `Field.create`, what the word leaves to the field is returned under `options`, in place of `shared`.
