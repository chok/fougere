---
'@fougere/error': patch
'@fougere/core': patch
'@fougere/adapter-rest': patch
---

- Breaking: an error, as it is answered, is an entity of `@fougere/core`, `ErrorRecord`. It replaces the type `ErrorDescriptor` of `@fougere/error`. OpenAPI publishes it under that name, where it was `Refusal`, with `kind`, `address` and `operation`, which were answered and not described.
