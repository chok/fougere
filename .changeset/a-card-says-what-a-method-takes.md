---
'@fougere/core': minor
'@fougere/cli': minor
'@fougere/schema': patch
---

A card says what each operation takes (`params`, card format `2.0`), and `fougere sync` writes it: `findById(id: string)` in place of `findById(invocation?: Invocation)`, which refused the call that works and accepted the one that fails. **Breaking.** A card of format `1` is refused, naming the address: upgrade both sides, then run `fougere sync` again in a project reading another repository. A frond written in another language states `params` on each operation. The card of an `update` no longer says a field is required, since a patch may leave any out.
