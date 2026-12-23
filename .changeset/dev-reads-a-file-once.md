---
"@fougere/cli": patch
---

`fougere dev` starts two entities that name each other, a `ref()` on one side and a `many()` on the other: it refused them with `many-without-reference`, where `serve` and `call` started.
