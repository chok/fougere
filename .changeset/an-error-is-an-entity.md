---
'@fougere/error': patch
'@fougere/core': patch
'@fougere/adapter-rest': patch
---

- Breaking: `ErrorDescriptor` is an entity of `@fougere/core`, and `@fougere/error` exports it no more. OpenAPI publishes it under that name, where it was `Refusal`, with `kind`, `address` and `operation`, which were answered and not described.
