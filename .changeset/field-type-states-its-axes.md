---
'@fougere/schema': patch
---

- Breaking: the type of a field says its rules in the words of the field: `Field<string> & Default`, `Field<Date> & Created`, where it was `Field<string, 'filled'>`. `Field` has one type parameter, and `ValueOf<F>` is the value of a field, `null` included. A word whose type does not match what it builds no longer compiles.
